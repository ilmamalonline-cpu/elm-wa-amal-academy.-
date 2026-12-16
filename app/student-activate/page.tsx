import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from '@/lib/i18n/server'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { StudentActivateForm } from '@/components/auth/StudentActivateForm'

export const metadata: Metadata = {
  title: 'تفعيل حساب الطالب',
  robots: { index: false, follow: false },
}

export default async function StudentActivatePage() {
  const locale = await getLocale()
  const ar = locale === 'ar'

  return <main className="flex min-h-screen items-center justify-center bg-parchment px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-5 flex justify-end"><LanguageToggle locale={locale} /></div>
      <div className="card overflow-hidden">
        <div className="h-2 bg-gradient-to-l from-gold-500 via-gold-300 to-sidr-700" />
        <div className="p-7 sm:p-9">
          <p className="badge-gold">{ar ? 'دعوة الطالب' : 'Student invitation'}</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-sidr-900">{ar ? 'تفعيل حساب الطالب' : 'Activate the student account'}</h1>
          <p className="mt-3 leading-7 text-ink-soft">{ar ? 'الدعوة لمرة واحدة وتنتهي صلاحيتها. اختر كلمة مرور تحفظها في مكان آمن؛ لا يمكن استرجاعها من المنصة.' : 'The invitation works once and expires. Choose a password you keep somewhere safe; it cannot be retrieved from the platform.'}</p>
          <div className="mt-7"><StudentActivateForm locale={locale} /></div>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-ink-soft">
        <Link href="/student-login" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'الحساب مفعّل بالفعل؟ سجّل الدخول' : 'Already activated? Sign in'}</Link>
      </p>
    </div>
  </main>
}
