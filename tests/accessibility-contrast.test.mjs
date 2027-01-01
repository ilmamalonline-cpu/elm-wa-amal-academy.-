import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(import.meta.dirname, '../app/globals.css'), 'utf8')
const token = (name) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))[1]
const luminance = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
const WHITE = '#ffffff'

test('gold text reaches 4.5:1 on every light surface it sits on', () => {
  for (const surface of [WHITE, token('gold-100'), token('parchment'), token('parchment-dim')]) {
    assert.ok(ratio(token('gold-700'), surface) >= 4.5, `gold-700 on ${surface}`)
  }
})

test('control borders and the focus ring reach 3:1', () => {
  assert.ok(ratio(token('control-border'), WHITE) >= 3)
  for (const surface of [WHITE, token('parchment'), token('sidr-900')]) assert.ok(ratio(token('focus-ring'), surface) >= 3, `focus ring on ${surface}`)
})
