import test from 'node:test'
import assert from 'node:assert/strict'
import { install, loadRoute, post } from './helpers/route-harness.mjs'

const user = { id: 'g1' }
const child = { id: 'c1', guardian_id: 'g1', display_name: 'Kid', birth_year: 2016 }
const change = async (action, setup) => {
  const calls = install({ user, child, ...setup })
  const { POST } = await loadRoute('student-status')
  const response = await POST(post({ childId: 'c1', action }))
  return { calls, status: response.status, body: await response.json() }
}

test('a failed ban is reported, and suspending again applies it', async () => {
  const first = await change('suspend', { loginStatus: 'active', banError: { message: 'down' } })
  assert.equal(first.body.sessionsRevoked, false)
  const retry = await change('suspend', { loginStatus: 'suspended' })
  assert.equal(retry.status, 200)
  assert.equal(retry.body.sessionsRevoked, true)
  assert.ok(retry.calls.includes('ban:876000h'))
  assert.ok(!retry.calls.includes('academy_set_student_status'), 'the status is not rewritten')
})

test('reactivating an already active login lifts a ban left in place', async () => {
  const retry = await change('reactivate', { loginStatus: 'active' })
  assert.equal(retry.status, 200)
  assert.ok(retry.calls.includes('ban:none'))
})

test('a pending login is never unbanned through the retry path', async () => {
  const result = await change('reactivate', { loginStatus: 'pending' })
  assert.equal(result.status, 409)
  assert.ok(!result.calls.some((call) => call.startsWith('ban:')))
})

test('a retry that fails again says so', async () => {
  const result = await change('suspend', { loginStatus: 'suspended', banError: { message: 'down' } })
  assert.equal(result.status, 502)
})
