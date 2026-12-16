import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from '@/lib/i18n/server'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { StudentResetForm } from '@/components/auth/StudentResetForm'

export const metadata: Metadata = {
  title: 'استعادة كلمة المرور',
  robots: { index: false, follow: false },
}

export default async function StudentResetPage() {
  const locale = await getLocale()
  const ar = locale === 'ar'

  return <main className="flex min-h-screen items-center justify-center bg-parchment px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-5 flex justify-end"><LanguageToggle locale={locale} /></div>
      <div className="card overflow-hidden">
        <div className="h-2 bg-gradient-to-l from-gold-500 via-gold-300 to-sidr-700" />
        <div className="p-7 sm:p-9">
          <p className="badge-gold">{ar ? 'استعادة كلمة المرور' : 'Password recovery'}</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-sidr-900">{ar ? 'تعيين كلمة مرور جديدة' : 'Set a new password'}</h1>
          <p className="mt-3 leading-7 text-ink-soft">{ar ? 'الرابط يعمل مرة واحدة ولمدة ساعة. اختر كلمة مرور جديدة تحفظها في مكان آمن.' : 'The link works once and for one hour. Choose a new password and keep it somewhere safe.'}</p>
          <div className="mt-7"><StudentResetForm locale={locale} /></div>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-ink-soft">
        <Link href="/student-login" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'العودة إلى دخول الطالب' : 'Back to student sign in'}</Link>
      </p>
    </div>
  </main>
}
