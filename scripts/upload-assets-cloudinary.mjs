import fs from 'node:fs'
import path from 'node:path'
import mysql from 'mysql2/promise'
import { v2 as cloudinary } from 'cloudinary'

function parseEnvFile(filePath, override = false) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    let val = trimmed.slice(eqIndex + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (override || process.env[key] === undefined) {
      process.env[key] = val
    }
  }
}

parseEnvFile(path.join(process.cwd(), '.env'), false)
parseEnvFile(path.join(process.cwd(), '.env.local'), true)

if (
  !process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
  !process.env.CLOUDINARY_API_KEY?.trim() ||
  !process.env.CLOUDINARY_API_SECRET?.trim()
) {
  console.error('Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env / .env.local')
  process.exit(1)
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
  api_key: process.env.CLOUDINARY_API_KEY.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
  secure: true,
})

function resolveSslConfig(host) {
  const sslEnabled =
    process.env.DB_SSL === 'true' || Boolean(host && host.toLowerCase().includes('tidbcloud.com'))
  if (!sslEnabled) return undefined
  return {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  }
}

async function run() {
  const assetsDir = path.join(process.cwd(), 'public', 'assets')
  const files = fs.readdirSync(assetsDir).filter((f) => /\.(webp|png|jpg|jpeg)$/i.test(f))

  const conn = process.env.DATABASE_URL?.trim()
    ? await mysql.createConnection({
        uri: process.env.DATABASE_URL.trim(),
        ssl: resolveSslConfig(new URL(process.env.DATABASE_URL.trim()).hostname),
      })
    : await mysql.createConnection({
        host: process.env.DB_HOST?.trim() || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER?.trim() || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME?.trim() || 'motomaster',
        ssl: resolveSslConfig(process.env.DB_HOST?.trim()),
      })

  try {
    const urlMap = new Map()
    for (const file of files) {
      const localUrl = `/assets/${file}`
      const fullPath = path.join(assetsDir, file)
      const publicId = file.replace(/\.[^.]+$/, '')
      const folder = file.includes('after-dark') || file.includes('moto-')
        ? 'motomaster/banners'
        : 'motomaster/products'

      console.log(`Uploading ${localUrl} -> Cloudinary (${folder}/${publicId})...`)
      const res = await cloudinary.uploader.upload(fullPath, {
        folder,
        public_id: publicId,
        overwrite: true,
        resource_type: 'image',
      })
      urlMap.set(localUrl, res.secure_url)

      await conn.execute(
        'INSERT INTO media_assets (public_id, url, folder, width, height, format, bytes) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [res.public_id, res.secure_url, folder, res.width || null, res.height || null, res.format || null, res.bytes || null]
      )
    }

    for (const [localUrl, cloudUrl] of urlMap.entries()) {
      await conn.execute(
        'UPDATE products SET primary_image_url = ?, gallery_urls = ? WHERE primary_image_url = ?',
        [cloudUrl, JSON.stringify([cloudUrl]), localUrl]
      )
      await conn.execute('UPDATE categories SET image_url = ? WHERE image_url = ?', [cloudUrl, localUrl])
      await conn.execute('UPDATE store_settings SET hero_image_url = ? WHERE hero_image_url = ?', [cloudUrl, localUrl])
      await conn.execute('UPDATE store_settings SET offer_image_url = ? WHERE offer_image_url = ?', [cloudUrl, localUrl])
      await conn.execute('UPDATE store_settings SET logo_url = ? WHERE logo_url = ?', [cloudUrl, localUrl])
    }

    console.log(`Migrated ${urlMap.size} assets to Cloudinary and updated MySQL URLs!`)
  } finally {
    await conn.end()
  }
}

run().catch((err) => {
  console.error('Cloudinary migration failed:', err)
  process.exit(1)
})

