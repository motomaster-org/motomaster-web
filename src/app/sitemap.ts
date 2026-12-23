import type { MetadataRoute } from 'next'
import { getBrands, getCategories, getProducts } from '@/lib/db/catalog-repo'
import { absoluteUrl, filterActiveSitemapData } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, brands] = await Promise.all([
    getProducts(),
    getCategories(),
    getBrands(),
  ])

  const { activeCategories, activeBrands, activeProducts } = filterActiveSitemapData({
    products,
    categories,
    brands,
  })

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/'),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: absoluteUrl('/shop'),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/new-arrivals'),
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/best-sellers'),
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/about'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]

  const categoryRoutes: MetadataRoute.Sitemap = activeCategories.map((cat) => ({
    url: absoluteUrl(`/category/${cat.slug}`),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const brandRoutes: MetadataRoute.Sitemap = activeBrands.map((brand) => ({
    url: absoluteUrl(`/brand/${brand.slug}`),
    changeFrequency: 'weekly',
    priority: 0.75,
  }))

  const productRoutes: MetadataRoute.Sitemap = activeProducts.map((product) => ({
    url: absoluteUrl(`/products/${product.slug}`),
    lastModified: product.createdAt ? new Date(product.createdAt) : undefined,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  return [...staticRoutes, ...categoryRoutes, ...brandRoutes, ...productRoutes]
}

