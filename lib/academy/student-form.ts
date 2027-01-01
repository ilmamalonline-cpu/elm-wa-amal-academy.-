// Shared, framework-free helpers for the student login and activation screens.
// The client forms and the route handlers both speak these messages, so the
// wording stays in one place and can be unit-tested without React.

import { MIN_STUDENT_PASSWORD_LENGTH, isPasswordTooLong } from './student-auth.ts'
import type { Locale } from './domain.ts'

export type ActivationPasswordCheck =
  | { ok: true }
  | { ok: false; reason: 'too_short' | 'too_long' | 'mismatch' }

export function checkActivationPassword(password: string, confirmation: string): ActivationPasswordCheck {
  if (password.length < MIN_STUDENT_PASSWORD_LENGTH) return { ok: false, reason: 'too_short' }
  if (isPasswordTooLong(password)) return { ok: false, reason: 'too_long' }
  if (password !== confirmation) return { ok: false, reason: 'mismatch' }
  return { ok: true }
}

export function activationPasswordMessage(reason: 'too_short' | 'too_long' | 'mismatch', locale: Locale): string {
  const ar = locale === 'ar'
  if (reason === 'mismatch') return ar ? 'كلمتا المرور غير متطابقتين.' : 'The two passwords do not match.'
  if (reason === 'too_long') return ar ? 'كلمة المرور طويلة جدًا (الحد ٧٢ حرفًا إنجليزيًا أو نحو ٣٦ حرفًا عربيًا).' : 'That password is too long (at most 72 Latin characters, about 36 Arabic letters).'
  return ar
    ? `كلمة المرور يجب ألا تقل عن ${MIN_STUDENT_PASSWORD_LENGTH} أحرف.`
    : `Use at least ${MIN_STUDENT_PASSWORD_LENGTH} characters.`
}

export function retryAfterMessage(seconds: number, locale: Locale): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60))
  return locale === 'ar'
    ? `محاولات كثيرة. أعد المحاولة بعد ${minutes} دقيقة.`
    : `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`
}

export type FormFailure = { status: number; code?: string; retryAfterSeconds?: number }

// Every failed username sign-in reads the same, matching the server's single
// generic error, so the screen never hints whether a username exists.
export function studentLoginErrorMessage(failure: FormFailure, locale: Locale): string {
  const ar = locale === 'ar'
  if (failure.status === 429) return retryAfterMessage(failure.retryAfterSeconds ?? 60, locale)
  if (failure.status === 401 || failure.status === 400) {
    return ar ? 'اسم المستخدم أو كلمة المرور غير صحيحة.' : 'Invalid username or password.'
  }
  return ar ? 'تعذّر تسجيل الدخول الآن. حاول مرة أخرى.' : 'Could not sign in right now. Try again.'
}

export function studentActivationErrorMessage(failure: FormFailure, locale: Locale): string {
  const ar = locale === 'ar'
  if (failure.status === 429) return retryAfterMessage(failure.retryAfterSeconds ?? 60, locale)
  if (failure.status === 400) {
    if ((failure.code ?? '').toLowerCase().includes('password')) {
      return ar
        ? `كلمة المرور يجب أن تكون بين ${MIN_STUDENT_PASSWORD_LENGTH} و٧٢ حرفًا.`
        : `Password must be ${MIN_STUDENT_PASSWORD_LENGTH} to 72 characters (fewer with Arabic letters).`
    }
    return ar ? 'رابط الدعوة غير صالح أو منتهي الصلاحية. اطلب دعوة جديدة.' : 'This invitation link is invalid or has expired. Ask for a new invitation.'
  }
  return ar ? 'تعذّر تفعيل الحساب. حاول مرة أخرى.' : 'Could not activate the account. Try again.'
}

export function networkErrorMessage(locale: Locale): string {
  return locale === 'ar' ? 'تعذّر الاتصال بالخادم. تحقّق من الشبكة وحاول مرة أخرى.' : 'Could not reach the server. Check your connection and try again.'
}
