import test from 'node:test'
import assert from 'node:assert/strict'
import { collectSummaryPages, orderForTeacher, pickForOverview, uniqueById } from '../lib/academy/lessons.ts'
import { deviceTimeZone } from '../lib/academy/time-zone.ts'

const NOW = Date.parse('2026-12-29T12:00:00Z')
const lesson = (id, days, outcome = null, status = 'scheduled') => ({
  id, status, outcome,
  starts_at: new Date(NOW + days * 86_400_000).toISOString(),
  ends_at: new Date(NOW + days * 86_400_000 + 3_600_000).toISOString(),
})
const history = Array.from({ length: 120 }, (_, i) => lesson(`p${i + 1}`, -(i + 1), 'attended_completed'))
const coming = [lesson('f2', 2), lesson('f1', 1)]

test('every page of the oldest-first summary function is read', async () => {
  const oldestFirst = [...history].reverse().concat([...coming].reverse())
  const offsets = []
  const result = await collectSummaryPages(async (offset) => {
    offsets.push(offset)
    return { data: oldestFirst.slice(offset, offset + 51), error: null }
  })
  assert.equal(result.data.length, 122)
  assert.deepEqual(offsets, [0, 50, 100])
  assert.equal(new Set(result.data.map((row) => row.id)).size, 122)
})

test('a failed page is reported rather than shown as a short history', async () => {
  const result = await collectSummaryPages(async (offset) => offset === 0
    ? { data: history.slice(0, 51), error: null }
    : { data: null, error: { message: 'down' } })
  assert.ok(result.error)
})

test('a cut-off overview keeps the next and the latest sessions', () => {
  const ids = pickForOverview([...history, ...coming], NOW, 12).map((row) => row.id)
  assert.equal(ids.length, 12)
  assert.deepEqual(ids.slice(0, 4), ['f1', 'f2', 'p1', 'p2'])
  const busy = Array.from({ length: 30 }, (_, i) => lesson(`f${i + 1}`, i + 1))
  const mixed = pickForOverview([...busy, ...history], NOW, 20).map((row) => row.id)
  assert.equal(mixed.filter((id) => id.startsWith('f')).length, 10)
  assert.equal(pickForOverview(busy, NOW, 20).length, 20)
})

test('a teacher sees unrecorded sessions first, then upcoming, then history', () => {
  const rows = [lesson('done', -1, 'absent'), lesson('next', 1), lesson('open', -3), lesson('cancelled', -2, null, 'cancelled')]
  assert.deepEqual(orderForTeacher(rows, NOW).map((row) => row.id), ['open', 'next', 'done', 'cancelled'])
  assert.equal(uniqueById([...rows, ...rows]).length, 4)
})

test('the teacher time zone comes from the device, with Cairo as the fallback', () => {
  assert.equal(deviceTimeZone(() => 'Asia/Riyadh'), 'Asia/Riyadh')
  assert.equal(deviceTimeZone(() => undefined), 'Africa/Cairo')
  assert.equal(deviceTimeZone(() => { throw new Error('unsupported') }), 'Africa/Cairo')
})
