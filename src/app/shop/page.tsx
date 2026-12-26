import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

const shopDescription =
  'Browse the complete Moto Master Car Care catalog of car wash machines, pressure washers, compounds, and detailing essentials in Angamaly (Ernakulam), Idukki, and across Kerala.'

export const metadata: Metadata = {
  title: 'Shop All',
  description: shopDescription,
  alternates: {
    canonical: '/shop',
  },
  openGraph: {
    title: 'Shop All | Moto Master Car Care',
    description: shopDescription,
    url: '/shop',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shop All | Moto Master Car Care',
    description: shopDescription,
  },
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

  const matchedCategory = sp.category
    ? categories.find(
        (c) =>
          c.slug.toLowerCase() === sp.category?.toLowerCase() ||
          c.name.toLowerCase() === sp.category?.toLowerCase()
      )
    : undefined

  const initialCategory = matchedCategory ? matchedCategory.name : 'All products'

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

