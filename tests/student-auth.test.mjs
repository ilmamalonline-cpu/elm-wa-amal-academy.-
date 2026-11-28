import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canProvisionStudentAccount,
  internalAuthEmail,
  isLoginAllowedStatus,
  normalizeUsername,
  requiresGuardian,
  validateUsername,
} from '../lib/academy/student-auth.ts'

test('usernames are normalized and validated consistently', () => {
  assert.equal(normalizeUsername('  Ali.Hassan_1 '), 'ali.hassan_1')
  assert.equal(validateUsername('Ali.Hassan_1'), null)
  assert.equal(validateUsername('abc'), 'username')
  assert.equal(validateUsername('a'.repeat(25)), 'username')
  assert.equal(validateUsername('bad name'), 'username')
  assert.equal(validateUsername('-leading'), 'username')
  assert.equal(validateUsername('ali@x.com'), 'username')
})

test('guardian is required for children who may be under 13', () => {
  assert.equal(requiresGuardian(2020, 2026), true)
  assert.equal(requiresGuardian(2013, 2026), true)
  assert.equal(requiresGuardian(2012, 2026), false)
})

test('provisioning rules by age and actor', () => {
  assert.equal(canProvisionStudentAccount({ birthYear: 2018, hasLinkedGuardian: false, actor: 'admin' }, 2026), false)
  assert.equal(canProvisionStudentAccount({ birthYear: 2018, hasLinkedGuardian: true, actor: 'guardian' }, 2026), true)
  assert.equal(canProvisionStudentAccount({ birthYear: 2008, hasLinkedGuardian: false, actor: 'admin' }, 2026), true)
  assert.equal(canProvisionStudentAccount({ birthYear: 2008, hasLinkedGuardian: true, actor: 'student' }, 2026), false)
})

test('only active accounts may sign in and the internal email is never real', () => {
  assert.equal(isLoginAllowedStatus('active'), true)
  for (const s of ['pending', 'suspended', 'revoked']) assert.equal(isLoginAllowedStatus(s), false)
  assert.match(internalAuthEmail('11111111-1111-1111-1111-111111111111'), /@students\.elmwaamal\.invalid$/)
})
