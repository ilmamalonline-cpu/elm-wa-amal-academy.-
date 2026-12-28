import type { Metadata } from 'next'
import { getLocale } from '@/lib/i18n/server'
import { LegalPage } from '@/components/legal/LegalPage'
import { terms } from '@/lib/academy/legal'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const ar = locale === 'ar'
  return {
    title: ar ? 'شروط الاستخدام' : 'Terms of use',
    description: ar
      ? 'شروط استخدام منصة أكاديمية علم وعمل: الحساب، الاشتراك، المواعيد، والاستخدام المقبول.'
      : 'The terms of use of the Elm wa Amal Academy platform: the account, the subscription, sessions and acceptable use.',
    alternates: { canonical: '/terms' },
  }
}

export default async function TermsPage() {
  const locale = await getLocale()
  return <LegalPage locale={locale} document={terms[locale]} />
}
