'use client'

import { useEffect, useState } from 'react'
import { MIN_STUDENT_PASSWORD_LENGTH } from '@/lib/academy/student-auth'
import { activationPasswordMessage, checkActivationPassword, networkErrorMessage } from '@/lib/academy/student-form'
import { recoveryErrorMessage } from '@/lib/academy/student-recovery'
import type { Locale } from '@/lib/academy/domain'

// Same fragment convention as activation: the token is read in the browser and
// removed from the address bar, so it never reaches a server log.
function readResetToken(): string {
  if (typeof window === 'undefined') return ''
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const token = (params.get('token') ?? '').trim()
  if (token) window.history.replaceState(null, '', window.location.pathname)
  return token.slice(0, 200)
}

export function StudentResetForm({ locale }: { locale: Locale }) {
  const ar = locale === 'ar'
  const [token, setToken] = useState('')
  const [fromLink, setFromLink] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const value = readResetToken()
    if (!value) return
    const timer = window.setTimeout(() => {
      setToken(value)
      setFromLink(true)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    const check = checkActivationPassword(password, confirmation)
    if (!check.ok) {
      setError(activationPasswordMessage(check.reason, locale))
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/student-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim(), password }),
      })
      if (!response.ok) {
        setError(response.status === 429
          ? (ar ? 'محاولات كثيرة. حاول بعد قليل.' : 'Too many attempts. Try again shortly.')
          : recoveryErrorMessage(response.status === 400 ? 'invalid_token' : 'failed', locale))
        setBusy(false)
        return
      }
      setDone(true)
      setBusy(false)
    } catch {
      setError(networkErrorMessage(locale))
      setBusy(false)
    }
  }

  if (done) return <div className="space-y-4">
    <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm leading-6 text-success">
      {ar ? 'تم تعيين كلمة المرور الجديدة. يمكنك الدخول الآن باسم المستخدم.' : 'Your new password is set. You can sign in with your username now.'}
    </p>
    <a className="btn-primary w-full text-center" href="/student-login">{ar ? 'الذهاب إلى صفحة الدخول' : 'Go to sign in'}</a>
  </div>

  return <form onSubmit={handleSubmit} className="space-y-5" noValidate>
    {fromLink && <p className="rounded-lg bg-sidr-50 px-3 py-2 text-sm leading-6 text-sidr-900">{ar ? 'الرابط يحتوي رمز الاستعادة. اختر كلمة المرور الجديدة.' : 'The link carries your recovery code. Choose the new password.'}</p>}
    {!fromLink && <div>
      <label htmlFor="reset-token" className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'رمز الاستعادة' : 'Recovery code'}</label>
      <input
        id="reset-token"
        className="input-field"
        type="text"
        dir="ltr"
        autoComplete="off"
        spellCheck={false}
        required
        value={token}
        onChange={(event) => setToken(event.target.value)}
      />
      <p className="mt-1.5 text-xs text-ink-soft">{ar ? 'الصق الرمز الذي وصلك من وليّ أمرك أو من الأكاديمية.' : 'Paste the code your guardian or the academy sent you.'}</p>
    </div>}
    <div>
      <label htmlFor="reset-password" className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'كلمة المرور الجديدة' : 'New password'}</label>
      <input
        id="reset-password"
        className="input-field"
        type="password"
        dir="ltr"
        autoComplete="new-password"
        required
        minLength={MIN_STUDENT_PASSWORD_LENGTH}
        maxLength={128}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <p className="mt-1.5 text-xs text-ink-soft">{ar ? `${MIN_STUDENT_PASSWORD_LENGTH} أحرف على الأقل.` : `At least ${MIN_STUDENT_PASSWORD_LENGTH} characters.`}</p>
    </div>
    <div>
      <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'تأكيد كلمة المرور' : 'Confirm password'}</label>
      <input
        id="reset-confirm"
        className="input-field"
        type="password"
        dir="ltr"
        autoComplete="new-password"
        required
        minLength={MIN_STUDENT_PASSWORD_LENGTH}
        maxLength={128}
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
    </div>
    {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm leading-6 text-danger">{error}</p>}
    <button className="btn-primary w-full" disabled={busy} type="submit">
      {busy ? (ar ? 'جارٍ الحفظ…' : 'Saving…') : (ar ? 'تعيين كلمة المرور' : 'Set the new password')}
    </button>
  </form>
}
