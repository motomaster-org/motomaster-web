import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { createCategory, getCategories } from '@/lib/db/catalog-repo'
import { slugify } from '@/lib/format'

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required.'),
  parentId: z.number().int().positive().nullable().optional().default(null),
  description: z.string().trim().nullable().optional(),
  imageUrl: z.string().trim().nullable().optional(),
})

export async function GET() {
  try {
    await requireAdminUser()
    const categories = await getCategories(true)
    return NextResponse.json({ categories })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminUser()
    const body = await req.json()
    const parsed = categorySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Category name is required.' },
        { status: 400 }
      )
    }

    const existing = await getCategories(true)
    const parentId = parsed.data.parentId ?? null

    if (parentId !== null) {
      const parentCat = existing.find((c) => c.id === parentId)
      if (!parentCat) {
        return NextResponse.json({ error: 'Selected main category not found.' }, { status: 400 })
      }
      if (parentCat.parentId !== null) {
        return NextResponse.json(
          { error: 'Subcategories must belong to a Main Category.' },
          { status: 400 }
        )
      }
    }

    const duplicateName = existing.find(
      (c) =>
        c.parentId === parentId &&
        c.name.toLowerCase() === parsed.data.name.toLowerCase()
    )
    if (duplicateName) {
      return NextResponse.json(
        { error: `Category "${duplicateName.name}" already exists.` },
        { status: 409 }
      )
    }

    const existingSlugs = new Set(existing.map((c) => c.slug.toLowerCase()))
    const baseSlug = slugify(parsed.data.name) || `category-${Date.now()}`
    let uniqueSlug = baseSlug
    let counter = 2
    while (existingSlugs.has(uniqueSlug.toLowerCase())) {
      uniqueSlug = `${baseSlug}-${counter}`
      counter += 1
    }

    const maxSort = existing.reduce((max, c) => Math.max(max, c.sortOrder), 0)
    const category = await createCategory({
      parentId,
      name: parsed.data.name,
      slug: uniqueSlug,
      description: parsed.data.description ?? null,
      imageUrl: parentId === null && parsed.data.imageUrl?.trim() ? parsed.data.imageUrl.trim() : null,
      isActive: true,
      sortOrder: maxSort + 10,
    })
    return NextResponse.json({ category }, { status: 201 })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const mysqlCode = (err as { code?: string })?.code
    if (mysqlCode === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'A category with this name or slug already exists.' },
        { status: 409 }
      )
    }
    console.error('[POST /api/admin/categories]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create category.' },
      { status: 500 }
    )
  }
}
