// Pure rules for student password recovery. A guardian (or an academy admin)
// starts the reset for a linked child; the student opens the link and sets a
// new password. The token is stored only as a hash and works once.

import { canProvisionStudentAccount, type StudentAccountStatus } from './student-auth.ts'
import type { Locale } from './domain.ts'
import type { InviteActor } from './student-invite.ts'

export const RECOVERY_TTL_MINUTES = 60

export type RecoveryDecision =
  | { allowed: true }
  | { allowed: false; reason: 'guardian_required' | 'not_active' | 'no_login' }

// Only an active login can be reset. A pending account is activated instead, a
// suspended one is reactivated first, and a revoked one gets a new login.
export function decideStudentRecovery(input: {
  actor: InviteActor
  birthYear: number
  hasLinkedGuardian: boolean
  existingStatus: StudentAccountStatus | null
  currentYear?: number
}): RecoveryDecision {
  if (!canProvisionStudentAccount(
    { birthYear: input.birthYear, hasLinkedGuardian: input.hasLinkedGuardian, actor: input.actor },
    input.currentYear,
  )) return { allowed: false, reason: 'guardian_required' }

  if (input.existingStatus === null) return { allowed: false, reason: 'no_login' }
  if (input.existingStatus !== 'active') return { allowed: false, reason: 'not_active' }
  return { allowed: true }
}

export function recoveryExpiresAt(now: Date = new Date()): Date {
  return new Date(now.getTime() + RECOVERY_TTL_MINUTES * 60 * 1000)
}

// Same fragment shape as activation: the token never reaches a server log.
export function recoveryLink(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}/student-reset#token=${encodeURIComponent(token)}`
}

export function recoveryErrorMessage(
  reason: 'guardian_required' | 'not_active' | 'no_login' | 'forbidden' | 'failed' | 'not_configured' | 'invalid_token',
  locale: Locale,
): string {
  const ar = locale === 'ar'
  switch (reason) {
    case 'guardian_required':
      return ar ? 'هذا الطفل تحت ١٣، واستعادة كلمة المرور تحتاج وليّ أمر مرتبط.' : 'This child is under 13, so password recovery needs a linked guardian.'
    case 'no_login':
      return ar ? 'لا يوجد حساب طالب لهذا الطفل بعد. أنشئ الحساب أولًا.' : 'This child has no student login yet. Create the login first.'
    case 'not_active':
      return ar ? 'الاستعادة متاحة للحساب المفعّل فقط. أكمل التفعيل أو أعد تفعيل الحساب أولًا.' : 'Recovery works only for an active login. Finish activation or reactivate the account first.'
    case 'invalid_token':
      return ar ? 'رابط الاستعادة غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا من وليّ الأمر.' : 'This recovery link is invalid or has expired. Ask the guardian for a new one.'
    case 'forbidden':
      return ar ? 'لا تملك صلاحية استعادة كلمة المرور لهذا الطفل.' : 'You cannot reset the password for this child.'
    case 'not_configured':
      return ar ? 'استعادة كلمة المرور غير مهيّأة على الخادم بعد.' : 'Password recovery is not configured on the server yet.'
    default:
      return ar ? 'تعذّرت الاستعادة. حاول مرة أخرى.' : 'The reset could not be completed. Try again.'
  }
}
