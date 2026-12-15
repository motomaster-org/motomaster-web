import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'New Arrivals | Moto Master Car Care',
  description:
    'Discover the latest detailing compounds, polishes, and kits added to Moto Master Car Care.',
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

