'use client'

import { useEffect, useState } from 'react'
import { normalizeUsername, requiresGuardian, type StudentAccountStatus } from '@/lib/academy/student-auth'
import { inviteErrorMessage, INVITATION_TTL_DAYS } from '@/lib/academy/student-invite'
import { recoveryErrorMessage, RECOVERY_TTL_MINUTES } from '@/lib/academy/student-recovery'
import { statusErrorMessage, type StatusAction } from '@/lib/academy/student-status'
import type { Locale } from '@/lib/academy/domain'
import { Alert } from '@/components/ui/Alert'

type Status = 'loading' | 'none' | StudentAccountStatus
type InitialState = { status: Exclude<Status, 'loading'>; username: string | null; suggestedUsername: string }

const INVITE_ERRORS = new Set(['invalid_username', 'guardian_required', 'already_active', 'suspended', 'revoked', 'forbidden', 'not_configured'])
const RECOVERY_ERRORS = new Set(['guardian_required', 'not_active', 'no_login', 'forbidden', 'not_configured'])
const STATUS_ERRORS = new Set(['guardian_required', 'no_login', 'already_suspended', 'not_suspended', 'revoked', 'forbidden', 'not_configured'])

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
  const [linkKind, setLinkKind] = useState<'invite' | 'recovery'>('invite')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [retryAction, setRetryAction] = useState<StatusAction | null>(null)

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

  function reset() {
    setError(''); setNotice(''); setCopied(false); setLink(''); setRetryAction(null)
  }

  async function createInvitation() {
    if (busy) return
    setBusy(true); reset()
    try {
      const response = await fetch('/api/student-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, username: normalizeUsername(username) }),
      })
      const data: { error?: string; link?: string; username?: string } = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(inviteErrorMessage(INVITE_ERRORS.has(data.error ?? '') ? (data.error as 'failed') : 'failed', locale))
        setBusy(false)
        return
      }
      setLink(String(data.link ?? ''))
      setLinkKind('invite')
      setUsername(String(data.username ?? username))
      setStatus('pending')
      setNotice(ar ? 'أُنشئ رابط الدعوة. أرسله للطالب مع اسم المستخدم.' : 'The invitation link is ready. Send it to the student with the username.')
    } catch {
      setError(inviteErrorMessage('failed', locale))
    }
    setBusy(false)
  }

  async function createRecovery() {
    if (busy) return
    setBusy(true); reset()
    try {
      const response = await fetch('/api/student-recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId }),
      })
      const data: { error?: string; link?: string } = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(recoveryErrorMessage(RECOVERY_ERRORS.has(data.error ?? '') ? (data.error as 'failed') : 'failed', locale))
        setBusy(false)
        return
      }
      setLink(String(data.link ?? ''))
      setLinkKind('recovery')
      setNotice(ar ? 'أُنشئ رابط الاستعادة. أرسله للطالب؛ يعمل مرة واحدة ولمدة ساعة.' : 'The recovery link is ready. Send it to the student; it works once and expires in an hour.')
    } catch {
      setError(recoveryErrorMessage('failed', locale))
    }
    setBusy(false)
  }

  async function changeStatus(action: StatusAction) {
    if (busy) return
    // A failed retry must leave the retry button where it was.
    const retrying = retryAction === action
    setBusy(true); reset()
    try {
      const response = await fetch('/api/student-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, action }),
      })
      const data: { error?: string; status?: StudentAccountStatus; sessionsRevoked?: boolean } = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(statusErrorMessage(STATUS_ERRORS.has(data.error ?? '') ? (data.error as 'failed') : 'failed', locale))
        if (retrying) setRetryAction(action)
        setBusy(false)
        return
      }
      setStatus((data.status ?? status) as Status)
      if (data.sessionsRevoked) {
        setNotice(action === 'suspend'
          ? (ar ? 'تم إيقاف الحساب وإلغاء جلساته.' : 'The login is suspended and its sessions were revoked.')
          : (ar ? 'تمت إعادة تفعيل الحساب.' : 'The login is active again.'))
      } else {
        // The status changed but the Auth ban did not follow it.
        setRetryAction(action)
        setError(action === 'suspend'
          ? (ar ? 'أُوقف الدخول باسم المستخدم، لكن الجلسة المفتوحة لم تُلغَ. أعد المحاولة.' : 'Username sign-in is blocked, but open sessions were not revoked. Try again.')
          : (ar ? 'تغيّرت الحالة، لكن رفع الحظر لم يكتمل ولن يتمكن الطالب من الدخول. أعد المحاولة.' : 'The status changed, but the block was not lifted, so the student cannot sign in yet. Try again.'))
      }
    } catch {
      setError(statusErrorMessage('failed', locale))
      if (retrying) setRetryAction(action)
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
        ? (ar ? `${childName} تحت ١٣، لذا يبقى التفعيل والاستعادة والإيقاف بيدك أنت.` : `${childName} is under 13, so activation, recovery and suspension stay with you.`)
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

    {status === 'active' && <div className="mt-4 rounded-xl bg-parchment p-4 text-sm leading-6 text-ink-soft">
      <p className="font-semibold text-sidr-900">{ar ? 'الحساب مفعّل' : 'Login active'}</p>
      <p className="mt-1"><bdi dir="ltr">{username}</bdi></p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary px-3 py-2 text-sm" disabled={busy} onClick={() => void createRecovery()}>
          {ar ? 'إنشاء رابط استعادة' : 'Create a recovery link'}
        </button>
        <button type="button" className="btn-secondary px-3 py-2 text-sm" disabled={busy} onClick={() => void changeStatus('suspend')}>
          {ar ? 'إيقاف الحساب' : 'Suspend the login'}
        </button>
      </div>
    </div>}

    {status === 'suspended' && <div className="mt-4 rounded-xl bg-danger/10 p-4 text-sm leading-6 text-danger">
      <p className="font-semibold">{ar ? 'الحساب موقوف' : 'Login suspended'}</p>
      <p className="mt-1"><bdi dir="ltr">{username}</bdi></p>
      <button type="button" className="btn-secondary mt-3 px-3 py-2 text-sm" disabled={busy} onClick={() => void changeStatus('reactivate')}>
        {ar ? 'إعادة التفعيل' : 'Reactivate'}
      </button>
    </div>}

    {status === 'revoked' && <p role="alert" className="mt-4 rounded-xl bg-danger/10 p-4 text-sm leading-6 text-danger">
      {inviteErrorMessage('revoked', locale)}
    </p>}

    {link && <div className="mt-4 rounded-xl border border-gold-300 bg-gold-100/60 p-4">
      <p className="text-sm font-semibold text-gold-700">{linkKind === 'invite' ? (ar ? 'رابط الدعوة' : 'Invitation link') : (ar ? 'رابط الاستعادة' : 'Recovery link')}</p>
      <input className="input-field mt-2 text-xs" dir="ltr" readOnly value={link} aria-label={linkKind === 'invite' ? (ar ? 'رابط الدعوة' : 'Invitation link') : (ar ? 'رابط الاستعادة' : 'Recovery link')} onFocus={(event) => event.target.select()} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-secondary px-3 py-2 text-sm" onClick={() => void copyLink()}>
          {copied ? (ar ? 'نُسخ' : 'Copied') : (ar ? 'نسخ الرابط' : 'Copy link')}
        </button>
        <span className="text-xs leading-5 text-ink-soft">
          {linkKind === 'invite'
            ? (ar ? `يعمل مرة واحدة وينتهي بعد ${INVITATION_TTL_DAYS} أيام.` : `Works once and expires in ${INVITATION_TTL_DAYS} days.`)
            : (ar ? `يعمل مرة واحدة وينتهي بعد ${RECOVERY_TTL_MINUTES} دقيقة.` : `Works once and expires in ${RECOVERY_TTL_MINUTES} minutes.`)}
        </span>
      </div>
    </div>}

    {error && <Alert tone="danger">{error}</Alert>}
    {retryAction && <button type="button" className="btn-secondary mt-3 px-3 py-2 text-sm" disabled={busy} onClick={() => void changeStatus(retryAction)}>
      {ar ? 'إعادة المحاولة' : 'Try again'}
    </button>}
    {notice && <Alert tone="success">{notice}</Alert>}
  </div>
}
