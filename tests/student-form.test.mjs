import test from 'node:test'
import assert from 'node:assert/strict'
import { isStudentAuthEmail, internalAuthEmail, MIN_STUDENT_PASSWORD_LENGTH } from '../lib/academy/student-auth.ts'
import {
  checkActivationPassword,
  retryAfterMessage,
  studentActivationErrorMessage,
  studentLoginErrorMessage,
} from '../lib/academy/student-form.ts'

const ID = '22222222-2222-2222-2222-222222222222'

test('activation password must be long enough and typed twice', () => {
  assert.deepEqual(checkActivationPassword('short', 'short'), { ok: false, reason: 'too_short' })
  assert.deepEqual(checkActivationPassword('correct-horse-1', 'correct-horse-2'), { ok: false, reason: 'mismatch' })
  assert.deepEqual(checkActivationPassword('x'.repeat(129), 'x'.repeat(129)), { ok: false, reason: 'too_long' })
  assert.deepEqual(checkActivationPassword('correct-horse-1', 'correct-horse-1'), { ok: true })
  assert.equal(MIN_STUDENT_PASSWORD_LENGTH, 10)
})

test('every failed student sign-in shows the same message, never a hint', () => {
  const ar = [401, 400].map((status) => studentLoginErrorMessage({ status }, 'ar'))
  const en = [401, 400].map((status) => studentLoginErrorMessage({ status }, 'en'))
  assert.equal(new Set(ar).size, 1)
  assert.equal(new Set(en).size, 1)
  assert.match(en[0], /Invalid username or password/)
})

test('rate limiting shows a wait instead of a credential error', () => {
  assert.match(studentLoginErrorMessage({ status: 429, retryAfterSeconds: 90 }, 'en'), /2 minutes/)
  assert.match(studentLoginErrorMessage({ status: 429, retryAfterSeconds: 20 }, 'en'), /1 minute/)
  assert.match(studentActivationErrorMessage({ status: 429, retryAfterSeconds: 600 }, 'ar'), /10 دقيقة/)
  assert.match(retryAfterMessage(30, 'ar'), /1 دقيقة/)
})

test('activation errors separate a bad link from a bad password', () => {
  assert.match(studentActivationErrorMessage({ status: 400, code: 'Invalid or expired invitation.' }, 'en'), /invalid or has expired/)
  assert.match(studentActivationErrorMessage({ status: 400, code: 'Password must be at least 10 characters and at most 72 bytes.' }, 'en'), /10 to 72/)
  assert.match(studentActivationErrorMessage({ status: 500 }, 'en'), /Try again/)
})

test('only the reserved student address routes to the student portal', () => {
  assert.equal(isStudentAuthEmail(internalAuthEmail(ID)), true)
  assert.equal(isStudentAuthEmail(`  STUDENT-${ID}@students.elmwaamal.invalid `), true)
  assert.equal(isStudentAuthEmail('owner@example.com'), false)
  assert.equal(isStudentAuthEmail('someone@students.elmwaamal.invalid.example.com'), false)
  assert.equal(isStudentAuthEmail(null), false)
  assert.equal(isStudentAuthEmail(undefined), false)
})
