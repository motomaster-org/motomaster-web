import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const categories = await getCategories()
  const category = categories.find((c) => c.slug === slug)
  if (!category) {
    return { title: 'Category Not Found | Moto Master Car Care' }
  }
  return {
    title: `${category.name} | Moto Master Car Care`,
    description:
      category.description ||
      `Shop Moto Master ${category.name} formulated for professional detailing and paint correction.`,
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [allProducts, brands, categories] = await Promise.all([
    getProducts(),
    getBrands(),
    getCategories(),
  ])

  const category = categories.find((c) => c.slug === slug)
  if (!category) {
    notFound()
  }

  const filteredProducts = allProducts.filter((product) => {
    if (slug === 'duos') return product.packCount === 2
    if (slug === 'trios') return product.packCount === 3
    return product.categorySlug === slug || product.categoryName === category.name
  })

  return (
    <CatalogCollectionClient
      eyebrow="Category collection"
      title={category.name}
      description={
        category.description ||
        `Browse our curated ${category.name.toLowerCase()} selection built for clean, fast paint correction.`
      }
      products={filteredProducts}
      allProducts={allProducts}
      brands={brands}
      categories={categories}
      initialCategory={category.name}
      showCategoryPills={false}
      badgeMode="default"
    />
  )
}

