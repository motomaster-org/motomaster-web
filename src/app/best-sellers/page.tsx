import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

const bestSellersDescription =
  'Explore Moto Master Car Care top-rated car wash machines, polishing compounds, and detailing essentials trusted by studios in Angamaly (Ernakulam), Idukki, and across Kerala.'

export const metadata: Metadata = {
  title: 'Best Sellers',
  description: bestSellersDescription,
  alternates: {
    canonical: '/best-sellers',
  },
  openGraph: {
    title: 'Best Sellers | Moto Master Car Care',
    description: bestSellersDescription,
    url: '/best-sellers',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Best Sellers | Moto Master Car Care',
    description: bestSellersDescription,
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

