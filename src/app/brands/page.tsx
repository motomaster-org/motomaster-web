import type { Metadata } from 'next'
import { BrandsDirectoryClient } from '@/components/BrandsDirectoryClient'
import { JsonLd } from '@/components/JsonLd'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

const brandsDescription =
  'Browse all car care, car wash machine, and detailing brands at Moto Master Car Care in Angamaly, Ernakulam, Kerala.'

export const metadata: Metadata = {
  title: 'Shop by Brand',
  description: brandsDescription,
  alternates: {
    canonical: '/brands',
  },
  openGraph: {
    title: 'Shop by Brand | Moto Master Car Care',
    description: brandsDescription,
    url: '/brands',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shop by Brand | Moto Master Car Care',
    description: brandsDescription,
  },
}

export default async function BrandsPage() {
  const [brands, products, categories] = await Promise.all([
    getBrands(),
    getProducts(),
    getCategories(),
  ])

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
        name: 'Brands',
        item: `${siteUrl}/brands`,
      },
    ],
  }

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <BrandsDirectoryClient brands={brands} products={products} categories={categories} />
    </>
  )
}

