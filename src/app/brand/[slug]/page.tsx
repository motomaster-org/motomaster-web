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
  const brands = await getBrands()
  const brand = brands.find((b) => b.slug === slug)
  if (!brand) {
    return {
      title: 'Brand Not Found | Moto Master Car Care',
      robots: { index: false, follow: false },
    }
  }
  const title = `${brand.name} | Moto Master Car Care`
  const description = brand.description
    ? `${brand.description} Shop ${brand.name} in Angamaly, Ernakulam, Kerala.`
    : `Shop authentic ${brand.name} car detailing and car care products in Angamaly, Ernakulam, Kerala.`
  const canonicalPath = `/brand/${brand.slug}`

  return {
    title,
    description,
    keywords: [`${brand.name} products in Angamaly`, `${brand.name} car care Kerala`, 'Car Detailing Products in Angamaly'],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      url: absoluteUrl(canonicalPath),
      title,
      description,
      ...(brand.logoUrl
        ? { images: [{ url: absoluteUrl(brand.logoUrl), alt: brand.name }] }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(brand.logoUrl ? { images: [absoluteUrl(brand.logoUrl)] } : {}),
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

  const collectionJsonLd = buildCollectionJsonLd({
    name: brand.name,
    description,
    path: `/brand/${brand.slug}`,
  })
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: brand.name, path: `/brand/${brand.slug}` },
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
