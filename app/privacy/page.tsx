import type { Metadata } from 'next'
import { getLocale } from '@/lib/i18n/server'
import { LegalPage } from '@/components/legal/LegalPage'
import { privacy } from '@/lib/academy/legal'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const ar = locale === 'ar'
  return {
    title: ar ? 'سياسة الخصوصية' : 'Privacy policy',
    description: ar
      ? 'ما تجمعه أكاديمية علم وعمل من بيانات، ولماذا، ومن يراها، وكيف يطلب وليّ الأمر تعديلها أو حذفها.'
      : 'What Elm wa Amal Academy collects, why, who can see it, and how a guardian can correct or delete it.',
    alternates: { canonical: '/privacy' },
  }
}

export default async function PrivacyPage() {
  const locale = await getLocale()
  return <LegalPage locale={locale} document={privacy[locale]} />
}
