import Link from 'next/link'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { ACADEMY_WHATSAPP_DISPLAY, ACADEMY_WHATSAPP_TEL, ACADEMY_WHATSAPP_URL } from '@/lib/academy/contact'
import { legalUpdatedLabel, type LegalDocument } from '@/lib/academy/legal'
import type { Locale } from '@/lib/i18n/config'

export function LegalPage({ locale, document }: { locale: Locale; document: LegalDocument }) {
  const ar = locale === 'ar'
  return (
    <main className="min-h-screen bg-parchment px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link href="/" className="text-sm font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">
            {ar ? 'العودة إلى الرئيسية' : 'Back to the home page'}
          </Link>
          <LanguageToggle locale={locale} />
        </div>
        <article className="card p-7 sm:p-10">
          <h1 className="text-start font-display text-3xl font-bold text-sidr-900">{document.title}</h1>
          <p className="mt-2 text-sm font-semibold text-gold-700">{legalUpdatedLabel(locale)}</p>
          <p className="mt-4 text-start leading-8 text-ink-soft">{document.intro}</p>
          {document.sections.map((section) => (
            <section key={section.heading} className="mt-7">
              <h2 className="font-display text-xl font-bold text-sidr-900">{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-2 text-start leading-8 text-ink-soft">{paragraph}</p>
              ))}
            </section>
          ))}
          <p className="mt-8 rounded-xl bg-parchment p-4 text-sm leading-7 text-ink-soft">
            {ar ? 'للتواصل: ' : 'Contact: '}
            <a href={ACADEMY_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">
              {ar ? 'واتساب' : 'WhatsApp'}
            </a>{' '}
            <a href={`tel:${ACADEMY_WHATSAPP_TEL}`} className="font-semibold text-sidr-700 underline decoration-gold-500 underline-offset-4"><bdi dir="ltr">{ACADEMY_WHATSAPP_DISPLAY}</bdi></a>
          </p>
        </article>
      </div>
    </main>
  )
}
