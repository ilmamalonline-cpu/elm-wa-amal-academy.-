import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { hashInvitationToken } from '@/lib/academy/domain'
import { internalAuthEmail, normalizeUsername, validateUsername, type StudentAccountStatus } from '@/lib/academy/student-auth'
import { decideStudentInvite, invitationExpiresAt, invitationLink, suggestStudentUsername } from '@/lib/academy/student-invite'
import { authorizeChild } from '@/lib/academy/child-access'
import { requestSiteOrigin } from '@/lib/academy/site-url'
import { isForeignBrowserRequest, readJsonObject } from '@/lib/academy/api-request'

const limiter = createRateLimiter(12, 10 * 60 * 1000)

export async function GET(request: Request) {
  const childId = new URL(request.url).searchParams.get('childId')?.trim() ?? ''
  if (!childId) return NextResponse.json({ error: 'forbidden' }, { status: 400 })

  const access = await authorizeChild(childId)
  if (!access.ok) return NextResponse.json({ error: access.code }, { status: access.status })

  const suggestedUsername = suggestStudentUsername(access.child.display_name, String(Math.floor(1000 + Math.random() * 9000)))

  try {
    const { data, error } = await createServiceClient().rpc('academy_student_login_for_child', { p_child_id: childId })
    const row = Array.isArray(data) ? data[0] : data
    if (error || !row) return NextResponse.json({ status: 'none', username: null, suggestedUsername })
    return NextResponse.json({ status: row.status as StudentAccountStatus, username: row.username as string, suggestedUsername })
  } catch {
    // The service-role key is not provisioned yet. Report the plain state; the
    // create call fails closed with the message the guardian sees.
    return NextResponse.json({ status: 'none', username: null, suggestedUsername, configured: false })
  }
}

export async function POST(request: Request) {
  if (isForeignBrowserRequest(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const body = await readJsonObject(request)
  const childId = typeof body.childId === 'string' ? body.childId.trim() : ''
  if (!childId) return NextResponse.json({ error: 'forbidden' }, { status: 400 })

  const access = await authorizeChild(childId)
  if (!access.ok) return NextResponse.json({ error: access.code }, { status: access.status })

  const verdict = limiter.check(`invite:${access.user.id}`)
  if (!verdict.allowed) {
    return NextResponse.json({ error: 'failed' }, { status: 429, headers: { 'Retry-After': String(verdict.retryAfterSeconds) } })
  }

  const requested = normalizeUsername(typeof body.username === 'string' ? body.username : '')
  if (requested && validateUsername(requested)) return NextResponse.json({ error: 'invalid_username' }, { status: 400 })
  const username = requested || suggestStudentUsername(access.child.display_name, String(Math.floor(1000 + Math.random() * 9000)))

  let service
  try {
    service = createServiceClient()
  } catch {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 })
  }

  const { data: existingData, error: existingError } = await service.rpc('academy_student_login_for_child', { p_child_id: childId })
  if (existingError) return NextResponse.json({ error: 'failed' }, { status: 500 })
  const existing = (Array.isArray(existingData) ? existingData[0] : existingData) as
    | { auth_user_id: string; username: string; status: StudentAccountStatus }
    | undefined

  const decision = decideStudentInvite({
    actor: access.actor,
    birthYear: access.child.birth_year,
    hasLinkedGuardian: Boolean(access.child.guardian_id),
    existingStatus: existing?.status ?? null,
  })
  if (!decision.allowed) return NextResponse.json({ error: decision.reason }, { status: 409 })

  const token = randomBytes(32).toString('base64url')
  const tokenHash = await hashInvitationToken(token)
  const expiresAt = invitationExpiresAt().toISOString()
  const origin = requestSiteOrigin(request)

  if (decision.mode === 'reinvite') {
    const { error } = await service.rpc('academy_create_student_invitation', {
      p_child_id: childId,
      p_token_hash: tokenHash,
      p_expires_at: expiresAt,
      p_created_by: access.user.id,
    })
    if (error) return NextResponse.json({ error: 'failed' }, { status: 500 })
    return NextResponse.json({ ok: true, mode: 'reinvite', username: existing?.username ?? username, link: invitationLink(origin, token) })
  }

  // Create the Auth user first, then the private rows in one statement. If the
  // second step fails the Auth user is deleted, so no orphan login is left
  // behind. No password is set here; activation sets it.
  // The registration gate refuses non-owner addresses, so the exact address
  // this route is about to create is reserved first; the trigger consumes the
  // reservation. Without it the create fails with ACADEMY_REGISTRATION_OWNER_ONLY.
  const reservedAddress = internalAuthEmail(crypto.randomUUID())
  const { error: reserveError } = await service.rpc('academy_reserve_student_address', { p_email: reservedAddress })
  if (reserveError) return NextResponse.json({ error: 'failed' }, { status: 500 })

  const { data: created, error: createError } = await service.auth.admin.createUser({
    email: reservedAddress,
    email_confirm: true,
    app_metadata: { academy_role: 'student' },
  })
  if (createError || !created.user) return NextResponse.json({ error: 'failed' }, { status: 500 })

  // The login route rebuilds the internal address from the auth user id, so the
  // address stored on the user has to be exactly that one. The id only exists
  // after creation, which is why the placeholder above is replaced here. If the
  // replacement fails, the user is deleted so no account with an address the
  // login route cannot reconstruct is left behind.
  const { error: addressError } = await service.auth.admin.updateUserById(created.user.id, {
    email: internalAuthEmail(created.user.id),
    email_confirm: true,
  })
  if (addressError) {
    await service.auth.admin.deleteUser(created.user.id).catch(() => undefined)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }

  const { error: registryError } = await service.rpc('academy_create_student_login', {
    p_child_id: childId,
    p_auth_user_id: created.user.id,
    p_username: username,
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
    p_created_by: access.user.id,
  })
  if (registryError) {
    await service.auth.admin.deleteUser(created.user.id).catch(() => undefined)
    const duplicate = /duplicate|unique/i.test(registryError.message ?? '')
    return NextResponse.json({ error: duplicate ? 'invalid_username' : 'failed' }, { status: duplicate ? 409 : 500 })
  }

  return NextResponse.json({ ok: true, mode: 'create', username, link: invitationLink(origin, token) })
}
