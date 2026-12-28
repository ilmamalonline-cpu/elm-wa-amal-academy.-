// lib/supabase/client.ts
// Use this inside Client Components ('use client'). It reads/writes the
// session via browser cookies automatically.

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database'
import { sessionCookieOptions } from '@/lib/supabase/cookie-options'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookieOptions: sessionCookieOptions }
  )
}
