// Request guards shared by the POST route handlers.

// A page on another site can submit a form to these routes. SameSite=Lax keeps
// the session cookie off such a request, but the sign-in routes need no cookie
// to set one, so the browser's own provenance headers are checked as well.
// Requests without them (server-to-server, curl) carry no ambient credentials
// and are left to the route's own checks.
export function isForeignBrowserRequest(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site) return site !== 'same-origin' && site !== 'none'

  const origin = request.headers.get('origin')
  if (!origin) return false
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host !== (host ?? new URL(request.url).host)
  } catch {
    return true
  }
}

// `null`, arrays and scalars are valid JSON but not a request body. Each route
// treats an empty object as its ordinary "invalid input" case.
export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  try {
    const value: unknown = await request.json()
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}
