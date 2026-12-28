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
