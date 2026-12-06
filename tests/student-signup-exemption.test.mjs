import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')

test('the proposed exemption is limited to server-created student accounts', () => {
  const sql = read('supabase/migrations/20261206_student_signup_exemption.sql')
  assert.match(sql, /PROPOSED, NOT APPLIED/i)
  assert.match(sql, /new\.email like '%@students\.elmwaamal\.invalid'/)
  assert.match(sql, /raw_app_meta_data ->> 'academy_role'/)
  assert.match(sql, /ACADEMY_REGISTRATION_OWNER_ONLY/)
  assert.match(sql, /ACADEMY_REGISTRATION_CLOSED/)
  // The public gate must survive unchanged.
  assert.match(sql, /if v_mode = 'owner_only'[\s\S]*raise exception 'ACADEMY_REGISTRATION_OWNER_ONLY'/)
})

test('the invite route marks the accounts it creates so the exemption can recognise them', () => {
  const route = read('app/api/student-invite/route.ts')
  assert.match(route, /app_metadata: \{ academy_role: 'student' \}/)
  assert.match(route, /@students\.elmwaamal\.invalid|internalAuthEmail\(created\.user\.id\)/)
})
