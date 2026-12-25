import type { Metadata } from 'next'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'
import { absoluteUrl, LOCAL_SEO_KEYWORDS } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const shopTitle = 'Shop All | Moto Master Car Care'
const shopDescription =
  'Browse the complete Moto Master Car Care catalog in Angamaly, Ernakulam, Kerala across car wash, detailing, polishes, and compounds.'

export const metadata: Metadata = {
  title: shopTitle,
  description: shopDescription,
  keywords: LOCAL_SEO_KEYWORDS,
  alternates: {
    canonical: '/shop',
  },
  openGraph: {
    type: 'website',
    url: absoluteUrl('/shop'),
    title: shopTitle,
    description: shopDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: shopTitle,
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

