import test from 'node:test'
import assert from 'node:assert/strict'
import { USERNAME_PATTERN } from '../lib/academy/student-auth.ts'
import {
  INVITATION_TTL_DAYS,
  decideStudentInvite,
  invitationExpiresAt,
  invitationLink,
  suggestStudentUsername,
} from '../lib/academy/student-invite.ts'

const YEAR = 2026

test('under 13 cannot get a login without a linked guardian', () => {
  assert.deepEqual(
    decideStudentInvite({ actor: 'guardian', birthYear: 2019, hasLinkedGuardian: false, existingStatus: null, currentYear: YEAR }),
    { allowed: false, reason: 'guardian_required' },
  )
  assert.deepEqual(
    decideStudentInvite({ actor: 'guardian', birthYear: 2019, hasLinkedGuardian: true, existingStatus: null, currentYear: YEAR }),
    { allowed: true, mode: 'create' },
  )
})

test('13 and over may have a login without a guardian link', () => {
  assert.deepEqual(
    decideStudentInvite({ actor: 'guardian', birthYear: 2008, hasLinkedGuardian: false, existingStatus: null, currentYear: YEAR }),
    { allowed: true, mode: 'create' },
  )
  assert.deepEqual(
    decideStudentInvite({ actor: 'admin', birthYear: 2008, hasLinkedGuardian: false, existingStatus: null, currentYear: YEAR }),
    { allowed: true, mode: 'create' },
  )
})

test('a child whose 13th birthday may still be ahead is treated as under 13', () => {
  // Born in YEAR-13: could still be 12 today, so a guardian is required.
  assert.equal(
    decideStudentInvite({ actor: 'guardian', birthYear: YEAR - 13, hasLinkedGuardian: false, existingStatus: null, currentYear: YEAR }).allowed,
    false,
  )
  // Born in YEAR-14: definitely 13 or older.
  assert.equal(
    decideStudentInvite({ actor: 'guardian', birthYear: YEAR - 14, hasLinkedGuardian: false, existingStatus: null, currentYear: YEAR }).allowed,
    true,
  )
})

test('a pending login gets a fresh invitation, active or blocked logins do not', () => {
  assert.deepEqual(
    decideStudentInvite({ actor: 'guardian', birthYear: 2015, hasLinkedGuardian: true, existingStatus: 'pending', currentYear: YEAR }),
    { allowed: true, mode: 'reinvite' },
  )
  assert.deepEqual(
    decideStudentInvite({ actor: 'guardian', birthYear: 2015, hasLinkedGuardian: true, existingStatus: 'active', currentYear: YEAR }),
    { allowed: false, reason: 'already_active' },
  )
  assert.deepEqual(
    decideStudentInvite({ actor: 'guardian', birthYear: 2015, hasLinkedGuardian: true, existingStatus: 'suspended', currentYear: YEAR }),
    { allowed: false, reason: 'suspended' },
  )
})

test('suggested usernames always match the username rule', () => {
  for (const name of ['سارة أحمد', 'Sara Ahmed', '  Ali--Hassan  ', 'محمد', 'x', 'Abdelrahman Bakri Ibrahim']) {
    const suggested = suggestStudentUsername(name, '4821')
    assert.match(suggested, USERNAME_PATTERN, `suggestion for ${name}`)
    assert.ok(suggested.length <= 24)
    assert.ok(suggested.endsWith('.4821'))
  }
  assert.equal(suggestStudentUsername('سارة أحمد', '4821'), 'student.4821')
  assert.equal(suggestStudentUsername('Sara Ahmed', '4821'), 'sara.ahmed.4821')
})

test('invitation links carry the token in the fragment and expire in a week', () => {
  const now = new Date('2026-11-30T08:00:00Z')
  assert.equal(invitationExpiresAt(now).toISOString(), '2026-12-07T08:00:00.000Z')
  assert.equal(INVITATION_TTL_DAYS, 7)
  assert.equal(invitationLink('https://academy.example/', 'abc+/='), 'https://academy.example/student-activate#token=abc%2B%2F%3D')
  assert.doesNotMatch(invitationLink('https://academy.example', 'abc'), /\?token=/)
})

test('the student auth address stored at creation is the one the login route rebuilds', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const root = resolve(import.meta.dirname, '..')
  const invite = readFileSync(resolve(root, 'app/api/student-invite/route.ts'), 'utf8')
  const login = readFileSync(resolve(root, 'lib/academy/student-login.ts'), 'utf8')

  // Login derives the address from the auth user id.
  assert.match(login, /internalAuthEmail\(resolved\.authUserId\)/)

  // Creation writes a placeholder first, then replaces it with exactly the
  // address login will rebuild, so the two can never disagree.
  const placeholder = invite.indexOf('internalAuthEmail(crypto.randomUUID())')
  const replacement = invite.indexOf('internalAuthEmail(created.user.id)')
  assert.ok(placeholder > -1, 'creation uses a placeholder address')
  assert.ok(replacement > placeholder, 'the placeholder is replaced by the id-derived address')
  assert.match(invite, /updateUserById\(created\.user\.id/)
})
