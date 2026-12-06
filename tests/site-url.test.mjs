import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { LOCAL_SITE_ORIGIN, normalizeSiteOrigin, resolveSiteOrigin, requestSiteOrigin, configuredSiteOrigin } from '../lib/academy/site-url.ts'

const root = resolve(import.meta.dirname, '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')

test('a configured origin is reduced to its scheme, host and port', () => {
  assert.equal(normalizeSiteOrigin('https://academy.example.com/dashboard?x=1#top'), 'https://academy.example.com')
  assert.equal(normalizeSiteOrigin('  http://localhost:3000  '), 'http://localhost:3000')
  assert.equal(normalizeSiteOrigin('https://preview.example.com:8443'), 'https://preview.example.com:8443')
})

test('anything that is not an http origin is refused', () => {
  for (const value of ['', '   ', null, undefined, 'localhost:3000', 'javascript:alert(1)', 'ftp://example.com', 'not a url']) {
    assert.equal(normalizeSiteOrigin(value), null)
  }
})

test('the first usable candidate wins and localhost is the last resort', () => {
  assert.equal(resolveSiteOrigin([null, '', 'https://configured.example.com', 'https://browser.example.com']), 'https://configured.example.com')
  assert.equal(resolveSiteOrigin([undefined, 'https://browser.example.com']), 'https://browser.example.com')
  assert.equal(resolveSiteOrigin([]), LOCAL_SITE_ORIGIN)
})

test('the environment variable supplies the configured origin and is ignored when malformed', () => {
  const before = process.env.NEXT_PUBLIC_SITE_URL
  try {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://preview.example.com/'
    assert.equal(configuredSiteOrigin(), 'https://preview.example.com')
    process.env.NEXT_PUBLIC_SITE_URL = 'preview.example.com'
    assert.equal(configuredSiteOrigin(), null)
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
    else process.env.NEXT_PUBLIC_SITE_URL = before
  }
})

test('a server route prefers configuration, then the caller origin, then its own url', () => {
  const before = process.env.NEXT_PUBLIC_SITE_URL
  try {
    delete process.env.NEXT_PUBLIC_SITE_URL
    const request = new Request('https://internal-host.invalid/api/student-recovery', { headers: { origin: 'https://caller.example.com' } })
    assert.equal(requestSiteOrigin(request), 'https://caller.example.com')
    process.env.NEXT_PUBLIC_SITE_URL = 'https://configured.example.com'
    assert.equal(requestSiteOrigin(request), 'https://configured.example.com')
    assert.equal(requestSiteOrigin(new Request('https://only.example.com/api/student-recovery')), 'https://configured.example.com')
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
    else process.env.NEXT_PUBLIC_SITE_URL = before
  }
  assert.equal(requestSiteOrigin(new Request('https://only.example.com/api/student-recovery')), 'https://only.example.com')
})

test('links that leave the browser are built from the resolver, never from window.location.origin', () => {
  for (const path of ['components/auth/RegisterForm.tsx', 'components/auth/TeacherInviteForm.tsx', 'components/dashboard/AdminWorkspace.tsx']) {
    const source = read(path)
    assert.match(source, /browserSiteOrigin\(\)/, path)
    assert.doesNotMatch(source, /window\.location\.origin/, path)
  }
  for (const path of ['app/api/student-recovery/route.ts', 'app/api/student-invite/route.ts']) {
    const source = read(path)
    assert.match(source, /requestSiteOrigin\(request\)/, path)
    assert.doesNotMatch(source, /new URL\(request\.url\)\.origin/, path)
  }
})

test('the documented environment variable exists in the example file', () => {
  assert.match(read('.env.example'), /NEXT_PUBLIC_SITE_URL/)
})
