import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRateLimiter } from '../lib/academy/rate-limit.ts'

const root = resolve(import.meta.dirname, '..')
const read = (path) => readFile(resolve(root, path), 'utf8')

test('guardian sign-up is created on the server, not in the browser', async () => {
  const route = await read('app/api/signup/route.ts')
  const form = await read('components/auth/RegisterForm.tsx')
  // The route owns the Supabase call, so the limit cannot be skipped by
  // editing the page or replaying the request from a console.
  assert.match(route, /supabase\.auth\.signUp\(/)
  assert.match(route, /export async function POST/)
  assert.doesNotMatch(form, /supabase\.auth\.signUp/)
  assert.match(form, /fetch\('\/api\/signup'/)
  // The route keeps the honeypot, the consent flag and the fill timer.
  assert.match(route, /website/)
  assert.match(route, /consent/)
  assert.match(route, /MIN_FILL_MS/)
  assert.match(form, /guardian-website/)
  assert.match(form, /MIN_FILL_MS/)
})

test('sign-up is limited per address with a short cooldown and a polite message', async () => {
  const route = await read('app/api/signup/route.ts')
  const form = await read('components/auth/RegisterForm.tsx')
  assert.match(route, /createRateLimiter\(1, COOLDOWN_MS\)/)
  assert.match(route, /createRateLimiter\(MAX_PER_WINDOW, WINDOW_MS\)/)
  // Only the platform-set header is trusted; a visitor-supplied x-real-ip is
  // ignored so the key cannot be rotated to skip the limit.
  assert.match(route, /x-forwarded-for/)
  assert.doesNotMatch(route, /headers\.get\('x-real-ip'\)/)
  // The visitor address is hashed before it is used as a key.
  assert.match(route, /createHash\('sha256'\)/)
  assert.match(route, /'Retry-After'/)
  assert.match(route, /status: 429/)
  // The visitor is told, in both languages, and the button counts down.
  assert.match(form, /retryAfterSeconds/)
  assert.match(form, /retryIn/)
  assert.match(form, /جرّب تاني بعد/)
  assert.match(form, /Try again in/)
  // No third party, no CAPTCHA, no extra table.
  assert.doesNotMatch(route, /recaptcha|hcaptcha|turnstile|cloudflare/i)
  assert.doesNotMatch(route, /from\('academy_signup/)
})

test('the sliding window limiter blocks the burst, then lets the visitor through', () => {
  const limiter = createRateLimiter(1, 20_000)
  const start = 1_000_000
  assert.equal(limiter.check('visitor', start).allowed, true)
  const blocked = limiter.check('visitor', start + 5_000)
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.retryAfterSeconds, 15)
  // A different address keeps its own budget.
  assert.equal(limiter.check('other', start + 5_000).allowed, true)
  // Once the window passes, the same address is served again.
  assert.equal(limiter.check('visitor', start + 20_001).allowed, true)
})

test('the hourly cap still stops a slow drip', () => {
  const limiter = createRateLimiter(8, 60 * 60_000)
  const start = 2_000_000
  for (let i = 0; i < 8; i += 1) {
    assert.equal(limiter.check('visitor', start + i * 30_000).allowed, true)
  }
  const blocked = limiter.check('visitor', start + 8 * 30_000)
  assert.equal(blocked.allowed, false)
  assert.ok(blocked.retryAfterSeconds > 0)
  assert.equal(limiter.check('visitor', start + 60 * 60_000).allowed, true)
})
