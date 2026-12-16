'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { normalizeUsername } from '@/lib/academy/student-auth'
import { networkErrorMessage, studentLoginErrorMessage } from '@/lib/academy/student-form'
import type { Locale } from '@/lib/academy/domain'
import { Alert } from '@/components/ui/Alert'

export function StudentLoginForm({ locale }: { locale: Locale }) {
  const ar = locale === 'ar'
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: normalizeUsername(username), password }),
      })
      const data: { error?: unknown; retryAfterSeconds?: unknown } = await response.json().catch(() => ({}))
      if (!response.ok) {
        const retryAfterSeconds = Number(data.retryAfterSeconds ?? response.headers.get('Retry-After') ?? 0) || undefined
        setError(studentLoginErrorMessage({
          status: response.status,
          code: typeof data.error === 'string' ? data.error : undefined,
          retryAfterSeconds,
        }, locale))
        setBusy(false)
        return
      }
      router.replace('/dashboard')
      router.refresh()
    } catch {
      setError(networkErrorMessage(locale))
      setBusy(false)
    }
  }

  return <form onSubmit={handleSubmit} className="space-y-5" noValidate>
    <div>
      <label htmlFor="student-username" className="field-label">{ar ? 'اسم المستخدم' : 'Username'}</label>
      <input
        id="student-username"
        className="input-field"
        type="text"
        dir="ltr"
        autoComplete="username"
        aria-describedby="student-username-hint"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        value={username}
        onChange={(event) => setUsername(event.target.value)}
      />
      <p id="student-username-hint" className="field-hint">{ar ? 'أحرف إنجليزية وأرقام ونقطة أو شرطة، من ٤ إلى ٢٤ حرفًا.' : 'Letters, numbers, dot or dash, 4 to 24 characters.'}</p>
    </div>
    <div>
      <label htmlFor="student-password" className="field-label">{ar ? 'كلمة المرور' : 'Password'}</label>
      <input
        id="student-password"
        className="input-field"
        type="password"
        dir="ltr"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </div>
    {error && <Alert tone="danger">{error}</Alert>}
    <button className="btn-primary w-full" disabled={busy} aria-busy={busy} type="submit">
      {busy ? (ar ? 'جارٍ الدخول…' : 'Signing in…') : (ar ? 'دخول' : 'Sign in')}
    </button>
  </form>
}
