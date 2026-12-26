import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

const newArrivalsDescription =
  'Discover the latest car wash machines, detailing compounds, and automotive care products in Kerala — serving Angamaly (Ernakulam), Idukki, and all of India.'

export const metadata: Metadata = {
  title: 'New Arrivals',
  description: newArrivalsDescription,
  alternates: {
    canonical: '/new-arrivals',
  },
  openGraph: {
    title: 'New Arrivals | Moto Master Car Care',
    description: newArrivalsDescription,
    url: '/new-arrivals',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'New Arrivals | Moto Master Car Care',
    description: newArrivalsDescription,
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

