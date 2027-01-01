import type { MetadataRoute } from 'next'
import { LOCAL_SITE_ORIGIN, configuredSiteOrigin } from '@/lib/academy/site-url'

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = configuredSiteOrigin() ?? LOCAL_SITE_ORIGIN
  const lastModified = new Date('2026-12-16')
  // Only indexable pages belong here; the sign-in and sign-up pages are noindex.
  return [
    { url: `${origin}/`, lastModified, changeFrequency: 'monthly', priority: 1 },
    { url: `${origin}/privacy`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${origin}/terms`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
