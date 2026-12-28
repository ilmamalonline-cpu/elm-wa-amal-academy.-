import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from '@/lib/i18n/server'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { RegisterForm } from '@/components/auth/RegisterForm'
import { ACADEMY_WHATSAPP_DISPLAY, ACADEMY_WHATSAPP_TEL, ACADEMY_WHATSAPP_URL } from '@/lib/academy/contact'
import { monthlyPriceLabel, sessionsLabel } from '@/lib/academy/pricing'

export const metadata: Metadata = {
  title: 'إنشاء حساب وليّ أمر',
  robots: { index: false, follow: false },
}

export default async function RegisterPage() {
  const locale = await getLocale()
  const ar = locale === 'ar'
  return <main className="flex min-h-screen items-center justify-center bg-parchment px-4 py-10"><div className="w-full max-w-xl"><div className="mb-5 flex justify-end"><LanguageToggle locale={locale} /></div><div className="card overflow-hidden"><div className="bg-sidr-900 px-7 py-8 text-white sm:px-10"><span className="badge-gold">{ar ? 'حساب الأسرة' : 'Family account'}</span><h1 className="mt-4 font-display text-3xl font-bold">{ar ? 'إنشاء حساب وليّ أمر' : 'Create a guardian account'}</h1><p className="mt-2 leading-7 text-white/75">{ar ? 'وليّ الأمر وحده يسجّل الدخول ويدير ملفات أطفاله.' : 'Only the guardian signs in and manages child profiles.'}</p></div><div className="p-7 sm:p-10">
            <p className="mb-6 rounded-xl border border-gold-300 bg-gold-100 p-4 text-sm leading-7 text-gold-700">
              {ar ? `الاشتراك الشهري ${monthlyPriceLabel('ar')} مقابل ${sessionsLabel('ar')}. ` : `Monthly subscription ${monthlyPriceLabel('en')} for ${sessionsLabel('en')}. `}
              {ar ? 'الدفع يُرتَّب مع الأكاديمية بعد إنشاء الحساب.' : 'Payment is arranged with the academy after the account is created.'}
            </p>
            <RegisterForm locale={locale} />
          </div></div><p className="mt-5 text-center text-sm text-ink-soft">{ar ? 'لديك حساب؟' : 'Already have an account?'} <Link href="/login" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'سجّل الدخول' : 'Sign in'}</Link></p>
      <p className="mt-3 text-center text-sm leading-7 text-ink-soft">{ar ? 'لم يصلك بريد التأكيد أو واجهت مشكلة؟ ' : 'No confirmation email, or stuck? '}<a href={ACADEMY_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'كلّمنا على واتساب' : 'Message us on WhatsApp'}</a> <a href={`tel:${ACADEMY_WHATSAPP_TEL}`} className="font-semibold text-sidr-700 underline decoration-gold-500 underline-offset-4"><bdi dir="ltr">{ACADEMY_WHATSAPP_DISPLAY}</bdi></a></p></div></main>
}
