'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  SESSIONS_PER_MONTH,
  SESSION_MINUTES_AR,
  SESSION_MINUTES_EN,
  currencyLabel,
  isMarket,
  marketLabel,
  monthlyPriceAmount,
  pricePerSessionNote,
  type Market,
} from '@/lib/academy/pricing'

type Props = {
  locale: 'ar' | 'en'
  defaultMarket: Market
  whatsappUrl: string
}

/**
 * Two published prices, one plan: Egypt in EGP, the Gulf and everywhere else in
 * USD. The switch only changes which price is displayed — it never touches
 * signup, and it renders no checkout. The initial market comes from the server
 * (Vercel country header, or ?market=eg|gulf), so there is no flash of the
 * wrong currency and no hydration mismatch.
 */
export function PriceSwitcher({ locale, defaultMarket, whatsappUrl }: Props) {
  const ar = locale === 'ar'
  const [market, setMarket] = useState<Market>(isMarket(defaultMarket) ? defaultMarket : 'gulf')
  const minutes = ar ? SESSION_MINUTES_AR : SESSION_MINUTES_EN
  const options: Market[] = ['eg', 'gulf']

  return (
    <div className="card relative overflow-hidden p-7 sm:p-8">
      <span className="absolute end-0 top-0 h-1.5 w-full bg-gradient-to-l from-gold-500 via-gold-300 to-sidr-600" />

      <div
        role="group"
        aria-label={ar ? 'اختر بلدك لعرض السعر' : 'Choose your market to see the price'}
        className="mt-5 flex rounded-xl border border-mist-dark bg-parchment-dim p-1"
      >
        {options.map((option) => {
          const active = market === option
          return (
            <button
              key={option}
              type="button"
              onClick={() => setMarket(option)}
              aria-pressed={active}
              className={`flex-1 whitespace-nowrap rounded-lg px-2 py-2 text-center text-sm font-bold leading-tight transition ${
                active ? 'bg-white text-sidr-900 shadow-card' : 'text-ink-soft hover:text-sidr-700'
              }`}
            >
              <span className="block">{marketLabel(option, locale)}</span>
              <span className="block font-body text-[0.7rem] font-semibold text-ink-soft">
                {option === 'eg' ? (ar ? 'بالجنيه' : 'EGP') : ar ? 'بالدولار' : 'USD'}
              </span>
            </button>
          )
        })}
      </div>

      <p className="mt-6 whitespace-nowrap font-display text-4xl font-bold text-sidr-900">
        <bdi>{monthlyPriceAmount(market)}</bdi>
        <span className="ms-2 font-body text-lg font-semibold text-ink-soft">{currencyLabel(market, locale)}</span>
        <span className="ms-1 font-body text-base font-semibold text-ink-soft">{ar ? '/ شهريًا' : '/ month'}</span>
      </p>
      <p className="mt-2 text-sm font-semibold text-gold-700">{pricePerSessionNote(market, locale)}</p>

      <ul className="mt-5 space-y-2 text-sm leading-7 text-ink-soft">
        <li>• {ar ? `${SESSIONS_PER_MONTH} حصص فردية داخل Zoom` : `${SESSIONS_PER_MONTH} individual sessions in Zoom`}</li>
        <li>• {ar ? `مدة الحصة ${minutes}` : `${minutes} per session`}</li>
        <li>• {ar ? 'حساب وليّ أمر واحد لكل أسرة' : 'One guardian account per family'}</li>
        <li>• {ar ? 'المواعيد ونتائج الجلسات في مكان واحد' : 'Schedules and outcomes in one place'}</li>
      </ul>

      <Link href="/register" className="btn-primary mt-6 w-full">
        {ar ? 'ابدأ بحساب وليّ الأمر' : 'Start with a guardian account'}
      </Link>

      <p className="mt-4 text-xs leading-6 text-ink-soft">
        {ar ? 'الدفع يُرتَّب بعد إنشاء الحساب. ' : 'Payment is arranged after the account is created. '}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4"
        >
          {ar ? 'طريقة الدفع على واتساب' : 'Payment details on WhatsApp'}
        </a>
      </p>
    </div>
  )
}
