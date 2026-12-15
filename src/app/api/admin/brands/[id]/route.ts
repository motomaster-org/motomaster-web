import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import {
  deleteBrand,
  deleteProduct,
  getBrands,
  getProducts,
  updateBrand,
} from '@/lib/db/catalog-repo'
import { cleanupUnusedCloudinaryAsset } from '@/lib/db/order-repo'
import { slugify } from '@/lib/format'

const patchSchema = z.object({
  name: z.string().trim().min(1).optional(),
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
      ...(parsed.data.name ? { slug: slugify(parsed.data.name) || `brand-${brandId}` } : {}),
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

    const { searchParams } = new URL(req.url)
    const cascade = searchParams.get('cascade') === 'true'

    const prev = (await getBrands(true)).find((b) => b.id === brandId)
    if (!prev) {
      return NextResponse.json({ error: 'Brand not found' }, { status: 404 })
    }

    const allProducts = await getProducts({ includeInactive: true })
    const linkedProducts = allProducts.filter((p) => p.brandId === brandId)

    if (linkedProducts.length > 0 && !cascade) {
      return NextResponse.json(
        {
          error: `Brand "${prev.name}" has ${linkedProducts.length} product(s). Pass ?cascade=true to delete the brand and its products together.`,
        },
        { status: 409 }
      )
    }

    const urlsToClean = new Set<string>()
    if (prev.logoUrl) urlsToClean.add(prev.logoUrl)

    const deletedProductIds: number[] = []
    for (const prod of linkedProducts) {
      if (prod.primaryImageUrl) urlsToClean.add(prod.primaryImageUrl)
      for (const u of prod.galleryUrls) {
        if (u) urlsToClean.add(u)
      }
      const removed = await deleteProduct(prod.id)
      if (removed) deletedProductIds.push(prod.id)
    }

    const deleted = await deleteBrand(brandId)
    if (deleted) {
      for (const url of urlsToClean) {
        await cleanupUnusedCloudinaryAsset(url)
      }
    }

    return NextResponse.json({ deleted, deletedProductIds })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    console.error('[DELETE /api/admin/brands]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete brand.' },
      { status: 500 }
    )
  }
}
