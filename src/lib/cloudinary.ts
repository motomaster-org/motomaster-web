import { v2 as cloudinary } from 'cloudinary'

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  )
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
    api_key: process.env.CLOUDINARY_API_KEY?.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
    secure: true,
  })
}

export interface CloudinaryUploadResult {
  publicId: string
  url: string
  width: number | null
  height: number | null
  format: string | null
  bytes: number | null
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder = 'motomaster/products'
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    )
  }

  configureCloudinary()

  const isProductFolder = folder.includes('products')
  const isCategoryFolder = folder.includes('categories')
  const isBannerFolder = folder.includes('banners')

  const uploadOptions: Record<string, unknown> = {
    folder,
    resource_type: 'image',
  }

  if (isProductFolder) {
    uploadOptions.format = 'webp'
    uploadOptions.transformation = [
      { width: 1200, height: 1200, crop: 'limit', quality: 'auto:good' },
    ]
  } else if (isCategoryFolder) {
    uploadOptions.format = 'webp'
    uploadOptions.transformation = [
      { width: 800, height: 800, crop: 'limit', quality: 'auto:good' },
    ]
  } else if (!isBannerFolder) {
    uploadOptions.transformation = [{ quality: 'auto', fetch_format: 'auto' }]
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Cloudinary upload failed'))
          return
        }
        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          width: result.width ?? null,
          height: result.height ?? null,
          format: result.format ?? null,
          bytes: result.bytes ?? null,
        })
      }
    )
    stream.end(buffer)
  })
}

export function extractCloudinaryPublicId(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (!parsed.hostname.includes('res.cloudinary.com')) return null
    const marker = '/upload/'
    const idx = parsed.pathname.indexOf(marker)
    if (idx === -1) return null
    let rest = parsed.pathname.slice(idx + marker.length)
    // Strip optional transformation segments before version or folder
    const parts = rest.split('/').filter(Boolean)
    const versionIdx = parts.findIndex((seg) => /^v\d+$/.test(seg))
    const publicParts = versionIdx !== -1 ? parts.slice(versionIdx + 1) : parts
    if (publicParts.length === 0) return null
    rest = publicParts.join('/')
    // Remove file extension (.webp, .jpg, .png, etc.)
    return rest.replace(/\.[^/.]+$/, '')
  } catch {
    return null
  }
}

export async function destroyFromCloudinary(publicId: string): Promise<boolean> {
  if (!isCloudinaryConfigured() || !publicId.trim()) {
    return false
  }
  configureCloudinary()
  const res = (await cloudinary.uploader.destroy(publicId, {
    invalidate: true,
    resource_type: 'image',
  })) as { result?: string }
  return res.result === 'ok' || res.result === 'not found'
}

