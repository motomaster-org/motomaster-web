import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import {
  deleteCategory,
  deleteProduct,
  getCategories,
  getProducts,
  updateCategory,
} from '@/lib/db/catalog-repo'
import { cleanupUnusedCloudinaryAsset } from '@/lib/db/order-repo'
import { dbExecute } from '@/lib/db/pool'
import { slugify } from '@/lib/format'

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  parentId: z.number().int().positive().nullable().optional(),
  description: z.string().trim().nullable().optional(),
  imageUrl: z.string().trim().nullable().optional(),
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
    const catId = Number(id)
    if (!Number.isInteger(catId) || catId <= 0) {
      return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 })
    }
    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid category update payload' }, { status: 400 })
    }
    const prev = (await getCategories(true)).find((c) => c.id === catId)
    const updated = await updateCategory(catId, {
      ...parsed.data,
      ...(parsed.data.name ? { slug: slugify(parsed.data.name) } : {}),
    })
    if (!updated) return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    if (prev?.imageUrl && prev.imageUrl !== updated.imageUrl) {
      await cleanupUnusedCloudinaryAsset(prev.imageUrl)
    }
    return NextResponse.json({ category: updated })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update category' },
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
    const catId = Number(id)
    if (!Number.isInteger(catId) || catId <= 0) {
      return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 })
    }

    const { searchParams } = new URL(req.url)
    const cascade = searchParams.get('cascade') === 'true'
    const reassignParam = searchParams.get('reassignTo')
    const reassignTo = reassignParam ? Number(reassignParam) : null

    const allCats = await getCategories(true)
    const prev = allCats.find((c) => c.id === catId)
    if (!prev) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const subIds = new Set(allCats.filter((c) => c.parentId === catId).map((c) => c.id))
    const allProducts = await getProducts({ includeInactive: true })
    const linkedProducts = allProducts.filter(
      (p) => p.categoryId === catId || (p.categoryId !== null && subIds.has(p.categoryId))
    )

    let deletedProductIds: number[] = []
    let movedCount = 0
    const urlsToClean = new Set<string>()
    if (prev.imageUrl) urlsToClean.add(prev.imageUrl)

    if (linkedProducts.length > 0) {
      if (reassignTo && Number.isInteger(reassignTo) && reassignTo !== catId) {
        const target = allCats.find((c) => c.id === reassignTo)
        if (!target) {
          return NextResponse.json(
            { error: 'Target category for reassignment not found.' },
            { status: 400 }
          )
        }
        const moveRes = await dbExecute(
          'UPDATE products SET category_id = ? WHERE category_id = ?',
          [reassignTo, catId]
        )
        movedCount = moveRes.affectedRows
      } else if (cascade) {
        for (const prod of linkedProducts) {
          if (prod.primaryImageUrl) urlsToClean.add(prod.primaryImageUrl)
          for (const u of prod.galleryUrls) {
            if (u) urlsToClean.add(u)
          }
          const removed = await deleteProduct(prod.id)
          if (removed) deletedProductIds.push(prod.id)
        }
      } else {
        return NextResponse.json(
          {
            error: `Category "${prev.name}" has ${linkedProducts.length} product(s). Pass ?reassignTo=<id> or ?cascade=true to remove it.`,
          },
          { status: 409 }
        )
      }
    }

    const deleted = await deleteCategory(catId)
    if (deleted) {
      for (const url of urlsToClean) {
        await cleanupUnusedCloudinaryAsset(url)
      }
    }

    return NextResponse.json({
      deleted,
      deletedProductIds,
      reassignedTo: reassignTo && movedCount > 0 ? reassignTo : null,
      movedCount,
    })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    console.error('[DELETE /api/admin/categories]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Cannot delete category.' },
      { status: 500 }
    )
  }
}

