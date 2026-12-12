import test from 'node:test'
import assert from 'node:assert/strict'
import { createRateLimiter } from '../lib/academy/rate-limit.ts'
import { activateStudentAccount, studentLogin } from '../lib/academy/student-login.ts'

const ID = '11111111-1111-1111-1111-111111111111'
function deps(over = {}) {
  const calls = []
  return {
    calls,
    limiter: createRateLimiter(5, 60000),
    async resolveUsername(u) { return u === 'ali.hassan' ? { authUserId: ID, status: 'active' } : u === 'pending.kid' ? { authUserId: ID, status: 'pending' } : u === 'banned.kid' ? { authUserId: ID, status: 'suspended' } : null },
    async signInWithPassword(email, pw) { calls.push(email); return email.includes(ID) && pw === 'correct-horse-1' },
    ...over,
  }
}

test('valid username and password signs in', async () => {
  assert.deepEqual(await studentLogin({ username: ' Ali.Hassan ', password: 'correct-horse-1', clientKey: 'a' }, deps()), { ok: true })
})

test('unknown, wrong-password, pending and suspended give the identical response', async () => {
  const cases = [['nobody.here', 'x'], ['ali.hassan', 'wrong'], ['pending.kid', 'correct-horse-1'], ['banned.kid', 'correct-horse-1'], ['bad name!', 'x']]
  const results = []
  for (const [username, password] of cases) results.push(await studentLogin({ username, password, clientKey: 'b' + username }, deps()))
  for (const r of results) assert.deepEqual(r, results[0])
  assert.equal(results[0].status, 401)
})

test('inactive accounts never reach a real sign-in', async () => {
  const d = deps()
  await studentLogin({ username: 'banned.kid', password: 'correct-horse-1', clientKey: 'c' }, d)
  assert.ok(d.calls.every((e) => e.includes('00000000-0000')))
})

test('brute force is rate limited per username and per client', async () => {
  const d = deps()
  let last
  for (let i = 0; i < 6; i++) last = await studentLogin({ username: 'ali.hassan', password: 'bad', clientKey: 'ip' + i }, d)
  assert.equal(last.status, 429)
  const d2 = deps()
  for (let i = 0; i < 6; i++) last = await studentLogin({ username: 'user' + 'abcd'[i % 4] + i, password: 'bad', clientKey: 'same' }, d2)
  assert.equal(last.status, 429)
})

test('activation: valid flow, bad token, weak password, retry safety', async () => {
  const mk = (over = {}) => ({
    limiter: createRateLimiter(5, 60000), hash: async (t) => 'h:' + t,
    peekInvitation: async (h) => (h === 'h:' + 'a'.repeat(30) ? { authUserId: ID } : null),
    setPassword: async () => true, completeActivation: async () => true, ...over,
  })
  const token = 'a'.repeat(30)
  assert.deepEqual(await activateStudentAccount({ token, password: 'long-enough-pw', clientKey: 'x' }, mk()), { ok: true })
  assert.equal((await activateStudentAccount({ token: 'b'.repeat(30), password: 'long-enough-pw', clientKey: 'x' }, mk())).status, 400)
  assert.equal((await activateStudentAccount({ token, password: 'short', clientKey: 'x' }, mk())).status, 400)
  let completed = 0
  const r = await activateStudentAccount({ token, password: 'long-enough-pw', clientKey: 'x' }, mk({ setPassword: async () => false, completeActivation: async () => { completed++; return true } }))
  assert.equal(r.status, 500)
  assert.equal(completed, 0)
})
