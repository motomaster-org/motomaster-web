import type { MetadataRoute } from 'next'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://motomastercarcare.in').replace(
    /\/$/,
    ''
  )
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${siteUrl}/shop`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/brands`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/best-sellers`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/new-arrivals`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]

  try {
    const [products, categories, brands] = await Promise.all([
      getProducts(),
      getCategories(),
      getBrands(),
    ])

    const productRoutes: MetadataRoute.Sitemap = products
      .filter((p) => p.isActive && p.slug)
      .map((product) => ({
        url: `${siteUrl}/products/${product.slug}`,
        lastModified: product.createdAt ? new Date(product.createdAt) : now,
        changeFrequency: 'weekly',
        priority: 0.8,
      }))

    const categoryRoutes: MetadataRoute.Sitemap = categories
      .filter((c) => c.isActive && c.slug)
      .map((category) => ({
        url: `${siteUrl}/category/${category.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.7,
      }))

    const brandRoutes: MetadataRoute.Sitemap = brands
      .filter((b) => b.isActive && b.slug)
      .map((brand) => ({
        url: `${siteUrl}/brand/${brand.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.7,
      }))

    return [...staticRoutes, ...categoryRoutes, ...brandRoutes, ...productRoutes]
  } catch (err) {
    console.warn('[sitemap] Failed to load dynamic catalog routes:', err)
    return staticRoutes
  }
}

