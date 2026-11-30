'use client'

import { useEffect, useState } from 'react'
import { normalizeUsername, requiresGuardian, type StudentAccountStatus } from '@/lib/academy/student-auth'
import { inviteErrorMessage, INVITATION_TTL_DAYS } from '@/lib/academy/student-invite'
import type { Locale } from '@/lib/academy/domain'

type Status = 'loading' | 'none' | StudentAccountStatus
type InitialState = { status: Exclude<Status, 'loading'>; username: string | null; suggestedUsername: string }

export function StudentLoginCard({ locale, childId, childName, birthYear, initialState }: {
  locale: Locale
  childId: string
  childName: string
  birthYear: number
  initialState?: InitialState
}) {
  const ar = locale === 'ar'
  const [status, setStatus] = useState<Status>(initialState ? initialState.status : 'loading')
  const [username, setUsername] = useState(initialState?.username ?? '')
  const [suggestion, setSuggestion] = useState(initialState?.suggestedUsername ?? '')
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (initialState) return
    let active = true
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/student-invite?childId=${encodeURIComponent(childId)}`)
        if (!response.ok) { if (active) setStatus('none'); return }
        const data = await response.json()
        if (!active) return
        setStatus((data.status ?? 'none') as Status)
        setUsername(String(data.username ?? data.suggestedUsername ?? ''))
        setSuggestion(String(data.suggestedUsername ?? ''))
      } catch {
        if (active) setStatus('none')
      }
    }, 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [childId, initialState])

  async function createInvitation() {
    if (busy) return
    setBusy(true); setError(''); setNotice(''); setCopied(false)
    try {
      const response = await fetch('/api/student-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, username: normalizeUsername(username) }),
      })
      const data: { error?: string; link?: string; username?: string } = await response.json().catch(() => ({}))
      if (!response.ok) {
        const code = data.error === 'invalid_username' || data.error === 'guardian_required' || data.error === 'already_active'
          || data.error === 'suspended' || data.error === 'revoked' || data.error === 'forbidden' || data.error === 'not_configured'
          ? data.error : 'failed'
        setError(inviteErrorMessage(code, locale))
        setBusy(false)
        return
      }
      setLink(String(data.link ?? ''))
      setUsername(String(data.username ?? username))
      setStatus('pending')
      setNotice(ar ? 'أُنشئ رابط الدعوة. أرسله للطالب مع اسم المستخدم.' : 'The invitation link is ready. Send it to the student with the username.')
    } catch {
      setError(inviteErrorMessage('failed', locale))
    }
    setBusy(false)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setError(ar ? 'انسخ الرابط يدويًا من الحقل.' : 'Copy the link from the field by hand.')
    }
  }

  const underThirteen = requiresGuardian(birthYear)
  const canInvite = status === 'none' || status === 'pending'

  return <div className="card p-6">
    <h2 className="font-display text-xl font-bold text-sidr-900">{ar ? 'حساب الطالب' : 'Student login'}</h2>
    <p className="mt-2 text-sm leading-6 text-ink-soft">
      {underThirteen
        ? (ar ? `${childName} تحت ١٣، لذا يبقى التفعيل واستعادة كلمة المرور بيدك أنت.` : `${childName} is under 13, so activation and password recovery stay with you.`)
        : (ar ? `${childName} في الثالثة عشرة أو أكبر، لذا الحساب اختياري ويمكنه استخدامه بنفسه.` : `${childName} is 13 or older, so the login is optional and they can use it themselves.`)}
    </p>

    {status === 'loading' && <p className="mt-4 text-sm text-ink-soft">{ar ? 'جارٍ التحقق…' : 'Checking…'}</p>}

    {canInvite && <>
      <div className="mt-4">
        <label htmlFor={`student-username-${childId}`} className="mb-1.5 block text-sm font-semibold text-sidr-900">{ar ? 'اسم المستخدم' : 'Username'}</label>
        <input
          id={`student-username-${childId}`}
          className="input-field"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          value={username}
          placeholder={suggestion}
          onChange={(event) => setUsername(event.target.value)}
        />
        <p className="mt-1.5 text-xs text-ink-soft">{ar ? 'أحرف إنجليزية وأرقام ونقطة أو شرطة، من ٤ إلى ٢٤ حرفًا. لا يتغيّر بعد الإنشاء.' : 'Letters, numbers, dot or dash, 4 to 24 characters. It cannot change after creation.'}</p>
      </div>
      <button type="button" className="btn-primary mt-4" disabled={busy} onClick={() => void createInvitation()}>
        {busy
          ? (ar ? 'جارٍ الإنشاء…' : 'Creating…')
          : status === 'pending'
            ? (ar ? 'إنشاء رابط دعوة جديد' : 'Create a new invitation link')
            : (ar ? 'إنشاء حساب الطالب' : 'Create the student login')}
      </button>
    </>}

    {link && <div className="mt-4 rounded-xl border border-gold-300 bg-gold-100/60 p-4">
      <p className="text-sm font-semibold text-gold-700">{ar ? 'رابط الدعوة' : 'Invitation link'}</p>
      <input className="input-field mt-2 text-xs" dir="ltr" readOnly value={link} onFocus={(event) => event.target.select()} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-secondary px-3 py-2 text-sm" onClick={() => void copyLink()}>
          {copied ? (ar ? 'نُسخ' : 'Copied') : (ar ? 'نسخ الرابط' : 'Copy link')}
        </button>
        <span className="text-xs leading-5 text-ink-soft">{ar ? `يعمل مرة واحدة وينتهي بعد ${INVITATION_TTL_DAYS} أيام.` : `Works once and expires in ${INVITATION_TTL_DAYS} days.`}</span>
      </div>
    </div>}

    {status === 'active' && <div className="mt-4 rounded-xl bg-parchment p-4 text-sm leading-6 text-ink-soft">
      <p className="font-semibold text-sidr-900">{ar ? 'الحساب مفعّل' : 'Login active'}</p>
      <p className="mt-1"><bdi dir="ltr">{username}</bdi></p>
      <p className="mt-2">{ar ? 'استعادة كلمة المرور غير متاحة بعد؛ تواصل مع إدارة الأكاديمية عند الحاجة.' : 'Password recovery is not built yet; contact the academy administration when it is needed.'}</p>
    </div>}

    {(status === 'suspended' || status === 'revoked') && <p role="alert" className="mt-4 rounded-xl bg-danger/10 p-4 text-sm leading-6 text-danger">
      {inviteErrorMessage(status, locale)}
    </p>}

    {error && <p role="alert" className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm leading-6 text-danger">{error}</p>}
    {notice && <p role="status" className="mt-4 rounded-lg bg-sidr-50 px-3 py-2 text-sm leading-6 text-sidr-700">{notice}</p>}
  </div>
}
