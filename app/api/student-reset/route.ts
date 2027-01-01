import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { hashInvitationToken } from '@/lib/academy/domain'
import { MIN_STUDENT_PASSWORD_LENGTH, isPasswordTooLong } from '@/lib/academy/student-auth'
import { isForeignBrowserRequest, readJsonObject } from '@/lib/academy/api-request'

const limiter = createRateLimiter(10, 10 * 60 * 1000)

// Completes a password reset started by a guardian or admin. The token is
// hashed and single-use; the password is set only through Supabase Auth.
export async function POST(request: Request) {
  if (isForeignBrowserRequest(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const body = await readJsonObject(request)
  const clientKey = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'

  const verdict = limiter.check(`ip:${clientKey}`)
  if (!verdict.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.', retryAfterSeconds: verdict.retryAfterSeconds }, { status: 429, headers: { 'Retry-After': String(verdict.retryAfterSeconds) } })
  }

  const { token, password } = body
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) {
    return NextResponse.json({ error: 'Invalid or expired link.' }, { status: 400 })
  }
  if (typeof password !== 'string' || password.length < MIN_STUDENT_PASSWORD_LENGTH || isPasswordTooLong(password)) {
    return NextResponse.json({ error: `Password must be at least ${MIN_STUDENT_PASSWORD_LENGTH} characters and at most 72 bytes.` }, { status: 400 })
  }

  let service
  try {
    service = createServiceClient()
  } catch {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 })
  }

  const tokenHash = await hashInvitationToken(token)
  const { data: peekData, error: peekError } = await service.rpc('academy_peek_student_reset', { p_token_hash: tokenHash })
  const row = Array.isArray(peekData) ? peekData[0] : peekData
  if (peekError) return NextResponse.json({ error: 'failed' }, { status: 500 })
  if (!row) return NextResponse.json({ error: 'Invalid or expired link.' }, { status: 400 })

  const { error: passwordError } = await service.auth.admin.updateUserById(row.auth_user_id as string, { password, email_confirm: true })
  if (passwordError) return NextResponse.json({ error: 'failed' }, { status: 500 })

  const { data: completed, error: completeError } = await service.rpc('academy_complete_student_reset', { p_token_hash: tokenHash })
  if (completeError || completed !== true) return NextResponse.json({ error: 'failed' }, { status: 500 })

  return NextResponse.json({ ok: true })
}
