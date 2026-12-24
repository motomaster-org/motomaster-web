import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { getStoreSettings, updateStoreSettings } from '@/lib/db/catalog-repo'

const weightSlabSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  minGrams: z.number().min(0),
  maxGrams: z.number().min(0).nullable(),
  charge: z.number().min(0),
})

const heroBannerSlideSchema = z.object({
  id: z.string().trim().min(1).max(60),
  eyebrow: z.string().trim().max(120),
  title: z.string().trim().min(1, 'Hero banner title is required.').max(160),
  subtitle: z.string().trim().max(400),
  desktopImageUrl: z.string().trim().min(1, 'Desktop banner image is required.'),
  mobileImageUrl: z.string().trim().nullable(),
})

const settingsSchema = z.object({
  storeName: z.string().trim().min(2).optional(),
  tagline: z.string().trim().min(2).optional(),
  currencyCode: z.enum(['INR', 'USD']).optional(),
  currencySymbol: z.string().trim().min(1).max(5).optional(),
  freeShippingThreshold: z.number().min(0).optional(),
  shippingFee: z.number().min(0).optional(),
  nonWeightShippingEnabled: z.boolean().optional(),
  nonWeightFixedCharge: z.number().min(0).optional(),
  nonWeightFreeShippingThreshold: z.number().min(0).optional(),
  weightPricingMode: z.enum(['per_kg', 'slabs']).optional(),
  weightBaseGrams: z.number().int().min(100).max(100000).optional(),
  weightBaseCharge: z.number().min(0).optional(),
  weightAdditionalKgCharge: z.number().min(0).optional(),
  weightShippingSlabs: z.array(weightSlabSchema).min(1).max(20).optional(),
  announcementText: z.string().trim().min(2).optional(),
  headerBadgeText: z.string().trim().optional(),
  heroEyebrow: z.string().trim().optional(),
  heroTitle: z.string().trim().min(1).optional(),
  heroSubtitle: z.string().trim().optional(),
  heroImageUrl: z.string().trim().min(1).optional(),
  heroMobileImageUrl: z.string().trim().nullable().optional(),
  heroBanners: z.array(heroBannerSlideSchema).min(1).max(15).optional(),
  offerEyebrow: z.string().trim().optional(),
  offerTitle: z.string().trim().min(1).optional(),
  offerSubtitle: z.string().trim().optional(),
  offerImageUrl: z.string().trim().min(1).optional(),
  offerMobileImageUrl: z.string().trim().nullable().optional(),
  logoUrl: z.string().trim().min(1).optional(),
  supportEmail: z.string().trim().optional(),
  dispatchHours: z.string().trim().optional(),
  footerBadgeText: z.string().trim().optional(),
  aboutText: z.string().trim().optional(),
  aboutImageUrl: z.string().trim().nullable().optional(),
  storeAddress: z.string().trim().max(400).optional(),
  socialLinks: z
    .object({
      instagram: z.string().trim().max(300),
      facebook: z.string().trim().max(300),
      youtube: z.string().trim().max(300),
      whatsapp: z.string().trim().max(300),
    })
    .optional(),
})

export async function GET() {
  try {
    await requireAdminUser()
    const settings = await getStoreSettings()
    return NextResponse.json({ settings })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdminUser()
    const body = await req.json()
    const parsed = settingsSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid settings.' },
        { status: 400 }
      )
    }
    const settings = await updateStoreSettings(parsed.data)

    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/about')
    revalidatePath('/admin')

    return NextResponse.json({ settings })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}

