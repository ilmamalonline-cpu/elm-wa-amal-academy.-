import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'

// Source-level guarantees. The project already tests its security rules this
// way (see tests/owner-bootstrap.test.mjs), because the behaviour lives in the
// database and in server-only modules that a unit test cannot boot.

const root = resolve(import.meta.dirname, '..')
const read = (rel) => readFileSync(resolve(root, rel), 'utf8')

function walk(dir) {
  const out = []
  for (const entry of readdirSync(resolve(root, dir))) {
    const rel = join(dir, entry)
    if (statSync(resolve(root, rel)).isDirectory()) out.push(...walk(rel))
    else if (/\.(ts|tsx)$/.test(entry)) out.push(rel)
  }
  return out
}

test('the owner address stays out of every Client Component', () => {
  const clientFiles = walk('components').filter((rel) => read(rel).includes("'use client'"))
  assert.ok(clientFiles.length > 0)
  for (const rel of clientFiles) {
    const source = read(rel)
    assert.doesNotMatch(source, /lib\/academy\/owner/, `${rel} imports the server-only owner module`)
    assert.doesNotMatch(source, /abdelrahmanbakri113@gmail\.com/, `${rel} carries the owner address`)
  }
})

test('administrator rights are never granted from the browser', () => {
  const clientFiles = walk('components').filter((rel) => read(rel).includes("'use client'"))
  for (const rel of clientFiles) {
    assert.doesNotMatch(read(rel), /from\('academy_admins'\)[^\n]*insert/, `${rel} inserts an administrator row`)
  }
  // The server keeps the only bootstrap, and it re-checks the verified identity.
  const portal = read('lib/auth/getPortal.ts')
  assert.match(portal, /ignoreDuplicates: true/)
  assert.match(portal, /user\.email_confirmed_at/)
})

test('public pages do not pay for a session lookup', () => {
  const proxy = read('proxy.ts')
  assert.match(proxy, /if \(!isAuthPath && !isDashboardPath\) return NextResponse\.next\(\{ request \}\)/)
  // and the early return comes before the Supabase client is created
  assert.ok(proxy.indexOf('if (!isAuthPath && !isDashboardPath)') < proxy.indexOf('createServerClient<Database>('))
})

test('the crawl surface is explicit', () => {
  assert.ok(existsSync(resolve(root, 'app/robots.ts')))
  assert.ok(existsSync(resolve(root, 'app/sitemap.ts')))
  const robots = read('app/robots.ts')
  for (const path of ['/dashboard', '/api/', '/student-activate', '/student-reset', '/teacher-invite']) {
    assert.ok(robots.includes(path), `robots.txt must disallow ${path}`)
  }
  for (const page of ['login', 'register', 'student-login', 'student-activate', 'student-reset', 'teacher-invite']) {
    assert.match(read(`app/${page}/page.tsx`), /robots: \{ index: false, follow: false \}/, `${page} must be noindex`)
  }
  for (const portal of ['guardian', 'student', 'teacher', 'admin']) {
    assert.match(read(`app/dashboard/${portal}/page.tsx`), /robots: \{ index: false, follow: false \}/, `${portal} must be noindex`)
  }
})

test('every route has a failure and a waiting state', () => {
  assert.ok(existsSync(resolve(root, 'app/error.tsx')))
  assert.ok(existsSync(resolve(root, 'app/dashboard/loading.tsx')))
  assert.ok(existsSync(resolve(root, 'app/not-found.tsx')))
})

test('the dead booking dictionary is gone', () => {
  assert.equal(existsSync(resolve(root, 'lib/i18n/dictionary.ts')), false)
})

test('feedback goes through one component', () => {
  const alert = read('components/ui/Alert.tsx')
  assert.match(alert, /role=\{tone === 'danger' \? 'alert' : 'status'\}/)
  for (const rel of ['components/dashboard/GuardianWorkspace.tsx', 'components/dashboard/TeacherWorkspace.tsx', 'components/dashboard/AdminWorkspace.tsx']) {
    assert.match(read(rel), /<Alert tone="danger">/, `${rel} should use the shared alert`)
  }
})

test('a save never blanks a workspace', () => {
  // The pattern: the initial read shows the skeleton, every later read is
  // quiet. Regression here is felt as the page flashing on every save.
  for (const rel of ['components/dashboard/GuardianWorkspace.tsx', 'components/dashboard/TeacherWorkspace.tsx', 'components/dashboard/AdminWorkspace.tsx']) {
    const source = read(rel)
    assert.match(source, /options\?: \{ quiet\?: boolean \}/, `${rel} must accept a quiet refresh`)
    assert.match(source, /await load\(\{ quiet: true \}\)/, `${rel} must refresh quietly after a save`)
    assert.match(source, /void load\(\) \}/, `${rel} must still do a loud first load`)
  }
})

test('no account identifier is shown as a label to a person', () => {
  const teacher = read('components/dashboard/TeacherWorkspace.tsx')
  const admin = read('components/dashboard/AdminWorkspace.tsx')
  assert.doesNotMatch(teacher, /'Account ID'/)
  // React keys and query filters may use the id; a rendered <code> block may not.
  assert.doesNotMatch(teacher, /<code[^>]*>\{[^}]*\.id\}/)
  assert.doesNotMatch(admin, /<code[^>]*>\{[^}]*\.id\}/)
  // and what replaced it is real data
  assert.match(teacher, /teacher\.time_zone/)
})

test('suspending a teacher asks once, in place', () => {
  const admin = read('components/dashboard/AdminWorkspace.tsx')
  assert.match(admin, /confirmTeacherId/)
  assert.match(admin, /Confirm suspension/)
  assert.match(admin, /تأكيد التعليق/)
})

test('the student username format hint is programmatically tied to its field', () => {
  const form = read('components/auth/StudentLoginForm.tsx')
  assert.match(form, /aria-describedby="student-username-hint"/)
  assert.match(form, /id="student-username-hint"/)
})

test('the public contact channel is one constant, used wherever it is offered', () => {
  const contact = read('lib/academy/contact.ts')
  assert.match(contact, /https:\/\/wa\.link\/lhspfv/)
  assert.match(contact, /\+20 112 181 2422/)
  for (const rel of ['app/page.tsx', 'app/register/page.tsx', 'app/login/page.tsx']) {
    assert.match(read(rel), /ACADEMY_WHATSAPP_URL/, `${rel} must use the shared contact constant`)
    assert.doesNotMatch(read(rel), /wa\.me\//, `${rel} must not hand-build a WhatsApp URL`)
  }
})

test('the landing page carries the approved promise and slogan', () => {
  const page = read('app/page.tsx')
  assert.match(page, /لتعليم القرآن الكريم/)
  assert.match(page, /البرنامج الرئيسي/)
  assert.match(page, /أكاديمية شاملة/)
})

test('the prices are two constants, shown without a checkout', () => {
  const pricing = read('lib/academy/pricing.ts')
  assert.match(pricing, /MONTHLY_PRICE_USD = 49/)
  assert.match(pricing, /MONTHLY_PRICE_EGP = 650/)
  assert.match(pricing, /SESSIONS_PER_MONTH = 8/)
  // The published plan is the same in both markets; only the price differs.
  assert.match(pricing, /SESSION_MINUTES_AR/)
  assert.match(pricing, /resolveMarket/)
  // shown where the decision is made, and the market decides which price
  assert.match(read('app/page.tsx'), /PriceSwitcher/)
  assert.match(read('app/page.tsx'), /resolveMarket\(marketParam, country\)/)
  assert.match(read('app/register/page.tsx'), /monthlyPriceText\(market, 'ar'\)/)
  assert.match(read('app/register/page.tsx'), /resolveMarket\(marketParam/)
  // the platform takes no payments, so nothing may look like one
  for (const rel of ['app/page.tsx', 'app/register/page.tsx']) {
    assert.doesNotMatch(read(rel), /(buy|checkout|pay now|ادفع الآن|شراء الآن)/i, `${rel} must not offer a payment action`)
  }
})
