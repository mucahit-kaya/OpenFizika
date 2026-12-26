import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { locales } from '../build/tests/locale.js'
import { pendulumText } from '../build/tests/pendulumText.js'
import { pendulumParameters } from '../build/tests/pendulum.js'
import { activities, examples, exerciseFor, lessons } from '../build/tests/pendulumGuide.js'
import { readTable, sampler } from '../build/tests/data/pendulumPreview.js'

const table = readTable(readFileSync('src/data/pendulum.json', 'utf8'))
const model = (...args) => sampler(table, pendulumParameters(...args))

function compareCopy(actual, reference) {
  if (typeof reference === 'string') {
    assert.ok(actual.trim())
    const tokens = s => s.match(/\{[^}]+\}/g)?.sort() ?? []
    assert.deepEqual(tokens(actual), tokens(reference))
  } else {
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(reference).sort())
    for (const key of Object.keys(reference)) compareCopy(actual[key], reference[key])
  }
}

test('the three pendulum activities have complete translations and matching placeholders', () => {
  assert.deepEqual(activities, ['length', 'crossing', 'angle'])
  assert.deepEqual(Object.keys(lessons).sort(), [...locales].sort())
  for (const locale of locales) compareCopy(lessons[locale], lessons.en)
})

for (const locale of locales) {
  test(locale + ' uses the control names, signed readings, decimal punctuation and one unit', () => {
    const expected = {
      length: ['0.50 m', '2.00 m', '1.443 s', '2.886 s', '0.25 m', '1.00 m'],
      crossing: ['1.00 m', '0.510 s', '-1.6213 rad/s', '2.041 s', '1.256 s', '5.022 s'],
      angle: ['1.00 m', '2.010 s', '2.153 s'],
    }
    for (const id of activities) {
      const exercise = exerciseFor(locale, id)
      const content = Object.values(exercise).flat().join(' ')
      assert.doesNotMatch(content, /[{}]|undefined|NaN/)
      assert.equal(exercise.title, pendulumText[locale][id === 'angle' ? 'release' : id])
      assert.ok(content.includes(pendulumText[locale].period))
      const readings = content.match(/-?\d+[.,]\d+(?: (?:rad\/s|s|m)(?!\p{L}))+/gu)
      assert.deepEqual(readings, expected[id].map(s => locale === 'en' ? s : s.replace('.', ',')))
      if (locale !== 'en') assert.doesNotMatch(content, /\d\.\d/)
    }
  })
}

function near(value, expected, tolerance) {
  assert.ok(Number.isFinite(value) && Math.abs(value - expected) <= tolerance, value + ' vs ' + expected)
}

// Periods from independent quadrature of the energy integral, in seconds.
test('lesson keys and preview agree at independent first-crossing times', () => {
  for (const [location, g, length, angle, period, key] of [
    ['earth', 9.81, .5, 30, 1.44319779121216, 'short'],
    ['earth', 9.81, 2, 30, 2.88639558242432, 'long'],
    ['earth', 9.81, 1, 30, 2.04098988951913, 'earth'],
    ['moon', 1.62, 1, 30, 5.02247576441255, 'moon'],
    ['mars', 3.71, 1, 30, 3.31885594480813],
    ['earth', 9.81, 1, 10, 2.00989262729860, 'small'],
    ['earth', 9.81, 1, 60, 2.15287466688052, 'large'],
    ['earth', 9.81, 1, -60, 2.15287466688052, 'large'],
  ]) {
    const v = -2 * Math.sqrt(g / length) * Math.sin(angle * Math.PI / 360)
    if (key) near(examples[key], period, 1e-11 + 1e-12 * period)
    if (key === 'earth') near(examples.earthVelocity, v, 1e-12)
    const preview = model(length, angle, location)
    near(preview.period_s, period, 1e-10 + 1e-10 * period)
    const s = preview.sample(period / 4)
    assert.equal(s.time_s, period / 4)
    near(s.angle_rad, 0, 3e-5)
    near(s.angular_velocity_rad_s, v, 2e-4)
  }
})

test('transfer trials preserve the length ratio, crossing order, symmetry and equilibrium', () => {
  near(examples.long / examples.short, 2, 1e-12)
  const short = model(.25, 30, 'earth'), regular = model(1, 30, 'earth')
  near(regular.period_s / short.period_s, 2, 1e-12)
  const mars = model(1, 30, 'mars').period_s / 4
  assert.ok(examples.earth / 4 < mars && mars < examples.moon / 4)
  const positive = model(1, 60, 'earth'), negative = model(1, -60, 'earth')
  assert.equal(positive.period_s, negative.period_s)
  for (const t of [.1, examples.large / 4]) {
    const a = positive.sample(t), b = negative.sample(t)
    near(a.angle_rad, -b.angle_rad, 1e-12)
    near(a.angular_velocity_rad_s, -b.angular_velocity_rad_s, 1e-12)
  }
  const rest = model(1, 0, 'earth')
  assert.equal(rest.period_s, null)
  assert.deepEqual(rest.sample(21), { time_s: 21, angle_rad: 0, angular_velocity_rad_s: 0 })
  assert.throws(() => near(-examples.earthVelocity, -1.6212900967283164, 2e-4))
  assert.throws(() => near(2 * Math.PI / Math.sqrt(9.81), examples.large, 1e-10))
})
