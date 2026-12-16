import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'
import { absoluteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const bestTitle = 'Best Sellers | Moto Master Car Care'
const bestDescription =
  'Explore Moto Master Car Care top-rated car care and detailing essentials in Angamaly, Ernakulam, Kerala.'

export const metadata: Metadata = {
  title: bestTitle,
  description: bestDescription,
  alternates: {
    canonical: '/best-sellers',
  },
  openGraph: {
    type: 'website',
    url: absoluteUrl('/best-sellers'),
    title: bestTitle,
    description: bestDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: bestTitle,
    description: bestDescription,
  },
}

export default async function BestSellersPage() {
  const [allProducts, brands, categories] = await Promise.all([
    getProducts(),
    getBrands(),
    getCategories(),
  ])

  const bestSellers = allProducts
    .filter((p) => p.isBestSeller)
    .sort((a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99))
  const items = bestSellers.length > 0 ? bestSellers : allProducts

  return (
    <CatalogCollectionClient
      eyebrow="02 / The edit"
      title="Best Sellers"
      description="Our most requested compounds, finishing polishes, and value kits ranked by detailers."
      products={items}
      allProducts={allProducts}
      brands={brands}
      categories={categories}
      showCategoryPills
      badgeMode="rank"
    />
  )
}

