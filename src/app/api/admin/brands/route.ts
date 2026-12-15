import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { createBrand, getBrands } from '@/lib/db/catalog-repo'
import { slugify } from '@/lib/format'

const brandSchema = z.object({
  name: z.string().trim().min(2),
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
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    }
    const brand = await createBrand({
      name: parsed.data.name,
      slug: slugify(parsed.data.name),
      description: parsed.data.description ?? null,
      logoUrl: parsed.data.logoUrl ?? null,
      isActive: true,
      sortOrder: 10,
    })
    return NextResponse.json({ brand }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to create brand' }, { status: 500 })
  }
}

