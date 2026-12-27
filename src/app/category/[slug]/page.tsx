import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CatalogCollectionClient } from '@/components/CatalogCollectionClient'
import { JsonLd } from '@/components/JsonLd'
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
    return { title: 'Category Not Found' }
  }

  const description =
    category.description ||
    `Shop ${category.name} — car care products, detailing machines, and wash essentials in Angamaly, Ernakulam, Kerala with pan-India delivery.`
  const canonicalUrl = `/category/${category.slug}`

  return {
    title: category.name,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${category.name} | Moto Master Car Care`,
      description,
      url: canonicalUrl,
      type: 'website',
      images: category.imageUrl
        ? [{ url: category.imageUrl, alt: category.name }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${category.name} | Moto Master Car Care`,
      description,
      images: category.imageUrl ? [category.imageUrl] : undefined,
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

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://motomastercarcare.in').replace(
    /\/$/,
    ''
  )

  const breadcrumbSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Shop',
        item: `${siteUrl}/shop`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: category.name,
        item: `${siteUrl}/category/${category.slug}`,
      },
    ],
  }

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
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
