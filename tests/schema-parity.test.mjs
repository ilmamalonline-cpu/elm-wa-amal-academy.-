import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const sql = readFileSync(resolve(root, 'supabase/migrations/20261207_repo_schema_parity.sql'), 'utf8')

test('the parity migration can build the two missing tables from scratch', () => {
  // The file declared itself PROPOSED until it was applied on 2026-12-08; the
  // assertion now pins the state it is actually in, and the structural
  // guarantees below are what the test exists for.
  assert.match(sql, /APPLIED to the preview project on 2026-12-08/)
  assert.doesNotMatch(sql, /PROPOSED, NOT APPLIED/)
  assert.match(sql, /create table if not exists public\.academy_guardians/)
  assert.match(sql, /create table if not exists public\.academy_children/)
  assert.match(sql, /guardian_id uuid not null references public\.academy_guardians\(id\) on delete cascade/)
  assert.match(sql, /id uuid primary key references auth\.users\(id\) on delete restrict/)
})

test('every policy it creates is guarded so a re-run is a no-op', () => {
  const created = sql.match(/create policy [a-z_]+ on public\.[a-z_]+/g) ?? []
  const guards = sql.match(/if not exists \(select 1 from pg_policies/g) ?? []
  assert.equal(created.length, 14)
  assert.equal(guards.length, created.length)
})

test('it never drops or alters an existing object', () => {
  assert.doesNotMatch(sql, /drop table/i)
  assert.doesNotMatch(sql, /alter table .* drop column/i)
  assert.doesNotMatch(sql, /truncate/i)
})
