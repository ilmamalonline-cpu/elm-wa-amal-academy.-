import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { hashInvitationToken } from '@/lib/academy/domain'
import type { StudentAccountStatus } from '@/lib/academy/student-auth'
import { authorizeChild } from '@/lib/academy/child-access'
import { decideStudentRecovery, recoveryExpiresAt, recoveryLink } from '@/lib/academy/student-recovery'
import { requestSiteOrigin } from '@/lib/academy/site-url'
import { isForeignBrowserRequest, readJsonObject } from '@/lib/academy/api-request'

const limiter = createRateLimiter(6, 10 * 60 * 1000)

export async function POST(request: Request) {
  if (isForeignBrowserRequest(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const body = await readJsonObject(request)
  const childId = typeof body.childId === 'string' ? body.childId.trim() : ''
  if (!childId) return NextResponse.json({ error: 'forbidden' }, { status: 400 })

  const access = await authorizeChild(childId)
  if (!access.ok) return NextResponse.json({ error: access.code }, { status: access.status })

  const verdict = limiter.check(`recovery:${access.user.id}:${childId}`)
  if (!verdict.allowed) {
    return NextResponse.json({ error: 'failed' }, { status: 429, headers: { 'Retry-After': String(verdict.retryAfterSeconds) } })
  }

  let service
  try {
    service = createServiceClient()
  } catch {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 })
  }

  const { data: existingData, error: existingError } = await service.rpc('academy_student_login_for_child', { p_child_id: childId })
  if (existingError) return NextResponse.json({ error: 'failed' }, { status: 500 })
  const existing = (Array.isArray(existingData) ? existingData[0] : existingData) as { status: StudentAccountStatus } | undefined

  const decision = decideStudentRecovery({
    actor: access.actor,
    birthYear: access.child.birth_year,
    hasLinkedGuardian: Boolean(access.child.guardian_id),
    existingStatus: existing?.status ?? null,
  })
  if (!decision.allowed) return NextResponse.json({ error: decision.reason }, { status: 409 })

  const token = randomBytes(32).toString('base64url')
  const tokenHash = await hashInvitationToken(token)
  const { error } = await service.rpc('academy_create_student_reset', {
    p_child_id: childId,
    p_token_hash: tokenHash,
    p_expires_at: recoveryExpiresAt().toISOString(),
    p_created_by: access.user.id,
  })
  if (error) return NextResponse.json({ error: 'failed' }, { status: 500 })

  return NextResponse.json({ ok: true, link: recoveryLink(requestSiteOrigin(request), token) })
}
