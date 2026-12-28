import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFile(resolve(root, path), 'utf8')

test('privacy and terms pages render the shared legal documents', async () => {
  const legal = await read('lib/academy/legal.ts')
  for (const phrase of ['Supabase', 'Vercel', 'Zoom', '49']) {
    assert.match(legal, new RegExp(phrase))
  }
  // Honest about what we cannot claim: no compliance badge for a law we never verified.
  assert.doesNotMatch(legal, /GDPR|CCPA|متوافق مع|compliant/i)
  const privacy = await read('app/privacy/page.tsx')
  const terms = await read('app/terms/page.tsx')
  assert.match(privacy, /privacy\[locale\]/)
  assert.match(terms, /terms\[locale\]/)
  assert.match(privacy, /generateMetadata/)
  assert.match(terms, /generateMetadata/)
})

test('the consent step links to both legal pages', async () => {
  const register = await read('components/auth/RegisterForm.tsx')
  const home = await read('app/page.tsx')
  assert.match(register, /href="\/privacy"/)
  assert.match(register, /href="\/terms"/)
  assert.match(home, /href="\/privacy"/)
  assert.match(home, /href="\/terms"/)
})

test('the sign-up form keeps a honeypot and a minimum fill time', async () => {
  const register = await read('components/auth/RegisterForm.tsx')
  assert.match(register, /guardian-website/)
  assert.match(register, /aria-hidden="true"/)
  assert.match(register, /MIN_FILL_MS/)
  assert.match(register, /tabIndex=\{-1\}/)
})

test('metadata follows the chosen locale and ships a share image', async () => {
  const layout = await read('app/layout.tsx')
  assert.match(layout, /export async function generateMetadata/)
  assert.match(layout, /await getLocale\(\)/)
  assert.match(layout, /locale: ar \? 'ar_EG' : 'en_US'/)
  assert.match(layout, /academy-1200x630\.png/)
  const image = await stat(resolve(root, 'public/og/academy-1200x630.png'))
  assert.ok(image.size > 20000, 'share image should be a real file')
})
