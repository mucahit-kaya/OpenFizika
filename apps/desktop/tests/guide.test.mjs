import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { preview } from '../build/tests/data/samples.js'
import { activities, examples, explanation, guide } from '../build/tests/guide.js'
import { locales } from '../build/tests/locale.js'
import { containTab } from '../build/tests/dialog.js'

const raw = readFileSync(new URL('../src/data/earth-40m.csv', import.meta.url), 'utf8')

test('guide focus wraps on Tab and on WebKitGTK Shift+Tab without trapping other keys', t => {
  const first = { focus() { document.activeElement = first } }
  const last = { focus() { document.activeElement = last } }
  globalThis.document = { activeElement: first }
  globalThis.HTMLDialogElement = class {
    querySelectorAll() { return [first, last] }
  }
  t.after(() => { delete globalThis.document; delete globalThis.HTMLDialogElement })
  let prevented = 0
  const event = { currentTarget: new HTMLDialogElement(), preventDefault() { prevented++ } }
  containTab({ ...event, key: 'Unidentified', code: 'Tab', shiftKey: true })
  assert.equal(document.activeElement, last)
  containTab({ ...event, key: 'Tab', shiftKey: false })
  assert.equal(document.activeElement, first)
  containTab({ ...event, key: 'Unidentified', code: 'KeyA', shiftKey: true })
  assert.equal(document.activeElement, first)
  assert.equal(prevented, 2)
})

function checkCopy(actual, reference) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(reference).sort())
  for (const [key, value] of Object.entries(actual)) {
    if (typeof reference[key] === 'string') {
      assert.ok(value.trim())
      assert.deepEqual(value.match(/\{[^}]+\}/g)?.sort(), reference[key].match(/\{[^}]+\}/g)?.sort())
    } else {
      checkCopy(value, reference[key])
    }
  }
}

test('every guide has the same activities, nonempty copy and example tokens', () => {
  assert.deepEqual(activities, ['where', 'half', 'scale'])
  assert.deepEqual(Object.keys(guide).sort(), [...locales].sort())
  for (const locale of locales) checkCopy(guide[locale], guide.en)
})

for (const locale of locales) {
  test(locale + ' explanations show each worked value with localized precision and one unit', () => {
    const local = s => locale === 'en' ? s : s.replace('.', ',')
    const readings = {
      where: ['2.856 s', '7.027 s'],
      half: ['10 m', '30 m', '30 m'],
      scale: ['10 m', '1.428 s', '14.01 m/s', '40 m', '2.856 s', '28.01 m/s'],
    }
    for (const id of activities) {
      const answer = explanation(locale, id)
      assert.doesNotMatch(answer, /[{}]|undefined/)
      const measured = answer.match(/\d+(?:[.,]\d+)?(?: (?:m\/s|s|m)(?!\p{L}))+/gu)
      assert.deepEqual(measured, readings[id].map(local))
    }
  })
}

const duration = (height, g) => Math.sqrt(2 * height / g)
const speed = (height, g) => Math.sqrt(2 * g * height)
function near(actual, expected, time = false) {
  const tolerance = time ? 1e-12 + 1e-12 * Math.abs(expected) : 1e-8 + 1e-9 * Math.abs(expected)
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' vs ' + expected)
}

test('fixed guide readings agree with independent release-from-rest references before formatting', () => {
  near(examples.earthTime, duration(40, 9.81), true)
  near(examples.moonTime, duration(40, 1.62), true)
  near(examples.shortTime, duration(10, 9.81), true)
  near(examples.shortSpeed, speed(10, 9.81))
  near(examples.earthSpeed, speed(40, 9.81))
})

test('Mars fits between Earth and the Moon, with the same half-time fractions', async () => {
  const p = preview(raw, () => 0)
  let frame = p.frame
  let previous = 0
  for (const [location, g] of [['earth', 9.81], ['mars', 3.71], ['moon', 1.62]]) {
    for (const height_m of [40, 20]) {
      const drop = await p.configure(frame, { location, height_m })
      near(drop.duration_s, duration(height_m, g), true)
      if (height_m === 40) {
        assert.ok(drop.duration_s > previous)
        previous = drop.duration_s
      }
      frame = await p.send(drop.frame, { type: 'seek', time_s: drop.duration_s / 2 })
      assert.equal(frame.contact, false)
      near(frame.snapshot.height_m, height_m === 40 ? 30 : 15)
      near(frame.snapshot.velocity_m_s, -speed(height_m, g) / 2)
    }
  }
})

test('quadrupling and ninefold scaling use unrounded times and incident speeds at every rate', async () => {
  let now = 0
  const p = preview(raw, () => now)
  let frame = p.frame
  async function trial(height_m, rate) {
    const drop = await p.configure(frame, { location: 'earth', height_m })
    frame = await p.send(drop.frame, { type: 'rate', rate })
    frame = await p.send(frame, { type: 'play' })
    now += 1000 * (duration(height_m, 9.81) + 0.1) / rate
    frame = await p.send(frame, { type: 'tick' })
    assert.ok(frame.contact && !frame.playing)
    near(frame.snapshot.time_s, duration(height_m, 9.81), true)
    near(frame.snapshot.velocity_m_s, -speed(height_m, 9.81))
    return frame.snapshot
  }
  for (const rate of [0.25, 0.5, 1, 2]) {
    for (const [low, high, factor] of [[10, 40, 2], [5, 45, 3]]) {
      const a = await trial(low, rate)
      const b = await trial(high, rate)
      near(b.time_s / a.time_s, factor, true)
      near(b.velocity_m_s / a.velocity_m_s, factor)
    }
  }
})
