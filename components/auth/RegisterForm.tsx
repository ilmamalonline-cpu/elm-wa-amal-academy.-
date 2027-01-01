'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { normalizeEmail, type Locale } from '@/lib/academy/domain'
import { Alert } from '@/components/ui/Alert'
import { isPasswordTooLong } from '@/lib/academy/student-auth'

type SignupResponse = {
  ok?: boolean
  needsConfirmation?: boolean
  signedIn?: boolean
  guardianProfile?: boolean
  error?: string
  reason?: 'cooldown' | 'window' | 'provider'
  retryAfterSeconds?: number
}

export function RegisterForm({ locale }: { locale: Locale }) {
  const ar = locale === 'ar'
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // Seconds left before the server will accept another attempt from this
  // device. Counted down locally so the button tells the truth while it waits.
  const [retryIn, setRetryIn] = useState(0)
  // Cheap bot defence, no third-party service: a field a person never fills,
  // and a minimum time between the first render and the submit.
  const [trap, setTrap] = useState('')
  // Set after mount: reading the clock during render is impure.
  const startedAt = useRef<number>(0)
  const MIN_FILL_MS = 2500
  useEffect(() => {
    startedAt.current = Date.now()
  }, [])
  useEffect(() => {
    if (retryIn <= 0) return
    const timer = setTimeout(() => setRetryIn((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => clearTimeout(timer)
  }, [retryIn])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (retryIn > 0) return
    const elapsed = startedAt.current === 0 ? MIN_FILL_MS : Date.now() - startedAt.current
    if (trap.trim() !== '' || elapsed < MIN_FILL_MS) {
      // Silently drop: a person cannot submit this fast, and telling a bot why
      // would only help it.
      setError(ar ? 'تعذّر إنشاء الحساب. راجع البيانات وحاول مرة أخرى.' : 'Account creation failed. Check the details and try again.')
      return
    }
    if (isPasswordTooLong(password)) {
      setError(ar ? 'كلمة المرور طويلة جدًا (الحد ٧٢ حرفًا إنجليزيًا أو نحو ٣٦ حرفًا عربيًا).' : 'That password is too long (at most 72 Latin characters, about 36 Arabic letters).')
      return
    }
    setBusy(true)
    setMessage('')
    setError('')
    let response: Response
    try {
      response = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: normalizeEmail(email),
          password,
          locale,
          consent,
          website: trap,
          elapsedMs: elapsed,
        }),
      })
    } catch {
      setError(ar ? 'تعذّر إنشاء الحساب. راجع البيانات وحاول مرة أخرى.' : 'Account creation failed. Check the details and try again.')
      setBusy(false)
      return
    }
    const result = (await response.json().catch(() => ({}))) as SignupResponse

    if (response.status === 429) {
      const seconds = typeof result.retryAfterSeconds === 'number' && result.retryAfterSeconds > 0 ? result.retryAfterSeconds : 60
      setRetryIn(seconds)
      setError(result.reason === 'provider'
        ? (ar
            ? `بعتنالك رسالة تأكيد قبل شوية. استنى ${seconds} ثانية قبل ما تطلب واحدة تانية، ولو مش لاقيها في البريد كلّمنا على واتساب.`
            : `A confirmation email went out a moment ago. Wait ${seconds} second(s) before asking for another, and message us on WhatsApp if it never arrives.`)
        : result.reason === 'window'
        ? (ar
            ? `تم إيقاف التسجيل من هذا الجهاز مؤقتًا بعد عدد كبير من المحاولات. جرّب تاني بعد ${Math.max(1, Math.ceil(seconds / 60))} دقيقة، أو كلّمنا على واتساب لو محتاج مساعدة.`
            : `Sign-up from this device is paused for now after too many attempts. Try again in ${Math.max(1, Math.ceil(seconds / 60))} minute(s), or message us on WhatsApp if you need help.`)
        : (ar
            ? `محاولات التسجيل من هذا الجهاز كثيرة في وقت قصير. جرّب تاني بعد ${seconds} ثانية، أو كلّمنا على واتساب لو محتاج مساعدة.`
            : `Too many sign-up attempts from this device in a short time. Try again in ${seconds} second(s), or message us on WhatsApp if you need help.`))
      setBusy(false)
      return
    }

    if (!response.ok) {
      setError(result.error === 'owner_only'
        ? (ar ? 'التسجيل في هذه المعاينة متاح لبريد المالك فقط.' : 'Registration in this preview is limited to the owner email.')
        : (ar ? 'تعذّر إنشاء الحساب. راجع البيانات وحاول مرة أخرى.' : 'Account creation failed. Check the details and try again.'))
      setBusy(false)
      return
    }

    if (result.needsConfirmation) {
      setMessage(ar ? 'تحقّق من بريدك لتأكيد الحساب، ثم سجّل الدخول لإكمال ملف الأسرة.' : 'Check your email to confirm the account, then sign in to finish the family profile.')
      setBusy(false)
      return
    }

    if (result.guardianProfile === false) {
      setError(ar ? 'تم إنشاء الحساب، لكن لم يكتمل ملف وليّ الأمر. سجّل الدخول وحاول مجددًا.' : 'Account created, but the guardian profile did not finish. Sign in and try again.')
      setBusy(false)
      return
    }

    router.replace('/dashboard')
    router.refresh()
  }

  const submitLabel = busy
    ? (ar ? 'جارٍ إنشاء الحساب…' : 'Creating account…')
    : retryIn > 0
      ? (ar ? `حاول تاني بعد ${retryIn} ثانية` : `Try again in ${retryIn}s`)
      : (ar ? 'إنشاء حساب وليّ الأمر' : 'Create guardian account')

  return <form onSubmit={handleSubmit} className="space-y-5">
    {process.env.NEXT_PUBLIC_ACADEMY_PREVIEW === 'true' && <p className="rounded-xl border border-gold-300 bg-gold-100 p-3 text-sm leading-6 text-gold-700">{ar ? 'بيئة معاينة خاصة: التسجيل الحقيقي مقيّد ببريد المالك.' : 'Private preview: real sign-up is limited to the owner email.'}</p>}
    <div><label htmlFor="guardian-name" className="field-label">{ar ? 'اسم وليّ الأمر' : 'Guardian name'}</label><input id="guardian-name" className="input-field" autoComplete="name" required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} /></div>
    <div><label htmlFor="guardian-email" className="field-label">{ar ? 'البريد الإلكتروني' : 'Email address'}</label><input id="guardian-email" className="input-field" type="email" dir="ltr" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
    <div><label htmlFor="guardian-password" className="field-label">{ar ? 'كلمة المرور (8 أحرف على الأقل)' : 'Password (at least 8 characters)'}</label><input id="guardian-password" className="input-field" type="password" dir="ltr" minLength={8} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
    <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden opacity-0">
      <label htmlFor="guardian-website">Website</label>
      <input id="guardian-website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
    </div>
    <label className="flex items-start gap-3 rounded-xl border border-mist-dark bg-parchment p-4 text-sm leading-6 text-ink-soft"><input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-sidr-700" /><span>{ar ? 'أوافق على إنشاء حساب وليّ أمر واستخدام بيانات الأسرة لإدارة الملفات والمواعيد ونتائج الجلسات، وأقرأ ' : 'I agree to create a guardian account and use family data to manage profiles, schedules and session outcomes, and I have read the '}<Link href="/privacy" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'سياسة الخصوصية' : 'privacy policy'}</Link>{ar ? ' و' : ' and the '}<Link href="/terms" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'شروط الاستخدام' : 'terms of use'}</Link>{'.'}</span></label>
    {error && <Alert tone="danger">{error}</Alert>}
    {message && <Alert tone="success">{message}</Alert>}
    <button className="btn-primary w-full" aria-busy={busy} disabled={busy || !consent || retryIn > 0} type="submit">{submitLabel}</button>
    <p className="text-center text-xs leading-5 text-ink-soft">{ar ? 'الأطفال لا ينشئون حسابات ولا يسجّلون الدخول بأنفسهم.' : 'Children do not create accounts or sign in independently.'}</p>
  </form>
}
