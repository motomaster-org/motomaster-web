import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { createBrand, getBrands } from '@/lib/db/catalog-repo'
import { slugify } from '@/lib/format'

const brandSchema = z.object({
  name: z.string().trim().min(1, 'Brand name is required.'),
  description: z.string().trim().nullable().optional(),
  logoUrl: z.string().trim().nullable().optional(),
})

export async function GET() {
  try {
    await requireAdminUser()
    const brands = await getBrands(true)
    return NextResponse.json({ brands })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminUser()
    const body = await req.json()
    const parsed = brandSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Brand name is required.' },
        { status: 400 }
      )
    }

    const existingBrands = await getBrands(true)
    const duplicateName = existingBrands.find(
      (b) => b.name.toLowerCase() === parsed.data.name.toLowerCase()
    )
    if (duplicateName) {
      return NextResponse.json(
        { error: `Brand "${duplicateName.name}" already exists.` },
        { status: 409 }
      )
    }

    const existingSlugs = new Set(existingBrands.map((b) => b.slug.toLowerCase()))
    const baseSlug = slugify(parsed.data.name) || `brand-${Date.now()}`
    let uniqueSlug = baseSlug
    let counter = 2
    while (existingSlugs.has(uniqueSlug.toLowerCase())) {
      uniqueSlug = `${baseSlug}-${counter}`
      counter += 1
    }

    const maxSort = existingBrands.reduce((max, b) => Math.max(max, b.sortOrder), 0)
    const brand = await createBrand({
      name: parsed.data.name,
      slug: uniqueSlug,
      description: parsed.data.description ?? null,
      logoUrl: parsed.data.logoUrl?.trim() ? parsed.data.logoUrl.trim() : null,
      isActive: true,
      sortOrder: maxSort + 10,
    })

    return NextResponse.json({ brand }, { status: 201 })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const mysqlCode = (err as { code?: string })?.code
    if (mysqlCode === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'A brand with this name or slug already exists.' },
        { status: 409 }
      )
    }
    console.error('[POST /api/admin/brands]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create brand.' },
      { status: 500 }
    )
  }
}
