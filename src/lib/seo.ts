import type { Metadata } from 'next'
import type { Brand, Category, Product, StoreSettings } from '@/types/store'

export const VERIFIED_BUSINESS = {
  name: 'Moto Master Car Care',
  streetAddress:
    'Ground Floor, Building No. 24/452, Adam Bypass Complex, Angamaly Perumbavoor Road, Opposite LF Hospital, Angamaly Town Junction',
  locality: 'Angamaly',
  region: 'Kerala',
  district: 'Ernakulam',
  postalCode: '683572',
  country: 'IN',
  phone: '+91 9633500446',
  timezone: 'Asia/Kolkata',
  hasMap:
    'https://www.google.com/maps?ll=10.190447,76.38864&z=15&t=h&hl=en&gl=IN&mapclient=embed&cid=488373761966634048',
  latitude: 10.190447,
  longitude: 76.38864,
} as const

export const LOCAL_SEO_KEYWORDS = [
  'Car Care Products in Angamaly',
  'Car Detailing Products in Angamaly',
  'Car Wash Products in Ernakulam',
  'Automotive Care Products in Kerala',
]

export function getSiteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    'http://localhost:3000'
  try {
    const parsed = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
    return `${parsed.protocol}//${parsed.host}`.replace(/\/$/, '')
  } catch {
    return 'http://localhost:3000'
  }
}

export function absoluteUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return getSiteOrigin()
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${getSiteOrigin()}${normalized}`
}

export const NOINDEX_METADATA: Pick<Metadata, 'robots'> = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
}

export function buildLocalBusinessJsonLd(settings: StoreSettings): Record<string, unknown> {
  const origin = getSiteOrigin()
  const logoUrl = absoluteUrl(settings.logoUrl)
  const firstHero = settings.heroImageUrl?.split(',')[0]?.trim()
  const heroUrl = absoluteUrl(firstHero || settings.logoUrl)

  return {
    '@context': 'https://schema.org',
    '@type': 'AutoPartsStore',
    '@id': `${origin}/#organization`,
    name: settings.storeName || VERIFIED_BUSINESS.name,
    description: `${settings.heroSubtitle} Available in Angamaly, Ernakulam, Kerala.`,
    url: origin,
    logo: logoUrl,
    image: Array.from(new Set([heroUrl, logoUrl])),
    telephone: VERIFIED_BUSINESS.phone,
    ...(settings.supportEmail ? { email: settings.supportEmail } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: VERIFIED_BUSINESS.streetAddress,
      addressLocality: VERIFIED_BUSINESS.locality,
      addressRegion: VERIFIED_BUSINESS.region,
      postalCode: VERIFIED_BUSINESS.postalCode,
      addressCountry: VERIFIED_BUSINESS.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: VERIFIED_BUSINESS.latitude,
      longitude: VERIFIED_BUSINESS.longitude,
    },
    hasMap: VERIFIED_BUSINESS.hasMap,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
        ],
        opens: '09:30',
        closes: '18:00',
      },
    ],
    areaServed: [
      { '@type': 'City', name: VERIFIED_BUSINESS.locality },
      { '@type': 'AdministrativeArea', name: VERIFIED_BUSINESS.district },
      { '@type': 'State', name: VERIFIED_BUSINESS.region },
    ],
  }
}

export function buildWebsiteJsonLd(settings: StoreSettings): Record<string, unknown> {
  const origin = getSiteOrigin()
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: settings.storeName || VERIFIED_BUSINESS.name,
    url: origin,
    description: settings.heroSubtitle,
    publisher: {
      '@id': `${origin}/#organization`,
    },
  }
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function buildCollectionJsonLd(params: {
  name: string
  description: string
  path: string
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: params.name,
    description: params.description,
    url: absoluteUrl(params.path),
  }
}

export function buildProductJsonLd(
  product: Product,
  settings: StoreSettings
): Record<string, unknown> {
  const images = Array.from(
    new Set([product.primaryImageUrl, ...product.galleryUrls].filter(Boolean).map(absoluteUrl))
  )

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.brandName} ${product.name}`,
    sku: product.sku,
    description: product.description,
    image: images,
    brand: {
      '@type': 'Brand',
      name: product.brandName,
    },
    category: product.categoryName,
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/products/${product.slug}`),
      priceCurrency: settings.currencyCode,
      price: product.price,
      availability:
        product.stockQty > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  }
}

export function filterActiveSitemapData(params: {
  products: Product[]
  categories: Category[]
  brands: Brand[]
}) {
  const activeCategories = params.categories.filter((c) => c.isActive && Boolean(c.slug))
  const activeBrands = params.brands.filter((b) => b.isActive && Boolean(b.slug))
  const activeCategorySlugs = new Set(activeCategories.map((c) => c.slug))
  const activeBrandSlugs = new Set(activeBrands.map((b) => b.slug))

  const activeProducts = params.products.filter(
    (p) =>
      p.isActive &&
      Boolean(p.slug) &&
      activeCategorySlugs.has(p.categorySlug) &&
      activeBrandSlugs.has(p.brandSlug)
  )

  return { activeCategories, activeBrands, activeProducts }
}
