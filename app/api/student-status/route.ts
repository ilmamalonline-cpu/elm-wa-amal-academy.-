import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import type { StudentAccountStatus } from '@/lib/academy/student-auth'
import { authorizeChild } from '@/lib/academy/child-access'
import { banResyncDuration, decideStatusChange, type StatusAction } from '@/lib/academy/student-status'
import { isForeignBrowserRequest, readJsonObject } from '@/lib/academy/api-request'

const limiter = createRateLimiter(12, 10 * 60 * 1000)

export async function POST(request: Request) {
  if (isForeignBrowserRequest(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const body = await readJsonObject(request)
  const childId = typeof body.childId === 'string' ? body.childId.trim() : ''
  const action = body.action === 'suspend' || body.action === 'reactivate' ? (body.action as StatusAction) : null
  if (!childId || !action) return NextResponse.json({ error: 'forbidden' }, { status: 400 })

  const access = await authorizeChild(childId)
  if (!access.ok) return NextResponse.json({ error: access.code }, { status: access.status })

  const verdict = limiter.check(`status:${access.user.id}`)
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
  const existing = (Array.isArray(existingData) ? existingData[0] : existingData) as
    | { auth_user_id: string; status: StudentAccountStatus }
    | undefined
  if (!existing) return NextResponse.json({ error: 'no_login' }, { status: 409 })

  const decision = decideStatusChange({
    actor: access.actor,
    birthYear: access.child.birth_year,
    hasLinkedGuardian: Boolean(access.child.guardian_id),
    currentStatus: existing.status,
    action,
  })
  if (!decision.allowed) {
    // The private status is already where the caller wants it. If an earlier
    // ban or unban failed, this is the only way to apply it.
    const resync = banResyncDuration(decision.reason, existing.status, action)
    if (!resync) return NextResponse.json({ error: decision.reason }, { status: 409 })
    const { error: resyncError } = await service.auth.admin.updateUserById(existing.auth_user_id, { ban_duration: resync })
    if (resyncError) return NextResponse.json({ error: 'failed' }, { status: 502 })
    return NextResponse.json({ ok: true, status: existing.status, sessionsRevoked: true })
  }

  // The private status blocks new sign-ins at once. Banning the Auth user stops
  // refresh-token use; an access token already issued lives until it expires,
  // which is the project's JWT lifetime. The response says so when the ban
  // could not be applied.
  const { error: statusError } = await service.rpc('academy_set_student_status', {
    p_child_id: childId,
    p_status: decision.nextStatus,
    p_actor: access.user.id,
  })
  if (statusError) return NextResponse.json({ error: 'failed' }, { status: 500 })

  const { error: banError } = await service.auth.admin.updateUserById(existing.auth_user_id, { ban_duration: decision.banDuration })

  return NextResponse.json({ ok: true, status: decision.nextStatus, sessionsRevoked: !banError })
}
