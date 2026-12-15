import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import {
  deleteMediaAssetById,
  findMediaReference,
  getMediaAssetById,
} from '@/lib/db/order-repo'

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const assetId = Number(id)
    if (!Number.isInteger(assetId) || assetId <= 0) {
      return NextResponse.json({ error: 'Invalid media asset ID' }, { status: 400 })
    }

    const asset = await getMediaAssetById(assetId)
    if (!asset) {
      return NextResponse.json({ error: 'Media asset not found' }, { status: 404 })
    }

    const { searchParams } = new URL(req.url)
    const force = searchParams.get('force') === 'true'
    if (!force) {
      const ref = await findMediaReference(asset.url)
      if (ref) {
        return NextResponse.json(
          {
            error: `This image is currently used by ${ref}. Replace or remove it there first, or force delete.`,
          },
          { status: 409 }
        )
      }
    }

    const deleted = await deleteMediaAssetById(assetId)
    return NextResponse.json({ deleted, publicId: asset.publicId })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete media asset.' },
      { status: 500 }
    )
  }
}

