import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { deleteProduct, getProductById, updateProduct } from '@/lib/db/catalog-repo'
import { cleanupUnusedCloudinaryAsset } from '@/lib/db/order-repo'

const sizeVariantSchema = z.object({
  id: z.string().trim().min(1).max(60),
  sizeLabel: z.string().trim().min(1).max(60),
  price: z.number().positive().max(9999999),
  compareAtPrice: z.number().positive().max(9999999).nullable().optional(),
  sku: z.string().trim().max(80).default(''),
  stockQty: z.number().int().min(0).default(25),
})

const patchSchema = z.object({
  name: z.string().trim().min(2).max(180).optional(),
  slug: z.string().trim().min(2).max(160).optional(),
  sku: z.string().trim().min(2).max(80).optional(),
  subtitle: z.string().trim().min(2).max(255).optional(),
  brandId: z.number().int().positive().optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  price: z.number().positive().max(9999999).optional(),
  compareAtPrice: z.number().positive().max(9999999).nullable().optional(),
  packCount: z.number().int().min(1).max(12).nullable().optional(),
  volumeLabel: z.string().trim().min(1).max(60).optional(),
  sizeVariants: z.array(sizeVariantSchema).max(12).optional(),
  cutLevel: z.number().int().min(0).max(10).nullable().optional(),
  glossLevel: z.number().int().min(0).max(10).nullable().optional(),
  description: z.string().trim().min(5).optional(),
  howToUse: z.string().trim().min(5).optional(),
  primaryImageUrl: z.string().trim().min(1).optional(),
  galleryUrls: z.array(z.string().trim()).optional(),
  stockQty: z.number().int().min(0).optional(),
  isNewArrival: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  bestSellerRank: z.number().int().min(1).max(99).nullable().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  shippingType: z.enum(['weight_based', 'non_weight_based']).optional(),
  weight: z.number().positive('Product weight must be greater than 0.').max(100000).nullable().optional(),
  weightUnit: z.enum(['g', 'kg']).optional(),
})

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const productId = Number(id)
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 })
    }

    const previous = await getProductById(productId)
    if (!previous) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update payload.' },
        { status: 400 }
      )
    }

    const nextPrimary = parsed.data.primaryImageUrl ?? previous.primaryImageUrl
    const rawGallery =
      parsed.data.galleryUrls !== undefined
        ? [nextPrimary, ...parsed.data.galleryUrls]
        : parsed.data.primaryImageUrl !== undefined
          ? [nextPrimary, ...previous.galleryUrls]
          : undefined
    const { sizeVariants: rawSizeVariants, ...restParsed } = parsed.data
    const normalizedVariants =
      rawSizeVariants !== undefined
        ? rawSizeVariants.map((v, idx) => ({
            ...v,
            compareAtPrice: v.compareAtPrice ?? null,
            sku:
              v.sku.trim() ||
              `${previous.sku}-${v.sizeLabel.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase() || idx + 1}`.slice(
                0,
                80
              ),
          }))
        : undefined
    const effectiveShippingType = parsed.data.shippingType ?? previous.shippingType
    const effectiveWeight =
      parsed.data.weight !== undefined ? parsed.data.weight : previous.weight
    if (effectiveShippingType === 'weight_based' && (effectiveWeight == null || effectiveWeight <= 0)) {
      return NextResponse.json(
        { error: 'Product weight must be a positive number for weight-based shipping.' },
        { status: 400 }
      )
    }

    const patchPayload = {
      ...restParsed,
      ...(effectiveShippingType === 'non_weight_based' ? { weight: null } : {}),
      shippingReviewRequired: false,
      ...(normalizedVariants !== undefined ? { sizeVariants: normalizedVariants } : {}),
      ...(rawGallery !== undefined
        ? {
            galleryUrls: Array.from(
              new Set(rawGallery.map((u) => u.trim()).filter(Boolean))
            ).slice(0, 4),
          }
        : {}),
    }

    const updated = await updateProduct(productId, patchPayload)
    if (!updated) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const oldUrls = new Set([previous.primaryImageUrl, ...previous.galleryUrls])
    const nextUrls = new Set([updated.primaryImageUrl, ...updated.galleryUrls])
    for (const oldUrl of oldUrls) {
      if (!nextUrls.has(oldUrl)) {
        await cleanupUnusedCloudinaryAsset(oldUrl)
      }
    }

    return NextResponse.json({ product: updated })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    console.error('[PATCH /api/admin/products]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update product.' },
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
    const productId = Number(id)
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 })
    }

    const existing = await getProductById(productId)
    const deleted = await deleteProduct(productId)
    if (deleted && existing) {
      const urls = new Set([existing.primaryImageUrl, ...existing.galleryUrls])
      for (const url of urls) {
        await cleanupUnusedCloudinaryAsset(url)
      }
    }

    return NextResponse.json({ deleted })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}
