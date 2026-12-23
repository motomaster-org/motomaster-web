import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '@/lib/cloudinary'
import { listMediaAssets, recordMediaAsset } from '@/lib/db/order-repo'

export async function GET() {
  try {
    await requireAdminUser()
    const assets = await listMediaAssets()
    return NextResponse.json({ assets })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminUser()

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          error:
            'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env, or paste an image URL directly.',
        },
        { status: 400 }
      )
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const folder = String(formData.get('folder') || 'motomaster/products')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 })
    }

    const MAX_BANNER_BYTES = 5 * 1024 * 1024
    if (folder.includes('banners') && file.size > MAX_BANNER_BYTES) {
      return NextResponse.json(
        { error: 'Banner image must be 5 MB or smaller.' },
        { status: 400 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const uploaded = await uploadBufferToCloudinary(buffer, folder)

    const asset = await recordMediaAsset({
      publicId: uploaded.publicId,
      url: uploaded.url,
      folder,
      width: uploaded.width,
      height: uploaded.height,
      format: uploaded.format,
      bytes: uploaded.bytes,
    })

    return NextResponse.json({ url: uploaded.url, asset }, { status: 201 })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500 }
    )
  }
}

