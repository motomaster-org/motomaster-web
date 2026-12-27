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
  const brands = await getBrands()
  const brand = brands.find((b) => b.slug === slug)
  if (!brand) {
    return { title: 'Brand Not Found' }
  }

  const description =
    brand.description ||
    `Shop genuine ${brand.name} car care and detailing products in Angamaly, Ernakulam, Kerala at Moto Master Car Care.`
  const canonicalUrl = `/brand/${brand.slug}`

  return {
    title: brand.name,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${brand.name} | Moto Master Car Care`,
      description,
      url: canonicalUrl,
      type: 'website',
      images: brand.logoUrl
        ? [{ url: brand.logoUrl, alt: brand.name }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${brand.name} | Moto Master Car Care`,
      description,
      images: brand.logoUrl ? [brand.logoUrl] : undefined,
    },
  }
}

export default async function BrandPage({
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

  const brand = brands.find((b) => b.slug === slug)
  if (!brand) {
    notFound()
  }

  const brandProducts = allProducts.filter(
    (product) => product.brandSlug === slug || product.brandName === brand.name
  )

  const description =
    brand.description ||
    `Browse our curated ${brand.name} range available at Moto Master Car Care.`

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
        name: brand.name,
        item: `${siteUrl}/brand/${brand.slug}`,
      },
    ],
  }

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <CatalogCollectionClient
        eyebrow="Shop by Brand"
        title={brand.name}
        description={description}
        brandLogoUrl={brand.logoUrl}
        products={allProducts}
        allProducts={allProducts}
        brands={brands}
        categories={categories}
        initialBrand={brand.name}
        showCategoryPills
        showBrandFilter
        badgeMode="default"
      />
    </>
  )
}
