// Where the app lives when it has to build an absolute link: email-confirmation
// callbacks, teacher invitation links and student recovery links.
//
// An explicit NEXT_PUBLIC_SITE_URL wins, so a preview deployment points at its
// own domain instead of whatever host happens to serve the request. Without it
// the browser origin is used, then the request origin on the server, and
// localhost only as a last resort for local development.

export const LOCAL_SITE_ORIGIN = 'http://localhost:3000'

export function normalizeSiteOrigin(value: string | null | undefined): string | null {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin
  } catch {
    return null
  }
}

export function resolveSiteOrigin(candidates: Array<string | null | undefined>): string {
  for (const candidate of candidates) {
    const origin = normalizeSiteOrigin(candidate)
    if (origin) return origin
  }
  return LOCAL_SITE_ORIGIN
}

export function configuredSiteOrigin(): string | null {
  return normalizeSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL) ?? normalizeSiteOrigin(process.env.SITE_URL)
}

// Browser: configuration first, then the address the visitor is actually on.
export function browserSiteOrigin(): string {
  return resolveSiteOrigin([configuredSiteOrigin(), typeof window === 'undefined' ? null : window.location.origin])
}

// Server route: configuration first, then the caller's origin, then the request URL.
export function requestSiteOrigin(request: Request): string {
  const requestUrl = (() => {
    try {
      return new URL(request.url).origin
    } catch {
      return null
    }
  })()
  return resolveSiteOrigin([configuredSiteOrigin(), request.headers.get('origin'), requestUrl])
}
