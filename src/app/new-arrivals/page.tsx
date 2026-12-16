import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'
import { absoluteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const arrivalsTitle = 'New Arrivals | Moto Master Car Care'
const arrivalsDescription =
  'Discover the latest car wash, detailing compounds, and automotive care products at Moto Master Car Care in Angamaly, Ernakulam, Kerala.'

export const metadata: Metadata = {
  title: arrivalsTitle,
  description: arrivalsDescription,
  alternates: {
    canonical: '/new-arrivals',
  },
  openGraph: {
    type: 'website',
    url: absoluteUrl('/new-arrivals'),
    title: arrivalsTitle,
    description: arrivalsDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: arrivalsTitle,
    description: arrivalsDescription,
  },
}

export default async function NewArrivalsPage() {
  const [allProducts, brands, categories] = await Promise.all([
    getProducts(),
    getBrands(),
    getCategories(),
  ])

  const newArrivals = allProducts.filter((p) => p.isNewArrival)
  const items = newArrivals.length > 0 ? newArrivals : allProducts

  return (
    <CatalogCollectionClient
      eyebrow="01 / Just in"
      title="New Arrivals"
      description="Fresh formulations and multi-step detailing kits engineered for clean cut and deep optical clarity."
      products={items}
      allProducts={allProducts}
      brands={brands}
      categories={categories}
      showCategoryPills
      badgeMode="new"
    />
  )
}

