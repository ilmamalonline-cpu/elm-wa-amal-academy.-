import type { MetadataRoute } from 'next'
import { LOCAL_SITE_ORIGIN, configuredSiteOrigin } from '@/lib/academy/site-url'

// The public surface is the landing page and the sign-in entry points. The
// portals, activation links and API routes are private: they hold family data
// or single-use tokens and must not be indexed.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard', '/dashboard/', '/api/', '/student-activate', '/student-reset', '/teacher-invite', '/auth/'],
      },
    ],
    sitemap: `${(configuredSiteOrigin() ?? LOCAL_SITE_ORIGIN)}/sitemap.xml`,
    host: (configuredSiteOrigin() ?? LOCAL_SITE_ORIGIN),
  }
}
