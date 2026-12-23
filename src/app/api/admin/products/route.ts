import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { createProduct, getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'
import { slugify } from '@/lib/format'

const sizeVariantSchema = z.object({
  id: z.string().trim().min(1).max(60),
  sizeLabel: z.string().trim().min(1, 'Variant size label is required.').max(60),
  price: z.number().positive('Variant price must be greater than 0.').max(9999999),
  compareAtPrice: z.number().positive().max(9999999).nullable().optional(),
  sku: z.string().trim().max(80).default(''),
  stockQty: z.number().int().min(0).default(25),
})

const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(180, 'Product name must be 180 characters or fewer.'),
  slug: z.string().trim().max(160).optional(),
  sku: z.string().trim().max(80, 'SKU must be 80 characters or fewer.').optional(),
  subtitle: z.string().trim().min(2, 'Subtitle must be at least 2 characters.').max(255, 'Subtitle must be 255 characters or fewer.'),
  brandId: z.number().int().positive('Please select a valid brand.'),
  categoryId: z.number().int().positive('Please select a valid category.').nullable().optional().default(null),
  price: z.number().positive('Price must be greater than 0.').max(9999999, 'Price is too large.'),
  compareAtPrice: z.number().positive().max(9999999).nullable().optional(),
  packCount: z.number().int().min(1).max(12).nullable().optional(),
  volumeLabel: z.string().trim().min(1, 'Volume / Pack label is required.').max(60, 'Volume / Pack label must be 60 characters or fewer.').default('1000 ml'),
  sizeVariants: z.array(sizeVariantSchema).max(12).optional().default([]),
  cutLevel: z.number().int().min(0).max(10).nullable().optional(),
  glossLevel: z.number().int().min(0).max(10).nullable().optional(),
  description: z.string().trim().min(5, 'Description must be at least 5 characters.'),
  howToUse: z.string().trim().min(5, 'How to Use must be at least 5 characters.'),
  primaryImageUrl: z.string().trim().min(1, 'Primary product image is required.'),
  galleryUrls: z.array(z.string().trim()).optional(),
  stockQty: z.number().int().min(0).default(25),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  bestSellerRank: z.number().int().min(1).max(99).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  shippingType: z.enum(['weight_based', 'non_weight_based']).default('non_weight_based'),
  weight: z.number().positive('Product weight must be greater than 0.').max(100000).nullable().optional(),
  weightUnit: z.enum(['g', 'kg']).default('g'),
})
  .superRefine((val, ctx) => {
    if (val.shippingType === 'weight_based' && (val.weight == null || val.weight <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Product weight must be a positive number for weight-based shipping.',
        path: ['weight'],
      })
    }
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
    const [existingProducts, brands, categories] = await Promise.all([
      getProducts({ includeInactive: true }),
      getBrands(true),
      getCategories(true),
    ])

    if (!brands.some((b) => b.id === d.brandId)) {
      return NextResponse.json(
        { error: 'Selected brand no longer exists. Please refresh and choose another brand.' },
        { status: 400 }
      )
    }
    if (d.categoryId != null && !categories.some((c) => c.id === d.categoryId)) {
      return NextResponse.json(
        { error: 'Selected category no longer exists. Please refresh and choose another category.' },
        { status: 400 }
      )
    }

    const existingSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()))
    const existingSkus = new Set(existingProducts.map((p) => p.sku.toLowerCase()))

    const baseSlug =
      (d.slug && d.slug.length > 0 ? slugify(d.slug) : slugify(d.name)).slice(0, 145) ||
      `product-${Date.now()}`
    let uniqueSlug = baseSlug
    let slugCounter = 2
    while (existingSlugs.has(uniqueSlug.toLowerCase())) {
      uniqueSlug = `${baseSlug}-${slugCounter}`.slice(0, 160)
      slugCounter += 1
    }

    const baseSku =
      d.sku && d.sku.length > 0
        ? d.sku.toUpperCase().slice(0, 72)
        : `MM-${slugify(d.name).replace(/-/g, '').toUpperCase().slice(0, 8) || 'ITEM'}-${Math.floor(100 + Math.random() * 900)}`
    let uniqueSku = baseSku
    while (existingSkus.has(uniqueSku.toLowerCase())) {
      uniqueSku = `${baseSku.slice(0, 72)}-${Math.floor(10 + Math.random() * 89)}`
    }

    const cleanGallery = Array.from(
      new Set(
        [d.primaryImageUrl, ...(d.galleryUrls ?? [])].map((u) => u.trim()).filter(Boolean)
      )
    ).slice(0, 4)

    const product = await createProduct({
      slug: uniqueSlug,
      sku: uniqueSku,
      name: d.name,
      subtitle: d.subtitle,
      brandId: d.brandId,
      categoryId: d.categoryId ?? null,
      price: d.price,
      compareAtPrice: d.compareAtPrice ?? null,
      packCount: d.packCount ?? null,
      volumeLabel: d.volumeLabel,
      sizeVariants: (d.sizeVariants ?? []).map((v, idx) => ({
        ...v,
        compareAtPrice: v.compareAtPrice ?? null,
        sku:
          v.sku.trim() ||
          `${uniqueSku}-${v.sizeLabel.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase() || idx + 1}`.slice(
            0,
            80
          ),
      })),
      cutLevel: d.cutLevel ?? null,
      glossLevel: d.glossLevel ?? null,
      description: d.description,
      howToUse: d.howToUse,
      primaryImageUrl: d.primaryImageUrl,
      galleryUrls: cleanGallery.length > 0 ? cleanGallery : [d.primaryImageUrl],
      stockQty: d.stockQty,
      isNewArrival: d.isNewArrival,
      isBestSeller: d.isBestSeller,
      bestSellerRank: d.bestSellerRank ?? null,
      isFeatured: d.isFeatured,
      isActive: d.isActive,
      shippingType: d.shippingType,
      weight: d.shippingType === 'weight_based' ? (d.weight ?? null) : null,
      weightUnit: d.weightUnit,
      shippingReviewRequired: false,
    })

    return NextResponse.json({ product }, { status: 201 })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const mysqlCode = (err as { code?: string })?.code
    console.error('[POST /api/admin/products]', err)
    if (mysqlCode === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'A product with this slug or SKU already exists.' },
        { status: 409 }
      )
    }
    if (mysqlCode === 'ER_NO_REFERENCED_ROW_2' || mysqlCode === 'ER_NO_REFERENCED_ROW') {
      return NextResponse.json(
        { error: 'Invalid brand or category selected.' },
        { status: 400 }
      )
    }
    if (mysqlCode === 'ER_DATA_TOO_LONG' || mysqlCode === 'ER_WARN_DATA_OUT_OF_RANGE') {
      return NextResponse.json(
        { error: 'One of the product fields exceeds the maximum allowed length or value.' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create product.' },
      { status: 500 }
    )
  }
}
