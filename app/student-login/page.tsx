import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from '@/lib/i18n/server'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { Alert } from '@/components/ui/Alert'
import { StudentLoginForm } from '@/components/auth/StudentLoginForm'

export const metadata: Metadata = {
  title: 'دخول الطالب',
  robots: { index: false, follow: false },
}

export default async function StudentLoginPage({ searchParams }: { searchParams: Promise<{ activated?: string }> }) {
  const locale = await getLocale()
  const ar = locale === 'ar'
  const params = await searchParams
  const justActivated = params.activated === '1'

  return <main className="flex min-h-screen items-center justify-center bg-parchment px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-5 flex justify-end"><LanguageToggle locale={locale} /></div>
      <div className="card overflow-hidden">
        <div className="h-2 bg-gradient-to-l from-gold-500 via-gold-300 to-sidr-700" />
        <div className="p-7 sm:p-9">
          <p className="badge-gold">{ar ? 'بوابة الطالب' : 'Student portal'}</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-sidr-900">{ar ? 'دخول الطالب' : 'Student sign in'}</h1>
          <p className="mt-3 leading-7 text-ink-soft">{ar ? 'ادخل باسم المستخدم وكلمة المرور اللذين حصلت عليهما من وليّ أمرك أو من الأكاديمية.' : 'Sign in with the username and password you received from your guardian or the academy.'}</p>
          {justActivated && <div className="mt-5"><Alert tone="success">{ar ? 'تم تفعيل حسابك. سجّل الدخول الآن.' : 'Your account is activated. Sign in now.'}</Alert></div>}
          <div className="mt-7"><StudentLoginForm locale={locale} /></div>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-ink-soft">
        <Link href="/login" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'وليّ أمر أو معلم؟ سجّل الدخول من هنا' : 'Guardian or teacher? Sign in here'}</Link>
      </p>
    </div>
  </main>
}
