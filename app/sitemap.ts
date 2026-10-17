import { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/env'
import { getProducts } from '@/lib/data/products'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/products`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contacts`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/reviews`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
  ]

  // Fetch products and add to sitemap
  const products = await getProducts()
  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${base}/products/${p.id}`,
    lastModified: p.createdAt ? new Date(p.createdAt) : now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [...staticPages, ...productPages]
}
