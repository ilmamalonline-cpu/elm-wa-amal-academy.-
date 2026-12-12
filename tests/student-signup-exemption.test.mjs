import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')

test('the exemption only lets through addresses the server reserved in advance', () => {
  const sql = read('supabase/migrations/20261206_student_signup_exemption.sql')
  assert.match(sql, /create table if not exists private\.student_signup_allowlist/)
  assert.match(sql, /delete from private\.student_signup_allowlist where email = lower\(new\.email\)/)
  assert.match(sql, /if found then\s*\n\s*return new;/)
  assert.match(sql, /revoke all on function public\.academy_reserve_student_address\(text\) from public, anon, authenticated/)
  assert.match(sql, /grant execute on function public\.academy_reserve_student_address\(text\) to service_role/)
  // The public gate itself must survive untouched.
  assert.match(sql, /if v_mode = 'owner_only'[\s\S]*raise exception 'ACADEMY_REGISTRATION_OWNER_ONLY'/)
  assert.match(sql, /raise exception 'ACADEMY_REGISTRATION_CLOSED'/)
})

test('the invite route reserves the address before creating the user', () => {
  const route = read('app/api/student-invite/route.ts')
  const reserve = route.indexOf('academy_reserve_student_address')
  const create = route.indexOf('service.auth.admin.createUser')
  assert.ok(reserve > -1, 'the route reserves an address')
  assert.ok(create > reserve, 'the reservation happens before the create')
  assert.match(route, /email: reservedAddress/)
})
