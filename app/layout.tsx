import type { Metadata, Viewport } from 'next'
import { Amiri, Tajawal } from 'next/font/google'
import { dirOf } from '@/lib/i18n/config'
import { getLocale } from '@/lib/i18n/server'


import './globals.css'

const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
})

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
})

const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: 'أكاديمية علم وعمل | Elm wa Amal Academy',
    template: '%s | أكاديمية علم وعمل',
  },
  description:
    'أكاديمية متخصصة في تصحيح النطق وعلم الأصوات القرآنية — Specialized articulation correction & Quranic phonetics academy',
  applicationName: 'Elm wa Amal Academy',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'أكاديمية علم وعمل | Elm wa Amal Academy',
    title: 'أكاديمية علم وعمل | Elm wa Amal Academy',
    description:
      'حساب واحد لوليّ الأمر لإدارة ملفات أطفاله ومواعيدهم ونتائج جلساتهم مع المعلم.',
    locale: 'ar_EG',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: '#16352b',
  colorScheme: 'light',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  const dir = dirOf(locale)

  return (
    <html lang={locale} dir={dir} className={`${amiri.variable} ${tajawal.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
