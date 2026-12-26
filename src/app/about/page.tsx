import type { Metadata } from 'next'
import { AboutPageClient } from '@/components/AboutPageClient'
import { getCategories, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

const aboutDescription =
  'Learn about Moto Master Car Care — your trusted supplier of car wash machines, pressure washers, and detailing products in Angamaly (Ernakulam), Idukki, and across Kerala.'

export const metadata: Metadata = {
  title: 'About Us',
  description: aboutDescription,
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About Us | Moto Master Car Care',
    description: aboutDescription,
    url: '/about',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Us | Moto Master Car Care',
    description: aboutDescription,
  },
}

export default async function AboutPage() {
  const [settings, products, categories] = await Promise.all([
    getStoreSettings(),
    getProducts(),
    getCategories(),
  ])

  return (
    <AboutPageClient
      settings={settings}
      products={products}
      categories={categories}
    />
  )
}
