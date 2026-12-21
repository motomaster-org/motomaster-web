import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import mysql from 'mysql2/promise'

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

function loadEnvFiles() {
  // Match Next.js precedence: .env.local overrides .env
  parseEnvFile(path.join(process.cwd(), '.env'), false)
  parseEnvFile(path.join(process.cwd(), '.env.local'), true)
}

function resolveSslConfig(host) {
  const sslEnabled =
    process.env.DB_SSL === 'true' || Boolean(host && host.toLowerCase().includes('tidbcloud.com'))
  if (!sslEnabled) return undefined

  const caPath = process.env.DB_SSL_CA?.trim()
  const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'

  return {
    minVersion: 'TLSv1.2',
    rejectUnauthorized,
    ...(caPath && fs.existsSync(caPath) ? { ca: fs.readFileSync(caPath, 'utf8') } : {}),
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function splitSqlStatements(sql) {
  const withoutComments = sql
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')

  return withoutComments
    .split(';')
    .map((stmt) => stmt.trim())
    .filter(Boolean)
}

async function createDbConnection() {
  const connectionUrl = process.env.DATABASE_URL?.trim()
  if (connectionUrl) {
    const parsed = new URL(connectionUrl)
    const dbName = parsed.pathname.replace(/^\//, '')
    const ssl = resolveSslConfig(parsed.hostname)

    // Ensure database exists first (useful on fresh TiDB Serverless clusters)
    if (dbName) {
      const baseUrl = new URL(connectionUrl)
      baseUrl.pathname = '/'
      const bootstrapConn = await mysql.createConnection({ uri: baseUrl.toString(), ssl })
      await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/`/g, '')}\``)
      await bootstrapConn.end()
    }

    return mysql.createConnection({ uri: connectionUrl, ssl })
  }

  const host = process.env.DB_HOST?.trim() || '127.0.0.1'
  const port = Number(process.env.DB_PORT || 3306)
  const user = process.env.DB_USER?.trim() || 'root'
  const password = process.env.DB_PASSWORD || ''
  const database = process.env.DB_NAME?.trim() || 'motomaster'
  const ssl = resolveSslConfig(host)

  const bootstrapConn = await mysql.createConnection({ host, port, user, password, ssl })
  await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, '')}\``)
  await bootstrapConn.end()

  return mysql.createConnection({ host, port, user, password, database, ssl })
}

async function ensureColumn(conn, dbName, table, column, definition) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, table, column]
  )
  if (Number(rows[0]?.cnt || 0) === 0) {
    await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`)
  }
}

async function run() {
  loadEnvFiles()

  const conn = await createDbConnection()
  const dbName =
    (process.env.DATABASE_URL?.trim()
      ? new URL(process.env.DATABASE_URL.trim()).pathname.replace(/^\//, '')
      : process.env.DB_NAME?.trim()) || 'motomaster'

  try {
    console.log('Applying database/schema.sql...')
    const schemaSql = fs.readFileSync(path.join(process.cwd(), 'database', 'schema.sql'), 'utf8')
    const statements = splitSqlStatements(schemaSql)
    for (const stmt of statements) {
      await conn.query(stmt)
    }

    await ensureColumn(conn, dbName, 'store_settings', 'header_badge_text', "VARCHAR(160) NOT NULL DEFAULT 'Authorized Rupes & Menzerna Detailing Store'")
    await ensureColumn(conn, dbName, 'store_settings', 'support_email', "VARCHAR(190) NOT NULL DEFAULT 'orders@motomaster.in'")
    await ensureColumn(conn, dbName, 'store_settings', 'dispatch_hours', "VARCHAR(160) NOT NULL DEFAULT 'Mon – Sat, 9:30 AM – 6:30 PM IST'")
    await ensureColumn(conn, dbName, 'store_settings', 'footer_badge_text', "VARCHAR(160) NOT NULL DEFAULT 'Rupes & Menzerna Paint Correction Specialists'")
    await ensureColumn(conn, dbName, 'store_settings', 'about_text', 'TEXT NULL')
    await ensureColumn(conn, dbName, 'store_settings', 'non_weight_shipping_enabled', 'TINYINT(1) NOT NULL DEFAULT 1')
    await ensureColumn(conn, dbName, 'store_settings', 'non_weight_fixed_charge', 'DECIMAL(10,2) NOT NULL DEFAULT 149.00')
    await ensureColumn(conn, dbName, 'store_settings', 'non_weight_free_shipping_threshold', 'DECIMAL(10,2) NOT NULL DEFAULT 1000.00')
    await ensureColumn(conn, dbName, 'store_settings', 'weight_pricing_mode', "ENUM('per_kg', 'slabs') NOT NULL DEFAULT 'per_kg'")
    await ensureColumn(conn, dbName, 'store_settings', 'weight_base_grams', 'INT UNSIGNED NOT NULL DEFAULT 1000')
    await ensureColumn(conn, dbName, 'store_settings', 'weight_base_charge', 'DECIMAL(10,2) NOT NULL DEFAULT 99.00')
    await ensureColumn(conn, dbName, 'store_settings', 'weight_additional_kg_charge', 'DECIMAL(10,2) NOT NULL DEFAULT 50.00')
    await ensureColumn(conn, dbName, 'store_settings', 'weight_shipping_slabs', 'JSON NULL')

    await ensureColumn(conn, dbName, 'products', 'shipping_type', "ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based'")
    await ensureColumn(conn, dbName, 'products', 'weight', 'DECIMAL(10,3) NULL')
    await ensureColumn(conn, dbName, 'products', 'weight_unit', "ENUM('g', 'kg') NOT NULL DEFAULT 'g'")
    const [reviewColRows] = await conn.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'shipping_review_required'`,
      [dbName]
    )
    if (Number(reviewColRows[0]?.cnt || 0) === 0) {
      await conn.query(`ALTER TABLE \`products\` ADD COLUMN \`shipping_review_required\` TINYINT(1) NOT NULL DEFAULT 0`)
      await conn.query(`UPDATE \`products\` SET shipping_review_required = 1 WHERE weight IS NULL`)
    }

    await ensureColumn(conn, dbName, 'orders', 'weight_shipping_fee', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00')
    await ensureColumn(conn, dbName, 'orders', 'non_weight_shipping_fee', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00')
    await ensureColumn(conn, dbName, 'orders', 'total_shipping_weight_grams', 'DECIMAL(12,2) NOT NULL DEFAULT 0.00')
    await ensureColumn(conn, dbName, 'orders', 'non_weight_shipping_free', 'TINYINT(1) NOT NULL DEFAULT 0')

    await ensureColumn(conn, dbName, 'order_items', 'shipping_type', "ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based'")
    await ensureColumn(conn, dbName, 'order_items', 'unit_weight_grams', 'DECIMAL(10,2) NULL')

    console.log('Seeding store_settings...')
    await conn.execute(
      `INSERT INTO store_settings (
        id, store_name, tagline, currency_code, currency_symbol, free_shipping_threshold,
        shipping_fee, announcement_text, header_badge_text, hero_eyebrow, hero_title, hero_subtitle, hero_image_url,
        offer_eyebrow, offer_title, offer_subtitle, offer_image_url, logo_url,
        support_email, dispatch_hours, footer_badge_text, about_text
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        header_badge_text = COALESCE(NULLIF(header_badge_text, ''), VALUES(header_badge_text)),
        support_email = COALESCE(NULLIF(support_email, ''), VALUES(support_email)),
        dispatch_hours = COALESCE(NULLIF(dispatch_hours, ''), VALUES(dispatch_hours)),
        footer_badge_text = COALESCE(NULLIF(footer_badge_text, ''), VALUES(footer_badge_text)),
        about_text = COALESCE(NULLIF(about_text, ''), VALUES(about_text))`,
      [
        'Moto Master Car Care',
        'Car care for the detail-minded.',
        'INR',
        '₹',
        4999,
        149,
        'Complimentary shipping on orders ₹4,999+',
        'Authorized Rupes & Menzerna Detailing Store',
        'Moto Master Car Care',
        'Care for the drive.',
        'Polishes and compounds for paint correction, refinement, and a high-gloss finish.',
        '/assets/after-dark.webp',
        '03 / Shipping offer',
        'Free shipping on orders ₹4,999+',
        'Mix and match polishes and compounds. No code needed.',
        '/assets/moto-offer.webp',
        '/assets/moto-master-logo.webp',
        'orders@motomaster.in',
        'Mon – Sat, 9:30 AM – 6:30 PM IST',
        'Rupes & Menzerna Paint Correction Specialists',
        'Moto Master Car Care brings together professional paint correction and finishing systems from Rupes and Menzerna—from heavy-cut dual-action compounds to ultra-fine mirror polishes.',
      ]
    )

    console.log('Seeding brands...')
    await conn.execute(
      `INSERT INTO brands (id, name, slug, description, is_active, sort_order) VALUES
        (1, 'Rupes', 'rupes', 'Italian precision BigFoot polishing systems, compounds, and ultra-finishing formulas.', 1, 1),
        (2, 'Menzerna', 'menzerna', 'German-engineered automotive polishing compounds built for clarity and deep gloss.', 1, 2)
      ON DUPLICATE KEY UPDATE name = VALUES(name)`
    )

    console.log('Seeding categories...')
    await conn.execute(
      `INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active) VALUES
        (1, 'Polishes', 'polishes', 'Refine the surface and bring out gloss.', '/assets/rupes-uno.webp', 1, 1),
        (2, 'Compounds', 'compounds', 'Cut and refine paint defects.', '/assets/rupes-coarse.webp', 2, 1),
        (3, 'Duos', 'duos', 'Two bottles of the same formula.', '/assets/rupes-uno.webp', 3, 1),
        (4, 'Trios', 'trios', 'Three bottles of the same formula.', '/assets/rupes-coarse.webp', 4, 1)
      ON DUPLICATE KEY UPDATE name = VALUES(name)`
    )

    console.log('Seeding products...')
    const products = [
      ['rupes-uno-pure', 'MM-RUP-UNO-1L', 'UNO Pure', 'Ultra-finishing polish', 1, 1, 3499, 3899, null, '1000 ml', 2, 10, 'A fine finishing polish designed to refine the surface and bring out gloss after paint correction.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', 32, 1, 1, 3, 1],
      ['rupes-da-fine', 'MM-RUP-DAF-1L', 'D-A Fine', 'Fine polishing compound', 1, 2, 3849, 4199, null, '1000 ml', 6, 9, 'A dual-action fine polishing compound for refining light defects and restoring paint clarity.', 'Use a compatible fine polishing pad and follow the instructions on the bottle.', '/assets/rupes-fine.webp', 28, 0, 1, 1, 0],
      ['menzerna-super-finish-plus-3800', 'MM-MEN-3800-1L', 'Super Finish Plus 3800', 'High-gloss finishing polish', 2, 1, 3249, 3599, null, '1000 ml', 2, 10, 'A finishing polish made for the final refining step, when the goal is an even, high-gloss finish.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/menzerna-3800.webp', 24, 1, 1, 4, 0],
      ['rupes-da-coarse', 'MM-RUP-DAC-1L', 'D-A Coarse', 'Heavy-cut polishing compound', 1, 2, 3999, 4399, null, '1000 ml', 9, 7, 'A dual-action cutting compound designed for the first stage of paint correction, before refining and finishing.', 'Use a compatible cutting pad and follow the instructions on the bottle.', '/assets/rupes-coarse.webp', 20, 0, 1, 2, 0],
      ['rupes-uno-pure-duo', 'MM-RUP-UNO-DUO', 'UNO Pure Duo', 'Ultra-finishing polish (2 x 1000 ml)', 1, 1, 6699, 6998, 2, '2 × 1000 ml', 2, 10, 'Workshop twin-pack of 2 bottles. A fine finishing polish designed to refine the surface and bring out gloss after paint correction.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', 16, 1, 0, null, 0],
      ['rupes-da-fine-duo', 'MM-RUP-DAF-DUO', 'D-A Fine Duo', 'Fine polishing compound (2 x 1000 ml)', 1, 2, 7399, 7698, 2, '2 × 1000 ml', 6, 9, 'Workshop twin-pack of 2 bottles. A dual-action fine polishing compound for refining light defects and restoring paint clarity.', 'Use a compatible fine polishing pad and follow the instructions on the bottle.', '/assets/rupes-fine.webp', 14, 0, 0, null, 0],
      ['menzerna-3800-duo', 'MM-MEN-3800-DUO', 'Super Finish Plus 3800 Duo', 'High-gloss finishing polish (2 x 1000 ml)', 2, 1, 6249, 6498, 2, '2 × 1000 ml', 2, 10, 'Workshop twin-pack of 2 bottles. A finishing polish made for the final refining step.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/menzerna-3800.webp', 15, 0, 0, null, 0],
      ['rupes-da-coarse-duo', 'MM-RUP-DAC-DUO', 'D-A Coarse Duo', 'Heavy-cut polishing compound (2 x 1000 ml)', 1, 2, 7699, 7998, 2, '2 × 1000 ml', 9, 7, 'Workshop twin-pack of 2 bottles. A dual-action cutting compound designed for the first stage of paint correction.', 'Use a compatible cutting pad and follow the instructions on the bottle.', '/assets/rupes-coarse.webp', 12, 1, 0, null, 0],
      ['rupes-uno-pure-trio', 'MM-RUP-UNO-TRIO', 'UNO Pure Trio', 'Ultra-finishing polish (3 x 1000 ml)', 1, 1, 9899, 10497, 3, '3 × 1000 ml', 2, 10, 'Studio value pack of 3 bottles. A fine finishing polish designed to refine the surface and bring out gloss.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', 10, 0, 0, null, 0],
      ['rupes-da-coarse-trio', 'MM-RUP-DAC-TRIO', 'D-A Coarse Trio', 'Heavy-cut polishing compound (3 x 1000 ml)', 1, 2, 11299, 11997, 3, '3 × 1000 ml', 9, 7, 'Studio value pack of 3 bottles. A dual-action cutting compound designed for heavy paint correction.', 'Use a compatible cutting pad and follow the instructions on the bottle.', '/assets/rupes-coarse.webp', 10, 0, 0, null, 0],
    ]

    for (const p of products) {
      await conn.execute(
        `INSERT INTO products (
          slug, sku, name, subtitle, brand_id, category_id, price, compare_at_price,
          pack_count, volume_label, cut_level, gloss_level, description, how_to_use,
          primary_image_url, gallery_urls, stock_qty, is_new_arrival, is_best_seller, best_seller_rank, is_featured, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [...p.slice(0, 15), JSON.stringify([p[14]]), ...p.slice(15)]
      )
    }

    const adminEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@motomaster.in').toLowerCase()
    const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'MotoMasterAdmin@2026'
    console.log(`Seeding admin user (${adminEmail})...`)
    await conn.execute(
      `INSERT INTO users (name, email, phone, password_hash, role, email_verified)
       VALUES (?, ?, ?, ?, 'admin', 1)
       ON DUPLICATE KEY UPDATE role = 'admin'`,
      ['Moto Master Admin', adminEmail, '+91 98765 43210', hashPassword(adminPassword)]
    )

    console.log('Database setup complete!')
  } finally {
    await conn.end()
  }
}

run().catch((err) => {
  console.error('Database setup failed:', err)
  process.exit(1)
})
