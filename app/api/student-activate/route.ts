import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { activateStudentAccount } from '@/lib/academy/student-login'
import { hashInvitationToken } from '@/lib/academy/domain'
import { isForeignBrowserRequest, readJsonObject } from '@/lib/academy/api-request'

const limiter = createRateLimiter(10, 10 * 60 * 1000)

export async function POST(request: Request) {
  if (isForeignBrowserRequest(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const body = await readJsonObject(request)
  const clientKey = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'

  const result = await activateStudentAccount({ token: body.token, password: body.password, clientKey }, {
    limiter,
    hash: hashInvitationToken,
    async peekInvitation(tokenHash) {
      try {
        const { data, error } = await createServiceClient().rpc('academy_peek_student_invitation', { p_token_hash: tokenHash })
        const row = Array.isArray(data) ? data[0] : data
        return error || !row ? null : { authUserId: row.auth_user_id as string }
      } catch { return null }
    },
    async setPassword(authUserId, password) {
      try {
        const { error } = await createServiceClient().auth.admin.updateUserById(authUserId, { password, email_confirm: true })
        return !error
      } catch { return false }
    },
    async completeActivation(tokenHash) {
      try {
        const { data, error } = await createServiceClient().rpc('academy_complete_student_activation', { p_token_hash: tokenHash })
        return !error && data === true
      } catch { return false }
    },
  })

  if (result.ok) return NextResponse.json({ ok: true })
  const headers: Record<string, string> = result.retryAfterSeconds ? { 'Retry-After': String(result.retryAfterSeconds) } : {}
  return NextResponse.json({ error: result.error }, { status: result.status, headers })
}
