// Server-only Supabase client using the service-role key. It bypasses RLS.
// Use ONLY inside route handlers for the student login/activation endpoints.
// Never import this from a client component and never prefix the env var with
// NEXT_PUBLIC_.
import { createClient } from '@supabase/supabase-js'

export function createServiceClient() {
  if (typeof window !== 'undefined') throw new Error('Service client is server-only.')
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Student login is not configured.')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
