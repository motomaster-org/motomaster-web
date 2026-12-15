import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductDetailClient } from '@/components/ProductDetailClient'
import { getCategories, getProductBySlug, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [product, settings] = await Promise.all([getProductBySlug(slug), getStoreSettings()])
  if (!product) {
    return { title: 'Product Not Found' }
  }
  return {
    title: `${product.brandName} ${product.name}`,
    description: `${product.subtitle} — ${product.description.slice(0, 145)}`,
    openGraph: {
      title: `${product.brandName} ${product.name} | ${settings.storeName}`,
      description: product.subtitle,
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

  return (
    <ProductDetailClient
      product={product}
      variants={variants}
      related={related}
      allProducts={allProducts}
      categories={categories}
    />
  )
}
