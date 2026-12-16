import type { MetadataRoute } from 'next'
import { LOCAL_SITE_ORIGIN, configuredSiteOrigin } from '@/lib/academy/site-url'

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = configuredSiteOrigin() ?? LOCAL_SITE_ORIGIN
  const lastModified = new Date('2026-12-16')
  return [
    { url: `${origin}/`, lastModified, changeFrequency: 'monthly', priority: 1 },
    { url: `${origin}/register`, lastModified, changeFrequency: 'yearly', priority: 0.8 },
    { url: `${origin}/login`, lastModified, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${origin}/student-login`, lastModified, changeFrequency: 'yearly', priority: 0.5 },
  ]
}
