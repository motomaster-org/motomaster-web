import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { ProductDetailClient } from '@/components/ProductDetailClient'
import { getCategories, getProductBySlug, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) {
    return { title: 'Product Not Found' }
  }

  const title = `${product.brandName} ${product.name}`
  const description = product.subtitle
    ? `${product.subtitle} Available at Moto Master Car Care in Angamaly, Ernakulam, Kerala with pan-India delivery.`
    : `Buy ${product.brandName} ${product.name} at Moto Master Car Care in Angamaly, Ernakulam, Kerala with fast dispatch across India.`
  const canonicalUrl = `/products/${product.slug}`

  return {
    title,
    description,
    keywords: [
      product.name,
      product.brandName,
      product.categoryName,
      'car care products Kerala',
      'car detailing Ernakulam',
      'car wash Angamaly',
      'Moto Master Car Care',
    ].filter(Boolean),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | Moto Master Car Care`,
      description,
      url: canonicalUrl,
      type: 'website',
      images: product.primaryImageUrl
        ? [{ url: product.primaryImageUrl, alt: title }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Moto Master Car Care`,
      description,
      images: product.primaryImageUrl ? [product.primaryImageUrl] : undefined,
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
  const [product, allProducts, categories] = await Promise.all([
    getProductBySlug(slug),
    getProducts(),
    getCategories(),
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

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://motomastercarcare.in').replace(
    /\/$/,
    ''
  )
  const productUrl = `${siteUrl}/products/${product.slug}`
  const productImages = [product.primaryImageUrl, ...(product.galleryUrls || [])].filter(Boolean)

  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.subtitle,
    ...(productImages.length > 0 ? { image: productImages } : {}),
    sku: product.sku || product.slug || String(product.id),
    brand: {
      '@type': 'Brand',
      name: product.brandName,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'INR',
      price: product.price,
      availability:
        product.stockQty > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  }

  const breadcrumbItems: Array<Record<string, unknown>> = [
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
  ]

  if (product.categoryName && product.categorySlug) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: product.categoryName,
      item: `${siteUrl}/category/${product.categorySlug}`,
    })
  }

  breadcrumbItems.push({
    '@type': 'ListItem',
    position: breadcrumbItems.length + 1,
    name: product.name,
    item: productUrl,
  })

  const breadcrumbSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems,
  }

  return (
    <>
      <JsonLd data={productSchema} />
      <JsonLd data={breadcrumbSchema} />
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
