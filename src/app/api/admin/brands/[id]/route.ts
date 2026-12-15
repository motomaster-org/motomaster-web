import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { deleteBrand, getBrands, updateBrand } from '@/lib/db/catalog-repo'
import { cleanupUnusedCloudinaryAsset } from '@/lib/db/order-repo'
import { slugify } from '@/lib/format'

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  description: z.string().trim().nullable().optional(),
  logoUrl: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
})

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const brandId = Number(id)
    if (!Number.isInteger(brandId) || brandId <= 0) {
      return NextResponse.json({ error: 'Invalid brand ID' }, { status: 400 })
    }
    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid brand update payload' }, { status: 400 })
    }
    const prev = (await getBrands(true)).find((b) => b.id === brandId)
    const updated = await updateBrand(brandId, {
      ...parsed.data,
      ...(parsed.data.name ? { slug: slugify(parsed.data.name) } : {}),
    })
    if (!updated) return NextResponse.json({ error: 'Brand not found' }, { status: 404 })
    if (prev?.logoUrl && prev.logoUrl !== updated.logoUrl) {
      await cleanupUnusedCloudinaryAsset(prev.logoUrl)
    }
    return NextResponse.json({ brand: updated })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update brand' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const brandId = Number(id)
    if (!Number.isInteger(brandId) || brandId <= 0) {
      return NextResponse.json({ error: 'Invalid brand ID' }, { status: 400 })
    }
    const prev = (await getBrands(true)).find((b) => b.id === brandId)
    const deleted = await deleteBrand(brandId)
    if (deleted && prev?.logoUrl) {
      await cleanupUnusedCloudinaryAsset(prev.logoUrl)
    }
    return NextResponse.json({ deleted })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Cannot delete brand while products are assigned to it.' },
      { status: 409 }
    )
  }
}

