import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createRateLimiter } from '@/lib/academy/rate-limit'
import { CONSENT_VERSION, normalizeEmail, type Locale } from '@/lib/academy/domain'
import { requestSiteOrigin } from '@/lib/academy/site-url'

// Guardian sign-up goes through this route instead of calling Supabase from
// the browser, so the limit below cannot be skipped by editing the page.
//
// The limit is deliberately gentle, because a real guardian may mistype a
// password or resend a confirmation: one attempt per 20 seconds from the same
// address, and eight attempts an hour. A script that fires in a loop hits the
// first wall immediately; a person only meets it if they click twice fast.
//
// The counter lives in the memory of one server instance. On Vercel several
// instances may run, and a cold start forgets. Supabase's own per-address
// limits stay the hard backstop; this layer exists so a burst gets a calm
// answer instead of a stack of accounts and confirmation emails. No third
// party, no CAPTCHA, no new table.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const COOLDOWN_MS = 20_000
const WINDOW_MS = 60 * 60_000
const MAX_PER_WINDOW = 8
// A person cannot fill three fields and read the consent box this fast.
const MIN_FILL_MS = 2500
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const cooldown = createRateLimiter(1, COOLDOWN_MS)
const hourly = createRateLimiter(MAX_PER_WINDOW, WINDOW_MS)

// The address is hashed before it is used as a key, so the process never keeps
// a list of visitor IPs in memory.
function callerKey(request: Request): string {
  const real = request.headers.get('x-real-ip')?.trim()
  const chain = (request.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  const address = real || chain[chain.length - 1] || 'unknown'
  return createHash('sha256').update(`academy-signup:${address}`).digest('hex').slice(0, 32)
}

function limited(reason: 'cooldown' | 'window', retryAfterSeconds: number) {
  return NextResponse.json(
    { error: 'limited', reason, retryAfterSeconds },
    { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
  )
}

export async function POST(request: Request) {
  const key = callerKey(request)
  const cool = cooldown.check(key)
  if (!cool.allowed) return limited('cooldown', cool.retryAfterSeconds)
  const cap = hourly.check(key)
  if (!cap.allowed) return limited('window', cap.retryAfterSeconds)

  let body: Record<string, unknown> = {}
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? normalizeEmail(body.email) : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const consent = body.consent === true
  const trap = typeof body.website === 'string' ? body.website.trim() : ''
  const elapsed = typeof body.elapsedMs === 'number' ? body.elapsedMs : 0
  const locale: Locale = body.locale === 'en' ? 'en' : 'ar'

  if (trap !== '' || !consent || elapsed < MIN_FILL_MS) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }
  if (name.length < 1 || name.length > 200) return NextResponse.json({ error: 'invalid' }, { status: 400 })
  if (email.length > 320 || !EMAIL_PATTERN.test(email)) return NextResponse.json({ error: 'invalid' }, { status: 400 })
  if (password.length < 8 || password.length > 200) return NextResponse.json({ error: 'invalid' }, { status: 400 })

  const supabase = await createClient()
  // Byte-for-byte equal to the allow-listed callback: Supabase only honours a
  // redirect that matches the allow list exactly.
  const callback = new URL('/auth/callback', requestSiteOrigin(request))
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name, locale, consent_version: CONSENT_VERSION },
      emailRedirectTo: callback.toString(),
    },
  })

  if (error) {
    const text = error.message.toLowerCase()
    if (text.includes('owner_only') || text.includes('registration_owner_only')) {
      return NextResponse.json({ error: 'owner_only' }, { status: 403 })
    }
    if (text.includes('already registered') || text.includes('already exists')) {
      return NextResponse.json({ error: 'exists' }, { status: 409 })
    }
    if (text.includes('rate limit') || text.includes('too many')) {
      return limited('window', 60)
    }
    return NextResponse.json({ error: 'failed' }, { status: 502 })
  }

  if (!data.session || !data.user) return NextResponse.json({ ok: true, needsConfirmation: true })

  const { error: guardianError } = await supabase.from('academy_guardians').upsert({
    id: data.user.id,
    display_name: name,
    locale,
    consent_version: CONSENT_VERSION,
    consented_at: new Date().toISOString(),
  }, { onConflict: 'id' })

  if (guardianError) return NextResponse.json({ ok: true, signedIn: true, guardianProfile: false })
  return NextResponse.json({ ok: true, signedIn: true })
}
