'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MIN_STUDENT_PASSWORD_LENGTH } from '@/lib/academy/student-auth'
import { activationPasswordMessage, checkActivationPassword, networkErrorMessage, studentActivationErrorMessage } from '@/lib/academy/student-form'
import type { Locale } from '@/lib/academy/domain'

// The invitation link carries the token in the URL fragment, matching the
// teacher invitation screen. The fragment never reaches the server or logs,
// and it is cleared from the address bar as soon as it is read.
function readInvitationToken(): string {
  if (typeof window === 'undefined') return ''
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const token = (params.get('token') ?? '').trim()
  if (token) window.history.replaceState(null, '', window.location.pathname)
  return token.slice(0, 200)
}

export function StudentActivateForm({ locale }: { locale: Locale }) {
  const ar = locale === 'ar'
  const router = useRouter()
  const [invitationToken, setInvitationToken] = useState('')
  const [fromLink, setFromLink] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = readInvitationToken()
    if (!token) return
    const timer = window.setTimeout(() => {
      setInvitationToken(token)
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
      const response = await fetch('/api/student-activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: invitationToken.trim(), password }),
      })
      const data: { error?: unknown; retryAfterSeconds?: unknown } = await response.json().catch(() => ({}))
      if (!response.ok) {
        const retryAfterSeconds = Number(data.retryAfterSeconds ?? response.headers.get('Retry-After') ?? 0) || undefined
        setError(studentActivationErrorMessage({
          status: response.status,
          code: typeof data.error === 'string' ? data.error : undefined,
          retryAfterSeconds,
        }, locale))
        setBusy(false)
        return
      }
      router.replace('/student-login?activated=1')
      router.refresh()
    } catch {
      setError(networkErrorMessage(locale))
      setBusy(false)
    }
  }

  return <form onSubmit={handleSubmit} className="space-y-5" noValidate>
    {fromLink
      ? <p className="rounded-lg bg-sidr-50 px-3 py-2 text-sm leading-6 text-sidr-900">{ar ? 'الرابط يحتوي دعوتك. اختر كلمة مرور لإكمال التفعيل.' : 'Your invitation is in this link. Choose a password to finish activation.'}</p>
      : <div>
          <label htmlFor="student-invitation" className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'رمز الدعوة' : 'Invitation code'}</label>
          <input
            id="student-invitation"
            className="input-field"
            type="text"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            required
            value={invitationToken}
            onChange={(event) => setInvitationToken(event.target.value)}
          />
          <p className="mt-1.5 text-xs text-ink-soft">{ar ? 'الصق الرمز الذي وصلك من وليّ أمرك أو من الأكاديمية.' : 'Paste the code your guardian or the academy sent you.'}</p>
        </div>}
    <div>
      <label htmlFor="student-new-password" className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'كلمة المرور الجديدة' : 'New password'}</label>
      <input
        id="student-new-password"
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
      <label htmlFor="student-confirm-password" className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'تأكيد كلمة المرور' : 'Confirm password'}</label>
      <input
        id="student-confirm-password"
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
      {busy ? (ar ? 'جارٍ التفعيل…' : 'Activating…') : (ar ? 'تفعيل الحساب' : 'Activate account')}
    </button>
  </form>
}
