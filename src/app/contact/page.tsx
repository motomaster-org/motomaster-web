import type { Metadata } from 'next'
import { ContactPageClient } from '@/components/ContactPageClient'
import { JsonLd } from '@/components/JsonLd'
import { getCategories, getProducts, getStoreSettings } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

const contactDescription =
  'Contact Moto Master Car Care for car wash machines, pressure washers, detailing products, and studio supplies at Angamaly Perumbavoor Road, Angamaly, Ernakulam, Kerala 683572.'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: contactDescription,
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact Us | Moto Master Car Care',
    description: contactDescription,
    url: '/contact',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Us | Moto Master Car Care',
    description: contactDescription,
  },
}

export default async function ContactPage() {
  const [settings, products, categories] = await Promise.all([
    getStoreSettings(),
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
        name: 'Contact Us',
        item: `${siteUrl}/contact`,
      },
    ],
  }

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <ContactPageClient settings={settings} products={products} categories={categories} />
    </>
  )
}

