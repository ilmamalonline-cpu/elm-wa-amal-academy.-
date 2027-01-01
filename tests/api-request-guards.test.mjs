import test from 'node:test'
import assert from 'node:assert/strict'
import { install, loadRoute, post } from './helpers/route-harness.mjs'
import { isForeignBrowserRequest } from '../lib/academy/api-request.ts'

const ROUTES = ['signup', 'student-login', 'student-activate', 'student-reset', 'student-invite', 'student-recovery', 'student-status']
const request = (headers) => new Request('https://academy.test/api/x', { method: 'POST', headers })

test('browser provenance decides which POSTs are foreign', () => {
  assert.equal(isForeignBrowserRequest(request({ 'sec-fetch-site': 'same-origin' })), false)
  assert.equal(isForeignBrowserRequest(request({ 'sec-fetch-site': 'cross-site' })), true)
  assert.equal(isForeignBrowserRequest(request({ 'sec-fetch-site': 'same-site' })), true)
  assert.equal(isForeignBrowserRequest(request({ origin: 'https://academy.test', host: 'academy.test' })), false)
  assert.equal(isForeignBrowserRequest(request({ origin: 'https://evil.test', host: 'academy.test' })), true)
  assert.equal(isForeignBrowserRequest(request({ origin: 'null', host: 'academy.test' })), true)
  assert.equal(isForeignBrowserRequest(request({})), false)
})

for (const name of ROUTES) {
  test(`${name}: a cross-site POST is refused before anything happens`, async () => {
    const calls = install({ user: { id: 'g1' }, child: { id: 'c1', guardian_id: 'g1', display_name: 'Kid', birth_year: 2016 } })
    const { POST } = await loadRoute(name)
    const response = await POST(post({ username: 'kid.one', password: 'x'.repeat(12), childId: 'c1' }, { 'sec-fetch-site': 'cross-site' }))
    assert.equal(response.status, 403)
    assert.deepEqual(calls, [])
  })

  test(`${name}: a JSON body that is not an object is a client error, not a crash`, async () => {
    for (const body of ['null', '[]', '"text"', '{bad']) {
      install({ user: { id: 'g1' } })
      const { POST } = await loadRoute(name)
      const response = await POST(post(body))
      assert.ok(response.status >= 400 && response.status < 500, `${body} → ${response.status}`)
    }
  })
}
