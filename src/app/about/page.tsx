import type { Metadata } from 'next'
import { AboutPageClient } from '@/components/AboutPageClient'
import { getCategories, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'
import { absoluteUrl, LOCAL_SEO_KEYWORDS } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const aboutTitle = 'About Us | Moto Master Car Care'
const aboutDescription =
  'Learn about Moto Master Car Care in Angamaly, Ernakulam, Kerala — your trusted destination for authentic car wash, paint correction, and detailing products.'

export const metadata: Metadata = {
  title: aboutTitle,
  description: aboutDescription,
  keywords: LOCAL_SEO_KEYWORDS,
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    type: 'website',
    url: absoluteUrl('/about'),
    title: aboutTitle,
    description: aboutDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: aboutTitle,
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
