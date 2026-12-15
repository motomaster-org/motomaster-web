import { StorefrontHome } from '@/components/StorefrontHome'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const params = await searchParams
  const [products, brands, categories] = await Promise.all([
    getProducts(),
    getBrands(),
    getCategories(),
  ])

  return (
    <StorefrontHome
      products={products}
      brands={brands}
      categories={categories}
      initialCategory={params.category || 'All products'}
    />
  )
}

