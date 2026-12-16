import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductDetailClient } from '@/components/ProductDetailClient'
import { getCategories, getProductBySlug, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
} from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [product, settings] = await Promise.all([getProductBySlug(slug), getStoreSettings()])
  if (!product) {
    return { title: 'Product Not Found', robots: { index: false, follow: false } }
  }
  const description = `${product.subtitle} — ${product.description.slice(0, 145)}`
  const imageUrl = absoluteUrl(product.primaryImageUrl)
  const canonicalPath = `/products/${product.slug}`

  return {
    title: `${product.brandName} ${product.name}`,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      url: absoluteUrl(canonicalPath),
      title: `${product.brandName} ${product.name} | ${settings.storeName}`,
      description: product.subtitle,
      images: [{ url: imageUrl, alt: `${product.brandName} ${product.name}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.brandName} ${product.name} | ${settings.storeName}`,
      description: product.subtitle,
      images: [imageUrl],
    },
  }
}

function getBaseFormulaName(name: string): string {
  return name.replace(/\s+(Duo|Trio)$/i, '').trim().toLowerCase()
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [product, allProducts, categories, settings] = await Promise.all([
    getProductBySlug(slug),
    getProducts(),
    getCategories(),
    getStoreSettings(),
  ])

  if (!product || !product.isActive) {
    notFound()
  }

  const baseName = getBaseFormulaName(product.name)
  const variants = allProducts
    .filter(
      (p) =>
        p.brandId === product.brandId &&
        getBaseFormulaName(p.name) === baseName
    )
    .sort((a, b) => (a.packCount ?? 1) - (b.packCount ?? 1))

  const related = allProducts
    .filter((p) => p.id !== product.id && getBaseFormulaName(p.name) !== baseName)
    .slice(0, 4)

  const productJsonLd = buildProductJsonLd(product, settings)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: product.categoryName, path: `/category/${product.categorySlug}` },
    { name: `${product.brandName} ${product.name}`, path: `/products/${product.slug}` },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient
        product={product}
        variants={variants}
        related={related}
        allProducts={allProducts}
        categories={categories}
      />
    </>
  )
}
