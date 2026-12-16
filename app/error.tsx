'use client'

// Route-level error boundary. Before this, a thrown error inside a portal
// (a failed role lookup, a database error surfaced from a Server Component)
// dropped the user on the framework's default error screen with no way back.
//
// It deliberately shows no error text: the message may carry database detail.
// It offers the two things that can actually help — try again, or go home.

import { useEffect } from 'react'
import Link from 'next/link'

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // The digest is the only identifier a server log and the browser share.
    console.error('route_error', error.digest ?? 'no-digest')
  }, [error])

  const ar = typeof document !== 'undefined' && document.documentElement.lang === 'ar'

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-parchment px-6 text-center">
      <p className="badge-gold">{ar ? 'خطأ غير متوقع' : 'Something went wrong'}</p>
      <h1 className="mt-4 font-display text-3xl font-bold text-sidr-900">{ar ? 'تعذّر إكمال هذه الصفحة' : 'This page could not be completed'}</h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-ink-soft">
        {ar ? 'لم تُفقد بياناتك. أعد المحاولة، وإن تكرّر الخطأ فعّل الدخول من جديد أو ارجع للرئيسية.' : 'Your data is safe. Try again; if it keeps happening, sign in again or go back to the home page.'}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">{ar ? 'إعادة المحاولة' : 'Try again'}</button>
        <Link href="/" className="btn-secondary">{ar ? 'الرئيسية' : 'Home'}</Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-ink-soft"><bdi dir="ltr">{error.digest}</bdi></p>}
    </main>
  )
}
