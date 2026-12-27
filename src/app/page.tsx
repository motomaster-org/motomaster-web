import type { Metadata } from 'next'
import { JsonLd } from '@/components/JsonLd'
import { StorefrontHome } from '@/components/StorefrontHome'
import { getBrands, getCategories, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings()
  const title = 'Moto Master Car Care | Car Wash Machines & Detailing Products in Kerala'
  const description =
    'Shop car wash machines, pressure washers, foam cannons, and professional car detailing products in Angamaly, Ernakulam, Kerala. Serving all of Kerala and India with fast dispatch.'
  const heroImg =
    settings.heroImageUrl?.split(',')[0]?.trim() ||
    settings.heroBanners?.[0]?.desktopImageUrl ||
    '/moto-master-logo.png'

  return {
    title: {
      absolute: title,
    },
    description,
    alternates: {
      canonical: '/',
    },
    openGraph: {
      title,
      description,
      url: '/',
      type: 'website',
      images: [{ url: heroImg, alt: settings.storeName }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [heroImg],
    },
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const params = await searchParams
  const [products, brands, categories, settings] = await Promise.all([
    getProducts(),
    getBrands(),
    getCategories(),
    getStoreSettings(),
  ])

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://motomastercarcare.in').replace(
    /\/$/,
    ''
  )
  const logoPath = settings.logoUrl?.trim() || '/moto-master-logo.png'
  const logoUrl = logoPath.startsWith('http') ? logoPath : `${siteUrl}${logoPath}`
  const sameAs = Object.values(settings.socialLinks || {}).filter(
    (url) => typeof url === 'string' && url.trim().length > 0
  )

  const localBusinessSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['AutoPartsStore', 'LocalBusiness'],
    name: settings.storeName || 'Moto Master Car Care',
    description:
      settings.aboutText ||
      'Car care products, car wash machines, pressure washers, and detailing supplies in Kerala.',
    url: siteUrl,
    logo: logoUrl,
    ...(settings.supportEmail ? { email: settings.supportEmail } : {}),
    areaServed: ['Angamaly', 'Ernakulam', 'Kerala', 'India'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Angamaly Perumbavoor Road, Nearby Landmark: Opp., Angamaly',
      addressLocality: 'Angamaly',
      addressRegion: 'Kerala',
      postalCode: '683572',
      addressCountry: 'IN',
    },
    ...(settings.dispatchHours ? { openingHours: settings.dispatchHours } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }

  const websiteSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.storeName || 'Moto Master Car Care',
    url: siteUrl,
  }

  return (
    <>
      <JsonLd data={localBusinessSchema} />
      <JsonLd data={websiteSchema} />
      <StorefrontHome
        products={products}
        brands={brands}
        categories={categories}
        initialSettings={settings}
        initialCategory={params.category || 'All products'}
      />
    </>
  )
}
