import { GENERIC_LOGIN_ERROR, MIN_STUDENT_PASSWORD_LENGTH, isPasswordTooLong, internalAuthEmail, isLoginAllowedStatus, normalizeUsername, validateUsername, type StudentAccountStatus } from './student-auth.ts'
import type { RateLimiter } from './rate-limit.ts'

export type ResolvedStudent = { authUserId: string; status: StudentAccountStatus } | null

export type StudentLoginDeps = {
  resolveUsername(usernameNormalized: string): Promise<ResolvedStudent>
  signInWithPassword(email: string, password: string): Promise<boolean>
  limiter: RateLimiter
}

export type StudentLoginResult =
  | { ok: true }
  | { ok: false; status: 400 | 401 | 429; error: string; retryAfterSeconds?: number }

// Every failure (bad format, unknown user, wrong password, pending/suspended/
// revoked account) returns the same 401 and message. A dummy sign-in is made
// for unknown or inactive users so response time does not reveal them.
export async function studentLogin(
  input: { username: unknown; password: unknown; clientKey: string },
  deps: StudentLoginDeps,
): Promise<StudentLoginResult> {
  const { username, password } = input
  if (typeof username !== 'string' || typeof password !== 'string' || password.length < 1 || password.length > 256) {
    return { ok: false, status: 400, error: GENERIC_LOGIN_ERROR }
  }
  const normalized = normalizeUsername(username)

  for (const key of [`ip:${input.clientKey}`, `user:${normalized}`]) {
    const verdict = deps.limiter.check(key)
    if (!verdict.allowed) return { ok: false, status: 429, error: 'Too many attempts. Try again later.', retryAfterSeconds: verdict.retryAfterSeconds }
  }

  if (validateUsername(normalized)) return { ok: false, status: 401, error: GENERIC_LOGIN_ERROR }

  const resolved = await deps.resolveUsername(normalized)
  if (!resolved || !isLoginAllowedStatus(resolved.status)) {
    await deps.signInWithPassword(internalAuthEmail('00000000-0000-0000-0000-000000000000'), password)
    return { ok: false, status: 401, error: GENERIC_LOGIN_ERROR }
  }
  const ok = await deps.signInWithPassword(internalAuthEmail(resolved.authUserId), password)
  return ok ? { ok: true } : { ok: false, status: 401, error: GENERIC_LOGIN_ERROR }
}

export type ActivationDeps = {
  peekInvitation(tokenHash: string): Promise<{ authUserId: string } | null>
  setPassword(authUserId: string, password: string): Promise<boolean>
  completeActivation(tokenHash: string): Promise<boolean>
  hash(token: string): Promise<string>
  limiter: RateLimiter
}

export type ActivationResult = { ok: true } | { ok: false; status: 400 | 429 | 500; error: string; retryAfterSeconds?: number }

export { MIN_STUDENT_PASSWORD_LENGTH }

// Order matters: validate token, set the password in Supabase Auth, then mark
// the invitation used and the account active. If the last step fails the
// token stays usable, so a retry is safe (idempotent).
export async function activateStudentAccount(
  input: { token: unknown; password: unknown; clientKey: string },
  deps: ActivationDeps,
): Promise<ActivationResult> {
  const invalid = { ok: false, status: 400, error: 'Invalid or expired invitation.' } as const
  const verdict = deps.limiter.check(`ip:${input.clientKey}`)
  if (!verdict.allowed) return { ok: false, status: 429, error: 'Too many attempts. Try again later.', retryAfterSeconds: verdict.retryAfterSeconds }
  const { token, password } = input
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return invalid
  if (typeof password !== 'string' || password.length < MIN_STUDENT_PASSWORD_LENGTH || isPasswordTooLong(password)) {
    return { ok: false, status: 400, error: `Password must be at least ${MIN_STUDENT_PASSWORD_LENGTH} characters and at most 72 bytes.` }
  }
  const tokenHash = await deps.hash(token)
  const invite = await deps.peekInvitation(tokenHash)
  if (!invite) return invalid
  if (!(await deps.setPassword(invite.authUserId, password))) return { ok: false, status: 500, error: 'Could not activate the account. Try again.' }
  if (!(await deps.completeActivation(tokenHash))) return { ok: false, status: 500, error: 'Could not activate the account. Try again.' }
  return { ok: true }
}
