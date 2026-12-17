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
