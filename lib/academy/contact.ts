// The academy's public contact channel.
//
// Confirmed by the owner on 2026-12-17. The link was checked before it was
// published: https://wa.link/lhspfv returns a 301 to
// https://api.whatsapp.com/send?phone=201121812422 with the academy's Arabic
// greeting pre-filled, so the number behind it is +20 112 181 2422.
//
// Keep this in one place: the landing page, the sign-in pages and the footer
// all offer the same channel, and a wrong digit in one of them is worse than
// offering none.

export const ACADEMY_WHATSAPP_URL = 'https://wa.link/lhspfv'
export const ACADEMY_WHATSAPP_DISPLAY = '+20 112 181 2422'
// The same number in the form a phone dialler wants, so the number people read
// is also the number they can tap.
export const ACADEMY_WHATSAPP_TEL = '+201121812422'
