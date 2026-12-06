import test from 'node:test'
import assert from 'node:assert/strict'
import { RECOVERY_TTL_MINUTES, decideStudentRecovery, recoveryExpiresAt, recoveryLink } from '../lib/academy/student-recovery.ts'

const YEAR = 2026
const base = { actor: 'guardian', birthYear: 2015, hasLinkedGuardian: true, currentYear: YEAR }

test('an active login can be reset by its guardian', () => {
  assert.deepEqual(decideStudentRecovery({ ...base, existingStatus: 'active' }), { allowed: true })
})

test('a child with no login, a pending login or a suspended login is refused', () => {
  assert.deepEqual(decideStudentRecovery({ ...base, existingStatus: null }), { allowed: false, reason: 'no_login' })
  assert.deepEqual(decideStudentRecovery({ ...base, existingStatus: 'pending' }), { allowed: false, reason: 'not_active' })
  assert.deepEqual(decideStudentRecovery({ ...base, existingStatus: 'suspended' }), { allowed: false, reason: 'not_active' })
  assert.deepEqual(decideStudentRecovery({ ...base, existingStatus: 'revoked' }), { allowed: false, reason: 'not_active' })
})

test('an under-13 child cannot be reset without a linked guardian', () => {
  assert.deepEqual(
    decideStudentRecovery({ ...base, birthYear: 2019, hasLinkedGuardian: false, existingStatus: 'active' }),
    { allowed: false, reason: 'guardian_required' },
  )
  assert.deepEqual(
    decideStudentRecovery({ ...base, birthYear: 2008, hasLinkedGuardian: false, existingStatus: 'active' }),
    { allowed: true },
  )
})

test('a reset link expires in an hour and carries the token in the fragment', () => {
  const now = new Date('2026-12-06T08:00:00Z')
  assert.equal(RECOVERY_TTL_MINUTES, 60)
  assert.equal(recoveryExpiresAt(now).toISOString(), '2026-12-06T09:00:00.000Z')
  assert.equal(recoveryLink('https://academy.example/', 'ab c'), 'https://academy.example/student-reset#token=ab%20c')
  assert.doesNotMatch(recoveryLink('https://academy.example', 'abc'), /\?token=/)
})
