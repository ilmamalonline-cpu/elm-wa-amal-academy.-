import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from '@/lib/i18n/server'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { LoginForm } from '@/components/auth/LoginForm'
import { Alert } from '@/components/ui/Alert'
import { ACADEMY_WHATSAPP_URL } from '@/lib/academy/contact'

export const metadata: Metadata = {
  title: 'تسجيل الدخول',
  robots: { index: false, follow: false },
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const locale = await getLocale()
  const ar = locale === 'ar'
  const params = await searchParams
  const confirmationError = params.error === 'confirmation'

  return <main className="flex min-h-screen items-center justify-center bg-parchment px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-5 flex justify-end"><LanguageToggle locale={locale} /></div>
      <div className="card overflow-hidden">
        <div className="h-2 bg-gradient-to-l from-gold-500 via-gold-300 to-sidr-700" />
        <div className="p-7 sm:p-9">
          <p className="badge-gold">{ar ? 'مرحبًا بعودتك' : 'Welcome back'}</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-sidr-900">{ar ? 'تسجيل الدخول' : 'Sign in'}</h1>
          {confirmationError && <div className="mt-5"><Alert tone="danger">{ar ? 'تعذّر تأكيد الرابط؛ قد يكون منتهي الصلاحية أو مستخدمًا. اطلب رسالة تأكيد جديدة ثم أعد المحاولة.' : 'The confirmation link could not be verified. It may have expired or already been used. Request a new confirmation email and try again.'}</Alert></div>}
          <div className="mt-7"><LoginForm locale={locale} /></div>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-ink-soft">{ar ? 'لا تملك حسابًا؟' : 'New to the academy?'} <Link href="/register" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'إنشاء حساب وليّ أمر' : 'Create a guardian account'}</Link></p>
      <p className="mt-3 text-center text-sm text-ink-soft"><Link href="/student-login" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'طالب؟ سجّل الدخول باسم المستخدم' : 'Student? Sign in with your username'}</Link></p>
      <p className="mt-3 text-center text-sm leading-7 text-ink-soft">{ar ? 'تعذّر الدخول أو نسيت كلمة المرور؟ ' : 'Cannot sign in, or forgot your password? '}<a href={ACADEMY_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'كلّمنا على واتساب' : 'Message us on WhatsApp'}</a></p>
    </div>
  </main>
}
