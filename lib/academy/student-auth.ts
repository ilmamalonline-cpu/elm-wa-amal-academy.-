// Pure helpers for the planned student Username + Password login.
// They hold no secrets and make no network calls. Password checking is always
// done by Supabase Auth, never here.

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{3,23}$/
export const GUARDIAN_REQUIRED_UNDER_AGE = 13
export const STUDENT_INTERNAL_EMAIL_DOMAIN = 'students.elmwaamal.invalid'
export const MIN_STUDENT_PASSWORD_LENGTH = 10
// Supabase Auth hashes with bcrypt and refuses passwords over 72 bytes, which
// is about 36 Arabic letters. Accepting more only fails later, unexplained.
export const MAX_PASSWORD_BYTES = 72

export function isPasswordTooLong(password: string): boolean {
  return new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES
}

export type StudentAccountStatus = 'pending' | 'active' | 'suspended' | 'revoked'

export function normalizeUsername(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase()
}

export function validateUsername(value: string): string | null {
  const normalized = normalizeUsername(value)
  return USERNAME_PATTERN.test(normalized) ? null : 'username'
}

// The platform stores only a child's birth year. A child born in year Y turns
// 13 sometime in year Y + 13, so the age is unknown inside that year. We treat
// the child as "under 13" until the year after they could have turned 13,
// which errs toward requiring a guardian.
export function requiresGuardian(birthYear: number, currentYear = new Date().getFullYear()): boolean {
  return currentYear - birthYear <= GUARDIAN_REQUIRED_UNDER_AGE
}

export type ProvisioningInput = {
  birthYear: number
  hasLinkedGuardian: boolean
  actor: 'guardian' | 'admin' | 'student'
}

// Under 13: a linked guardian must exist, and only the guardian or an admin
// may provision. 13 and over: the guardian link is optional, and a student may
// not provision their own account.
export function canProvisionStudentAccount(input: ProvisioningInput, currentYear = new Date().getFullYear()): boolean {
  if (input.actor === 'student') return false
  if (requiresGuardian(input.birthYear, currentYear)) {
    return input.hasLinkedGuardian
  }
  return true
}

export function internalAuthEmail(authUserId: string): string {
  return `student-${authUserId}@${STUDENT_INTERNAL_EMAIL_DOMAIN}`
}

// Student auth users carry a reserved internal address. It is the only marker
// available before the student tables exist, so portal routing uses it to send
// a signed-in student to the student portal instead of the guardian one.
export function isStudentAuthEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith(`@${STUDENT_INTERNAL_EMAIL_DOMAIN}`)
}

// One message for every failed username sign-in so the response never reveals
// whether the username exists or the account state.
export const GENERIC_LOGIN_ERROR = 'Invalid username or password.'

export function isLoginAllowedStatus(status: StudentAccountStatus): boolean {
  return status === 'active'
}
