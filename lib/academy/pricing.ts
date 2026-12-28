// The academy's published price.
//
// Approved by the owner on 2026-12-17 as a temporary figure to show on the
// site: 49 US dollars a month for 8 individual sessions. It is informational
// only — the platform does not take payments, so nothing here may be rendered
// as a checkout or a "pay now" action. When the owner settles the final price,
// change it here and nowhere else: the landing page, the register page and any
// future programme page all read these values.

export const MONTHLY_PRICE_USD = 49
export const SESSIONS_PER_MONTH = 8

export function monthlyPriceLabel(locale: 'ar' | 'en'): string {
  return locale === 'ar' ? `${MONTHLY_PRICE_USD} دولارًا أمريكيًا` : `$${MONTHLY_PRICE_USD}`
}

export function sessionsLabel(locale: 'ar' | 'en'): string {
  return locale === 'ar' ? `${SESSIONS_PER_MONTH} حصص فردية` : `${SESSIONS_PER_MONTH} individual sessions`
}

// ---------------------------------------------------------------------------
// Egypt price: 650 EGP a month, for the same plan of 8 individual sessions of
// 45–60 minutes. The figure was relayed on 2026-12-28 and is the single place
// to change it; the Gulf and international price stays in MONTHLY_PRICE_USD.
//
// The Gulf and international price stays in MONTHLY_PRICE_USD above; it is the
// one line to change when the owner settles that figure. Nothing in this file
// renders a checkout: both prices are informational, and payment is arranged
// with the academy on WhatsApp after the account exists.
// ---------------------------------------------------------------------------

export const MONTHLY_PRICE_EGP = 650

/** Session length, identical for both markets. */
// Written with words rather than "45–60": a bare numeric range flips inside
// right-to-left text and reads as 60–45 on screen.
export const SESSION_MINUTES_AR = 'من 45 إلى 60 دقيقة'
export const SESSION_MINUTES_EN = '45–60 minutes'

export type Market = 'eg' | 'gulf'

export function isMarket(value: string | null | undefined): value is Market {
  return value === 'eg' || value === 'gulf'
}

/** The amount only, e.g. "650" or "49" — the currency is rendered separately. */
export function monthlyPriceAmount(market: Market): string {
  return market === 'eg' ? String(MONTHLY_PRICE_EGP) : String(MONTHLY_PRICE_USD)
}

export function currencyLabel(market: Market, locale: 'ar' | 'en'): string {
  if (market === 'eg') return locale === 'ar' ? 'ج.م' : 'EGP'
  return locale === 'ar' ? 'دولار' : 'USD'
}

export function marketLabel(market: Market, locale: 'ar' | 'en'): string {
  if (market === 'eg') return locale === 'ar' ? 'مصر' : 'Egypt'
  return locale === 'ar' ? 'الخليج' : 'Gulf'
}

export function pricePerSessionNote(market: Market, locale: 'ar' | 'en'): string {
  const total = market === 'eg' ? MONTHLY_PRICE_EGP : MONTHLY_PRICE_USD
  const per = Math.round((total / SESSIONS_PER_MONTH) * 10) / 10
  const unit = market === 'eg' ? (locale === 'ar' ? 'ج.م' : 'EGP') : (locale === 'ar' ? 'دولار' : 'USD')
  return locale === 'ar' ? `≈ ${per} ${unit} للحصة` : `≈ ${per} ${unit} per session`
}

/**
 * Which price to show first. An explicit ?market=eg|gulf wins (campaign links
 * and testing both states); otherwise Egypt is the only country that gets the
 * EGP price, and everyone else sees USD.
 */
export function resolveMarket(param: string | null | undefined, country: string | null | undefined): Market {
  if (isMarket(param)) return param
  return country === 'EG' ? 'eg' : 'gulf'
}

/** The price as it reads in a sentence, e.g. "650 ج.م" or "$49". */
export function monthlyPriceText(market: Market, locale: 'ar' | 'en'): string {
  if (market === 'eg') return locale === 'ar' ? `${MONTHLY_PRICE_EGP} ج.م` : `${MONTHLY_PRICE_EGP} EGP`
  return locale === 'ar' ? `${MONTHLY_PRICE_USD} دولارًا أمريكيًا` : `$${MONTHLY_PRICE_USD}`
}
