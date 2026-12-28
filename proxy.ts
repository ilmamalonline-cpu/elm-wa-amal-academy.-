import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/database'
import { sessionCookieOptions, withSessionMaxAge } from '@/lib/supabase/cookie-options'

const AUTH_PATHS = ['/login', '/register', '/student-login']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isAuthPath = AUTH_PATHS.includes(pathname)
  const isDashboardPath = pathname === '/dashboard' || pathname.startsWith('/dashboard/')

  // Public pages need no session. Skipping the auth round-trip keeps the
  // landing page off Supabase's critical path, and keeps the public site up
  // even when the Supabase environment is not configured.
  if (!isAuthPath && !isDashboardPath) return NextResponse.next({ request })

  let response = NextResponse.next({ request })
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, withSessionMaxAge(options)))
        },
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()
  const redirectWithCookies = (url: URL) => {
    const redirected = NextResponse.redirect(url)
    response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie))
    return redirected
  }

  if (!user && isDashboardPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    return redirectWithCookies(url)
  }

  if (user && isAuthPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    url.search = ''
    return redirectWithCookies(url)
  }

  // Dashboard pages resolve and enforce the role on the server. The guardian
  // page remains available to signed-in adults who also hold another role.
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
