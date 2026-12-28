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

export async function generateMetadata(): Promise<Metadata> {
  // The site is bilingual behind a cookie, so the metadata has to follow the
  // same locale as the page instead of being fixed to Arabic.
  const locale = await getLocale()
  const ar = locale === 'ar'
  const title = ar ? 'أكاديمية علم وعمل لتعليم القرآن الكريم' : 'Elm wa Amal Academy — Quran learning'
  const description = ar
    ? 'أكاديمية شاملة لتعليم القرآن الكريم، والتجويد برنامجها الرئيسي — حفظ وتلاوة ونور البيان، مع حساب واحد لوليّ الأمر لمتابعة أطفاله.'
    : 'A Quran academy where Tajweed is the main programme: memorisation, recitation and Nur al-Bayan, with one guardian account to follow each child.'
  const ogImage = '/og/academy-1200x630.png'
  return {
    metadataBase: new URL(siteOrigin),
    title: {
      default: title,
      template: ar ? '%s | أكاديمية علم وعمل' : '%s | Elm wa Amal Academy',
    },
    description,
    applicationName: 'Elm wa Amal Academy',
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName: title,
      title,
      description,
      locale: ar ? 'ar_EG' : 'en_US',
      alternateLocale: [ar ? 'en_US' : 'ar_EG'],
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    robots: { index: true, follow: true },
  }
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
