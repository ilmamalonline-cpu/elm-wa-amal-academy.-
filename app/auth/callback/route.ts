import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

// Post-confirmation destination. It travels in a cookie rather than a query
// string because Supabase only honours a redirect that matches the allow list
// exactly: `…/auth/callback?next=…` does not match `…/auth/callback`, so the
// link would fall back to the site root and the PKCE code would never be
// exchanged.
const POST_CONFIRM_COOKIE = 'academy_post_confirm'

function safeDestination(next: string | null, origin: string) {
  const fallback = new URL('/dashboard', origin)
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  const destination = new URL(next, origin)
  return destination.origin === origin ? destination : fallback
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const cookieStore = await cookies()
  const requested = requestUrl.searchParams.get('next') ?? cookieStore.get(POST_CONFIRM_COOKIE)?.value ?? null
  const destination = safeDestination(requested, requestUrl.origin)
  const code = requestUrl.searchParams.get('code')
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const response = NextResponse.redirect(destination)
      response.cookies.set(POST_CONFIRM_COOKIE, '', { path: '/', maxAge: 0 })
      return response
    }
  }
  const failure = NextResponse.redirect(new URL('/login?error=confirmation', requestUrl.origin))
  failure.cookies.set(POST_CONFIRM_COOKIE, '', { path: '/', maxAge: 0 })
  return failure
}
