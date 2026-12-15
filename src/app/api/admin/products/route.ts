import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { createProduct, getProducts } from '@/lib/db/catalog-repo'
import { slugify } from '@/lib/format'

const productSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  sku: z.string().trim().optional(),
  subtitle: z.string().trim().min(2),
  brandId: z.number().int().positive(),
  categoryId: z.number().int().positive(),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().nullable().optional(),
  packCount: z.number().int().min(1).max(12).nullable().optional(),
  volumeLabel: z.string().trim().min(1).default('1000 ml'),
  cutLevel: z.number().int().min(0).max(10).nullable().optional(),
  glossLevel: z.number().int().min(0).max(10).nullable().optional(),
  description: z.string().trim().min(5),
  howToUse: z.string().trim().min(5),
  primaryImageUrl: z.string().trim().min(1),
  galleryUrls: z.array(z.string().trim()).optional(),
  stockQty: z.number().int().min(0).default(25),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  bestSellerRank: z.number().int().min(1).max(99).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
})

export async function GET() {
  try {
    await requireAdminUser()
    const products = await getProducts({ includeInactive: true })
    return NextResponse.json({ products })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminUser()
    const body = await req.json()
    const parsed = productSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product payload.' },
        { status: 400 }
      )
    }

    const d = parsed.data
    const generatedSku = `MM-${slugify(d.name).replace(/-/g, '').toUpperCase().slice(0, 8) || 'ITEM'}-${Math.floor(100 + Math.random() * 900)}`
    const product = await createProduct({
      slug: d.slug && d.slug.length > 0 ? slugify(d.slug) : slugify(d.name),
      sku: d.sku && d.sku.length > 0 ? d.sku.toUpperCase() : generatedSku,
      name: d.name,
      subtitle: d.subtitle,
      brandId: d.brandId,
      categoryId: d.categoryId,
      price: d.price,
      compareAtPrice: d.compareAtPrice ?? null,
      packCount: d.packCount ?? null,
      volumeLabel: d.volumeLabel,
      cutLevel: d.cutLevel ?? null,
      glossLevel: d.glossLevel ?? null,
      description: d.description,
      howToUse: d.howToUse,
      primaryImageUrl: d.primaryImageUrl,
      galleryUrls: d.galleryUrls && d.galleryUrls.length > 0 ? d.galleryUrls : [d.primaryImageUrl],
      stockQty: d.stockQty,
      isNewArrival: d.isNewArrival,
      isBestSeller: d.isBestSeller,
      bestSellerRank: d.bestSellerRank ?? null,
      isFeatured: d.isFeatured,
      isActive: d.isActive,
    })

    return NextResponse.json({ product }, { status: 201 })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create product.' },
      { status: 500 }
    )
  }
}

