import type { StoreSettings } from '@/types/store'

export interface OfferSlide {
  desktopImageUrl: string
  mobileImageUrl: string | null
  productSlug: string | null
}

export function parseOfferSlides(
  settings: Pick<StoreSettings, 'offerImageUrl' | 'offerMobileImageUrl' | 'offerProductSlug'>,
  options?: { keepEmpty?: boolean }
): OfferSlide[] {
  const desktopUrls = (settings.offerImageUrl || '').split(',').map((u) => u.trim())
  const mobileUrls = (settings.offerMobileImageUrl || '').split(',').map((u) => u.trim())
  const productSlugs = (settings.offerProductSlug || '').split(',').map((u) => u.trim())

  const rawCount = Math.max(1, desktopUrls.length)
  const slides: OfferSlide[] = Array.from({ length: rawCount }, (_, idx) => ({
    desktopImageUrl: desktopUrls[idx] || '',
    mobileImageUrl: mobileUrls[idx] ? mobileUrls[idx] : null,
    productSlug: productSlugs[idx] || productSlugs[0] || null,
  }))

  if (options?.keepEmpty) {
    return slides
  }

  return slides.filter((s) => s.desktopImageUrl.length > 0)
}

export function serializeOfferSlides(slides: OfferSlide[]): {
  offerImageUrl: string
  offerMobileImageUrl: string | null
  offerProductSlug: string | null
} {
  const offerImageUrl = slides.map((s) => s.desktopImageUrl.trim()).join(', ')
  const hasAnyMobile = slides.some((s) => Boolean(s.mobileImageUrl?.trim()))
  const offerMobileImageUrl = hasAnyMobile
    ? slides.map((s) => s.mobileImageUrl?.trim() || '').join(', ')
    : null
  const hasAnySlug = slides.some((s) => Boolean(s.productSlug?.trim()))
  const offerProductSlug = hasAnySlug
    ? slides.map((s) => s.productSlug?.trim() || '').join(', ')
    : null

  return {
    offerImageUrl,
    offerMobileImageUrl,
    offerProductSlug,
  }
}

