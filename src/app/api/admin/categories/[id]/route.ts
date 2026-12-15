import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { deleteCategory, getCategories, updateCategory } from '@/lib/db/catalog-repo'
import { cleanupUnusedCloudinaryAsset } from '@/lib/db/order-repo'
import { slugify } from '@/lib/format'

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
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
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const catId = Number(id)
    if (!Number.isInteger(catId) || catId <= 0) {
      return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 })
    }
    const prev = (await getCategories(true)).find((c) => c.id === catId)
    const deleted = await deleteCategory(catId)
    if (deleted && prev?.imageUrl) {
      await cleanupUnusedCloudinaryAsset(prev.imageUrl)
    }
    return NextResponse.json({ deleted })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Cannot delete category while products are assigned to it.' },
      { status: 409 }
    )
  }
}

