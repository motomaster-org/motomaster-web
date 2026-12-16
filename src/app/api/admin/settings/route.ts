import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { getStoreSettings, updateStoreSettings } from '@/lib/db/catalog-repo'
import { cleanupUnusedCloudinaryAsset } from '@/lib/db/order-repo'

const settingsSchema = z.object({
  storeName: z.string().trim().min(2).optional(),
  tagline: z.string().trim().min(2).optional(),
  currencyCode: z.enum(['INR', 'USD']).optional(),
  currencySymbol: z.string().trim().min(1).max(5).optional(),
  freeShippingThreshold: z.number().min(0).optional(),
  shippingFee: z.number().min(0).optional(),
  announcementText: z.string().trim().min(2).optional(),
  headerBadgeText: z.string().trim().optional(),
  heroEyebrow: z.string().trim().optional(),
  heroTitle: z.string().trim().min(1).optional(),
  heroSubtitle: z.string().trim().optional(),
  heroImageUrl: z.string().trim().min(1).optional(),
  offerEyebrow: z.string().trim().optional(),
  offerTitle: z.string().trim().min(1).optional(),
  offerSubtitle: z.string().trim().optional(),
  offerImageUrl: z.string().trim().min(1).optional(),
  logoUrl: z.string().trim().min(1).optional(),
  supportEmail: z.string().trim().optional(),
  dispatchHours: z.string().trim().optional(),
  footerBadgeText: z.string().trim().optional(),
  aboutText: z.string().trim().optional(),
})

export async function GET() {
  try {
    await requireAdminUser()
    const settings = await getStoreSettings()
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/admin')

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
    const previous = await getStoreSettings()
    const settings = await updateStoreSettings(parsed.data)

    const oldBannerUrls = [previous.heroImageUrl, previous.offerImageUrl, previous.logoUrl]
    const nextBannerUrls = new Set([settings.heroImageUrl, settings.offerImageUrl, settings.logoUrl])
    for (const oldUrl of oldBannerUrls) {
      if (!nextBannerUrls.has(oldUrl)) {
        await cleanupUnusedCloudinaryAsset(oldUrl)
      }
    }

    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/admin')

    return NextResponse.json({ settings })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}

