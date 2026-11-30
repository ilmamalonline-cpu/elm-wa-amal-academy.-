// Pure helpers for creating a student login invitation. No network, no
// database, no secrets. The route handler supplies the Auth user id and the
// hashed token; everything that decides "may this be invited at all" lives
// here so it can be tested without a database.

import { USERNAME_PATTERN, canProvisionStudentAccount, type StudentAccountStatus } from './student-auth.ts'
import type { Locale } from './domain.ts'

export const INVITATION_TTL_DAYS = 7

export type InviteActor = 'guardian' | 'admin'

export type InviteDecision =
  | { allowed: true; mode: 'create' | 'reinvite' }
  | { allowed: false; reason: 'guardian_required' | 'already_active' | 'suspended' | 'revoked' }

// Under 13: only a guardian (or an admin) may create the login, and a linked
// guardian must exist. 13 and over: the login is optional and a guardian link
// is not required, but the student still cannot create it for themselves.
export function decideStudentInvite(input: {
  actor: InviteActor
  birthYear: number
  hasLinkedGuardian: boolean
  existingStatus: StudentAccountStatus | null
  currentYear?: number
}): InviteDecision {
  if (!canProvisionStudentAccount(
    { birthYear: input.birthYear, hasLinkedGuardian: input.hasLinkedGuardian, actor: input.actor },
    input.currentYear,
  )) return { allowed: false, reason: 'guardian_required' }

  if (input.existingStatus === 'active') return { allowed: false, reason: 'already_active' }
  if (input.existingStatus === 'suspended') return { allowed: false, reason: 'suspended' }
  if (input.existingStatus === 'revoked') return { allowed: false, reason: 'revoked' }
  return { allowed: true, mode: input.existingStatus === 'pending' ? 'reinvite' : 'create' }
}

// The guardian types or accepts a username. Arabic names produce an empty
// latin slug, so a plain "student" prefix keeps the suggestion usable.
export function suggestStudentUsername(displayName: string, suffix: string): string {
  const base = displayName
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .slice(0, 19)
  const candidate = `${base || 'student'}.${suffix}`
  return USERNAME_PATTERN.test(candidate) ? candidate : `student.${suffix}`
}

export function invitationExpiresAt(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000)
}

// The token rides in the fragment, so it never reaches a server or a log.
export function invitationLink(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}/student-activate#token=${encodeURIComponent(token)}`
}

export function inviteErrorMessage(
  reason: 'guardian_required' | 'already_active' | 'suspended' | 'revoked' | 'invalid_username' | 'forbidden' | 'failed' | 'not_configured',
  locale: Locale,
): string {
  const ar = locale === 'ar'
  switch (reason) {
    case 'guardian_required':
      return ar ? 'هذا الطفل تحت ١٣، ولا يمكن إنشاء حساب طالب إلا بوجود وليّ أمر مرتبط.' : 'This child is under 13, so a student login needs a linked guardian.'
    case 'already_active':
      return ar ? 'حساب الطالب مفعّل بالفعل. لإعادة تعيين كلمة المرور تواصل مع إدارة الأكاديمية.' : 'The student login is already active. Ask the academy administration to reset the password.'
    case 'suspended':
      return ar ? 'حساب الطالب موقوف. تواصل مع إدارة الأكاديمية.' : 'The student login is suspended. Contact the academy administration.'
    case 'revoked':
      return ar ? 'تم إلغاء حساب الطالب. تواصل مع إدارة الأكاديمية لإنشاء حساب جديد.' : 'The student login was revoked. Contact the academy administration for a new one.'
    case 'invalid_username':
      return ar ? 'اسم المستخدم غير صالح: أحرف إنجليزية وأرقام ونقطة أو شرطة، من ٤ إلى ٢٤ حرفًا، ويبدأ بحرف أو رقم.' : 'That username is not valid: letters, numbers, dot or dash, 4 to 24 characters, starting with a letter or number.'
    case 'forbidden':
      return ar ? 'لا تملك صلاحية إنشاء حساب لهذا الطفل.' : 'You cannot create a login for this child.'
    case 'not_configured':
      return ar ? 'إنشاء حساب الطالب غير مهيّأ على الخادم بعد.' : 'Student logins are not configured on the server yet.'
    default:
      return ar ? 'تعذّر إنشاء دعوة حساب الطالب. حاول مرة أخرى.' : 'Could not create the student invitation. Try again.'
  }
}
