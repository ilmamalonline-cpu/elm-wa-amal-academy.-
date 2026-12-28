// lib/supabase/server.ts
// Use this inside Server Components, Server Actions, and Route Handlers.
// It reads/writes the session via the Next.js `cookies()` store, so the
// user stays signed in across server-rendered navigations.
//
// This client still respects Row Level Security as the calling user
// (auth.uid() inside RLS policies and RPC functions resolves correctly).
// All academy writes use the signed-in user's RLS permissions. The platform
// does not need a browser- or server-exposed service-role client.

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database'
import { sessionCookieOptions, withSessionMaxAge } from '@/lib/supabase/cookie-options'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, withSessionMaxAge(options))
            )
          } catch {
            // setAll was called from a Server Component during render,
            // where cookies can't be mutated. Safe to ignore here because
            // proxy.ts refreshes the session on every request anyway.
          }
        },
      },
    }
  )
}
