import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Source checks only: they do not execute SQL.
const dir = resolve(import.meta.dirname, '../supabase/migrations')
const files = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort()
const sqlOf = (name) => readFileSync(resolve(dir, name), 'utf8').replace(/--.*$/gm, '')

test('no migration references a table that an earlier file has not created', () => {
  const created = new Set()
  for (const file of files) {
    const sql = sqlOf(file)
    for (const match of sql.matchAll(/create table (?:if not exists )?((?:public|private)\.\w+)/g)) created.add(match[1])
    for (const match of sql.matchAll(/references ((?:public|private)\.\w+)/g)) assert.ok(created.has(match[1]), `${file} references ${match[1]} too early`)
  }
})

test('the newest practice-date guard uses the same calendar as the app', () => {
  const all = files.map(sqlOf).join('\n')
  const latest = all.split('function public.academy_practice_entries_check_date').at(-1).split('$$;')[0]
  assert.match(latest, /now\(\) at time zone 'Africa\/Cairo'/)
  const app = readFileSync(resolve(import.meta.dirname, '../components/dashboard/GuardianWorkspace.tsx'), 'utf8')
  assert.match(app, /timeZone: 'Africa\/Cairo'/)
})

test('the new migrations are not destructive', () => {
  for (const file of files.filter((name) => name.startsWith('20261115') || name.startsWith('20261229'))) {
    assert.doesNotMatch(sqlOf(file), /\bdrop\s+(table|column|schema|policy|trigger)\b|\bdelete\s+from\b|\btruncate\s+table\b|\bupdate\s+public\./i, file)
  }
})
