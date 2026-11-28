import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { studentLogin } from '@/lib/academy/student-login'
import type { StudentAccountStatus } from '@/lib/academy/student-auth'

const limiter = createRateLimiter(8, 10 * 60 * 1000)

export async function POST(request: Request) {
  let body: { username?: unknown; password?: unknown } = {}
  try { body = await request.json() } catch { /* handled as invalid input */ }
  const clientKey = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const supabase = await createClient()

  const result = await studentLogin({ username: body.username, password: body.password, clientKey }, {
    limiter,
    async resolveUsername(usernameNormalized) {
      try {
        const { data, error } = await createServiceClient().rpc('academy_resolve_student_login', { p_username: usernameNormalized })
        const row = Array.isArray(data) ? data[0] : data
        if (error || !row) return null
        return { authUserId: row.auth_user_id as string, status: row.status as StudentAccountStatus }
      } catch { return null }
    },
    async signInWithPassword(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return !error
    },
  })

  if (result.ok) return NextResponse.json({ ok: true })
  const headers: Record<string, string> = result.retryAfterSeconds ? { 'Retry-After': String(result.retryAfterSeconds) } : {}
  return NextResponse.json({ error: result.error }, { status: result.status, headers })
}
