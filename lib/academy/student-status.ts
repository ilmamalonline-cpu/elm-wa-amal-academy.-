// Pure rules for suspending and reactivating a student login.
//
// Suspension has two parts and they are not equally instant: the private
// status stops new sign-ins immediately, and banning the Auth user stops
// refresh-token use. An access token that was already issued stays valid until
// it expires, so the window is the project's JWT lifetime.

import { canProvisionStudentAccount, type StudentAccountStatus } from './student-auth.ts'
import type { Locale } from './domain.ts'
import type { InviteActor } from './student-invite.ts'

export type StatusAction = 'suspend' | 'reactivate'

export type StatusDecision =
  | { allowed: true; nextStatus: StudentAccountStatus; banDuration: string }
  | { allowed: false; reason: 'guardian_required' | 'no_login' | 'already_suspended' | 'not_suspended' | 'revoked' }

export const SUSPEND_BAN_DURATION = '876000h' // 100 years; Supabase Auth's documented ban value
export const LIFT_BAN_DURATION = 'none'

export function decideStatusChange(input: {
  actor: InviteActor
  birthYear: number
  hasLinkedGuardian: boolean
  currentStatus: StudentAccountStatus | null
  action: StatusAction
  currentYear?: number
}): StatusDecision {
  if (!canProvisionStudentAccount(
    { birthYear: input.birthYear, hasLinkedGuardian: input.hasLinkedGuardian, actor: input.actor },
    input.currentYear,
  )) return { allowed: false, reason: 'guardian_required' }

  if (input.currentStatus === null) return { allowed: false, reason: 'no_login' }
  if (input.currentStatus === 'revoked') return { allowed: false, reason: 'revoked' }

  if (input.action === 'suspend') {
    if (input.currentStatus === 'suspended') return { allowed: false, reason: 'already_suspended' }
    return { allowed: true, nextStatus: 'suspended', banDuration: SUSPEND_BAN_DURATION }
  }

  if (input.currentStatus !== 'suspended') return { allowed: false, reason: 'not_suspended' }
  return { allowed: true, nextStatus: 'active', banDuration: LIFT_BAN_DURATION }
}

// When the decision is refused only because the status already matches the
// request, the Auth ban can still be out of step. Authorization refusals are
// never resynced.
export function banResyncDuration(
  reason: 'guardian_required' | 'no_login' | 'already_suspended' | 'not_suspended' | 'revoked',
  currentStatus: StudentAccountStatus,
  action: StatusAction,
): string | null {
  if (reason === 'already_suspended' && action === 'suspend') return SUSPEND_BAN_DURATION
  if (reason === 'not_suspended' && action === 'reactivate' && currentStatus === 'active') return LIFT_BAN_DURATION
  return null
}

export function statusErrorMessage(
  reason: 'guardian_required' | 'no_login' | 'already_suspended' | 'not_suspended' | 'revoked' | 'forbidden' | 'failed' | 'not_configured',
  locale: Locale,
): string {
  const ar = locale === 'ar'
  switch (reason) {
    case 'guardian_required':
      return ar ? 'هذا الطفل تحت ١٣، وتغيير حالة الحساب يحتاج وليّ أمر مرتبط.' : 'This child is under 13, so changing the account needs a linked guardian.'
    case 'no_login':
      return ar ? 'لا يوجد حساب طالب لهذا الطفل بعد.' : 'This child has no student login yet.'
    case 'already_suspended':
      return ar ? 'الحساب موقوف بالفعل.' : 'The login is already suspended.'
    case 'not_suspended':
      return ar ? 'الحساب غير موقوف.' : 'The login is not suspended.'
    case 'revoked':
      return ar ? 'الحساب ملغى ولا يمكن تغيير حالته. أنشئ حسابًا جديدًا.' : 'The login is revoked and cannot be changed. Create a new one.'
    case 'forbidden':
      return ar ? 'لا تملك صلاحية تغيير حالة هذا الحساب.' : 'You cannot change this account.'
    case 'not_configured':
      return ar ? 'تغيير حالة الحساب غير مهيّأ على الخادم بعد.' : 'Account status changes are not configured on the server yet.'
    default:
      return ar ? 'تعذّر تغيير حالة الحساب. حاول مرة أخرى.' : 'Could not change the account status. Try again.'
  }
}
