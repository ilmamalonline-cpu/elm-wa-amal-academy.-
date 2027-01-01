import test from 'node:test'
import assert from 'node:assert/strict'
import { install, loadRoute, post } from './helpers/route-harness.mjs'
import { isPasswordTooLong } from '../lib/academy/student-auth.ts'
import { checkActivationPassword } from '../lib/academy/student-form.ts'

const arabic = 'م'.repeat(37) // 37 letters, 74 bytes

test('the limit is counted in bytes, as Supabase Auth counts it', () => {
  assert.equal(isPasswordTooLong('x'.repeat(72)), false)
  assert.equal(isPasswordTooLong('x'.repeat(73)), true)
  assert.equal(isPasswordTooLong('م'.repeat(36)), false)
  assert.equal(isPasswordTooLong(arabic), true)
  assert.deepEqual(checkActivationPassword(arabic, arabic), { ok: false, reason: 'too_long' })
})

for (const [name, body] of [
  ['signup', { name: 'P', email: 'p@example.com', password: arabic, consent: true, elapsedMs: 9000 }],
  ['student-activate', { token: 'a'.repeat(48), password: arabic }],
  ['student-reset', { token: 'a'.repeat(48), password: arabic }],
]) {
  test(`${name} refuses an over-long password before calling Supabase`, async () => {
    const calls = install()
    const { POST } = await loadRoute(name)
    const response = await POST(post(body))
    assert.equal(response.status, 400)
    assert.deepEqual(calls, [])
  })
}
