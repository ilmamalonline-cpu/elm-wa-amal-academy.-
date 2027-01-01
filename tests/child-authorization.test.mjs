import test from 'node:test'
import assert from 'node:assert/strict'
import { install, loadRoute, post } from './helpers/route-harness.mjs'

// The three routes that act on a child with the service role. Each must decide
// from the caller's own session before the privileged client is used.
const ROUTES = [['student-invite', {}], ['student-recovery', {}], ['student-status', { action: 'suspend' }]]
const otherFamily = { id: 'c2', guardian_id: 'someone-else', display_name: 'Kid', birth_year: 2016 }

for (const [name, extra] of ROUTES) {
  for (const [label, setup, status] of [
    ['an anonymous caller', { user: null }, 401],
    ['a caller who cannot see the child', { user: { id: 'g1' }, child: null }, 403],
    ['a caller who sees the child but is neither its guardian nor an admin', { user: { id: 'g1' }, child: otherFamily }, 403],
  ]) {
    test(`${name} refuses ${label} without touching the service role`, async () => {
      const calls = install(setup)
      const { POST } = await loadRoute(name)
      const response = await POST(post({ childId: 'c2', ...extra }))
      assert.equal(response.status, status)
      assert.deepEqual(calls, [])
    })
  }
}
