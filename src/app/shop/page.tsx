import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Shop All | Moto Master Car Care',
  description:
    'Browse the complete Moto Master Car Care catalog across compounds, polishes, duos, and trios.',
}

export default async function ShopAllPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; brand?: string }>
}) {
  const sp = await searchParams
  const [products, brands, categories] = await Promise.all([
    getProducts(),
    getBrands(),
    getCategories(),
  ])

  const initialCategory =
    sp.category &&
    (sp.category === 'All products' ||
      categories.some((c) => c.name.toLowerCase() === sp.category?.toLowerCase()))
      ? categories.find((c) => c.name.toLowerCase() === sp.category?.toLowerCase())?.name ??
        'All products'
      : 'All products'

  const initialBrand =
    sp.brand &&
    (sp.brand === 'All brands' ||
      brands.some((b) => b.name.toLowerCase() === sp.brand?.toLowerCase()))
      ? brands.find((b) => b.name.toLowerCase() === sp.brand?.toLowerCase())?.name ??
        'All brands'
      : 'All brands'

  return (
    <CatalogCollectionClient
      eyebrow="The full range"
      title="Shop All"
      description="Every compound, polish, duo, and trio formulated for swirl-free correction and lasting depth."
      products={products}
      allProducts={products}
      brands={brands}
      categories={categories}
      initialCategory={initialCategory}
      initialBrand={initialBrand}
      showCategoryPills
      badgeMode="default"
    />
  )
}

