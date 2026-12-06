import test from 'node:test'
import assert from 'node:assert/strict'
import { LIFT_BAN_DURATION, SUSPEND_BAN_DURATION, decideStatusChange } from '../lib/academy/student-status.ts'

const YEAR = 2026
const base = { actor: 'guardian', birthYear: 2015, hasLinkedGuardian: true, currentYear: YEAR }

test('an active login can be suspended and a suspended one reactivated', () => {
  assert.deepEqual(
    decideStatusChange({ ...base, currentStatus: 'active', action: 'suspend' }),
    { allowed: true, nextStatus: 'suspended', banDuration: SUSPEND_BAN_DURATION },
  )
  assert.deepEqual(
    decideStatusChange({ ...base, currentStatus: 'suspended', action: 'reactivate' }),
    { allowed: true, nextStatus: 'active', banDuration: LIFT_BAN_DURATION },
  )
  assert.equal(SUSPEND_BAN_DURATION, '876000h')
  assert.equal(LIFT_BAN_DURATION, 'none')
})

test('impossible transitions are refused', () => {
  assert.deepEqual(decideStatusChange({ ...base, currentStatus: 'suspended', action: 'suspend' }), { allowed: false, reason: 'already_suspended' })
  assert.deepEqual(decideStatusChange({ ...base, currentStatus: 'active', action: 'reactivate' }), { allowed: false, reason: 'not_suspended' })
  assert.deepEqual(decideStatusChange({ ...base, currentStatus: 'pending', action: 'reactivate' }), { allowed: false, reason: 'not_suspended' })
  assert.deepEqual(decideStatusChange({ ...base, currentStatus: 'revoked', action: 'suspend' }), { allowed: false, reason: 'revoked' })
  assert.deepEqual(decideStatusChange({ ...base, currentStatus: null, action: 'suspend' }), { allowed: false, reason: 'no_login' })
})

test('under 13 needs a linked guardian to change status', () => {
  assert.deepEqual(
    decideStatusChange({ ...base, birthYear: 2019, hasLinkedGuardian: false, currentStatus: 'active', action: 'suspend' }),
    { allowed: false, reason: 'guardian_required' },
  )
  assert.equal(
    decideStatusChange({ ...base, birthYear: 2008, hasLinkedGuardian: false, currentStatus: 'active', action: 'suspend' }).allowed,
    true,
  )
})
