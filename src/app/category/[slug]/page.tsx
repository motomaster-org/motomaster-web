import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
} from '@/lib/seo'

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
    return {
      title: 'Category Not Found | Moto Master Car Care',
      robots: { index: false, follow: false },
    }
  }
  const title = `${category.name} | Moto Master Car Care`
  const description = category.description
    ? `${category.description} Available in Angamaly, Ernakulam, Kerala.`
    : `Shop ${category.name} at Moto Master Car Care in Angamaly, Ernakulam, Kerala.`
  const canonicalPath = `/category/${category.slug}`

  return {
    title,
    description,
    keywords: [`${category.name} in Angamaly`, `${category.name} in Ernakulam`, 'Automotive Care Products in Kerala'],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      url: absoluteUrl(canonicalPath),
      title,
      description,
      ...(category.imageUrl
        ? { images: [{ url: absoluteUrl(category.imageUrl), alt: category.name }] }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(category.imageUrl ? { images: [absoluteUrl(category.imageUrl)] } : {}),
    },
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

  const subCategoryIds = new Set(
    categories.filter((c) => c.parentId === category.id).map((c) => c.id)
  )

  const filteredProducts = allProducts.filter((product) => {
    if (slug === 'duos') return product.packCount === 2
    if (slug === 'trios') return product.packCount === 3
    if (category.parentId === null) {
      return (
        product.categoryId === category.id ||
        (product.categoryId !== null && subCategoryIds.has(product.categoryId))
      )
    }
    return product.categoryId === category.id
  })

  const description =
    category.description ||
    `Browse our curated ${category.name.toLowerCase()} selection built for clean, fast paint correction.`

  const collectionJsonLd = buildCollectionJsonLd({
    name: category.name,
    description,
    path: `/category/${category.slug}`,
  })
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: category.name, path: `/category/${category.slug}` },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <CatalogCollectionClient
        eyebrow="Category collection"
        title={category.name}
        description={description}
        products={filteredProducts}
        allProducts={allProducts}
        brands={brands}
        categories={categories}
        initialCategory={category.name}
        showCategoryPills={false}
        badgeMode="default"
      />
    </>
  )
}
