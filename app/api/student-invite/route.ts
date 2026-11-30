import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { hashInvitationToken } from '@/lib/academy/domain'
import { internalAuthEmail, normalizeUsername, validateUsername, type StudentAccountStatus } from '@/lib/academy/student-auth'
import { decideStudentInvite, invitationExpiresAt, invitationLink, suggestStudentUsername, type InviteActor } from '@/lib/academy/student-invite'

const limiter = createRateLimiter(12, 10 * 60 * 1000)

type ChildRow = { id: string; guardian_id: string; display_name: string; birth_year: number }

// Resolves the child and the caller's relationship to it using the signed-in
// user's own client, so RLS decides what a guardian can see. Only the private
// schema calls use the service role.
async function authorize(childId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, status: 401, code: 'forbidden' }

  const { data: child } = await supabase
    .from('academy_children')
    .select('id,guardian_id,display_name,birth_year')
    .eq('id', childId)
    .maybeSingle<ChildRow>()
  if (!child) return { ok: false as const, status: 403, code: 'forbidden' }

  const { data: admin } = await supabase.from('academy_admins').select('id').eq('id', user.id).maybeSingle()
  const isGuardian = child.guardian_id === user.id
  if (!isGuardian && !admin) return { ok: false as const, status: 403, code: 'forbidden' }

  const actor: InviteActor = isGuardian ? 'guardian' : 'admin'
  return { ok: true as const, user, child, actor }
}

export async function GET(request: Request) {
  const childId = new URL(request.url).searchParams.get('childId')?.trim() ?? ''
  if (!childId) return NextResponse.json({ error: 'forbidden' }, { status: 400 })

  const access = await authorize(childId)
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
  let body: { childId?: unknown; username?: unknown } = {}
  try { body = await request.json() } catch { /* handled as invalid input */ }
  const childId = typeof body.childId === 'string' ? body.childId.trim() : ''
  if (!childId) return NextResponse.json({ error: 'forbidden' }, { status: 400 })

  const access = await authorize(childId)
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
  const origin = new URL(request.url).origin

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
  const { data: created, error: createError } = await service.auth.admin.createUser({
    email: internalAuthEmail(crypto.randomUUID()),
    email_confirm: true,
    app_metadata: { academy_role: 'student' },
  })
  if (createError || !created.user) return NextResponse.json({ error: 'failed' }, { status: 500 })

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
