import type { Metadata } from 'next'
import { StorefrontHome } from '@/components/StorefrontHome'
import { getBrands, getCategories, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'
import {
  absoluteUrl,
  buildLocalBusinessJsonLd,
  buildWebsiteJsonLd,
  LOCAL_SEO_KEYWORDS,
} from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings()
  const title = `${settings.storeName} — Car Care & Detailing Products in Angamaly, Ernakulam`
  const description = `${settings.heroSubtitle} Shop car care products and detailing essentials in Angamaly, Ernakulam, Kerala.`
  const firstHero = settings.heroImageUrl?.split(',')[0]?.trim()
  const image = absoluteUrl(firstHero || settings.logoUrl)
  return {
    title,
    description,
    keywords: [settings.storeName, ...LOCAL_SEO_KEYWORDS],
    alternates: {
      canonical: '/',
    },
    openGraph: {
      type: 'website',
      url: absoluteUrl('/'),
      title,
      description,
      images: [{ url: image, alt: settings.storeName }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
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

  const localBusinessJsonLd = buildLocalBusinessJsonLd(settings)
  const websiteJsonLd = buildWebsiteJsonLd(settings)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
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
