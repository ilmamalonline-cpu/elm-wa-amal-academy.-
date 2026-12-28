// Attributes for the session cookies @supabase/ssr writes.
//
// The library owns those cookies, so this object is the whole surface we can
// set. HttpOnly is deliberately absent: the browser client reads the same
// cookie to attach the access token to its own requests, and an HttpOnly
// cookie is invisible to JavaScript, so setting it would sign every visitor
// out on the first client-side query. Making it HttpOnly means moving every
// authenticated read through the server, which this app has not done.
//
// What we do control: the lifetime (30 days instead of the 400-day default
// the library writes), SameSite=Lax so another site cannot ride the session
// on a cross-site POST, Secure on the deployed site, and path=/.
export const sessionCookieOptions = {
  path: '/',
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 24 * 30,
}

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

// supabase-js writes its own 400-day default for the cookies it stores the
// session and the PKCE verifier in, and `cookieOptions.maxAge` alone does not
// override it (measured on production: the verifier cookie still came back
// with 400 days). The cookie adapters call this before writing, so the
// lifetime is ours. A deletion arrives as maxAge 0 and is passed through
// untouched, otherwise signing out would leave the cookie behind.
export function withSessionMaxAge<T extends { maxAge?: number; expires?: Date }>(options: T) {
  if (typeof options.maxAge === 'number' && options.maxAge <= 0) return options
  return { ...options, maxAge: SESSION_MAX_AGE_SECONDS, expires: undefined }
}
