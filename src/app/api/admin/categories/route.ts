import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { createCategory, getCategories } from '@/lib/db/catalog-repo'
import { slugify } from '@/lib/format'

const categorySchema = z.object({
  name: z.string().trim().min(2),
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
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
    }
    const category = await createCategory({
      name: parsed.data.name,
      slug: slugify(parsed.data.name),
      description: parsed.data.description ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
      isActive: true,
      sortOrder: 10,
    })
    return NextResponse.json({ category }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}

