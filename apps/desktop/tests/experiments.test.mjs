import assert from 'node:assert/strict'
import test from 'node:test'
import { experiments, runnable } from '../build/tests/experiments.js'
import { gravity, locations } from '../build/tests/locations.js'
import { pendulumParameters, pendulumDefaults, lengthControl, angleControl, validPendulumSample } from '../build/tests/pendulum.js'
import { scale } from '../build/tests/plot.js'

test('six localized experiments are launchable and unknown IDs stay inert', () => {
  const locales = ['tr', 'en', 'de']
  assert.deepEqual(locales.map(runnable('free-fall').title), ['Serbest düşüş', 'Free fall', 'Freier Fall'])
  const swing = runnable('simple-pendulum')
  assert.equal(swing, experiments[1])
  assert.equal(swing.status, 'runnable')
  assert.deepEqual(locales.map(swing.title), ['Basit sarkaç', 'Simple pendulum', 'Fadenpendel'])
  assert.deepEqual(swing.defaults, pendulumDefaults)
  assert.deepEqual(locales.map(runnable('projectile').title), ['Eğik atış', 'Projectile motion', 'Schräger Wurf'])
  assert.deepEqual(locales.map(runnable('spring').title), ['Yaylı sarkaç', 'Mass–spring system', 'Federpendel'])
  assert.deepEqual(locales.map(runnable('ramp').title), ['Eğik düzlem', 'Inclined plane', 'Schiefe Ebene'])
  assert.deepEqual(locales.map(runnable('circle').title), ['Düzgün çembersel hareket', 'Uniform circular motion', 'Gleichförmige Kreisbewegung'])
  for (const id of ['other', 'constructor', '']) assert.equal(runnable(id), undefined)
})

test('pendulum controls convert degrees once and enforce the UI range and length step', () => {
  assert.deepEqual(pendulumDefaults, { length_m: 1, initial_angle_rad: Math.PI / 6, location: 'earth' })
  assert.deepEqual(lengthControl, { min_m: 0.25, max_m: 2, step_m: 0.05 })
  assert.deepEqual(angleControl, { min_deg: -60, max_deg: 60 })
  assert.deepEqual(locations.map(id => gravity[id]), [9.81, 1.62, 3.71])
  for (const location of locations) {
    for (let n = 5; n <= 40; n++) {
      for (const angle of [-60, 0, 60]) {
        const p = pendulumParameters(n / 20, angle, location)
        assert.equal(p.initial_angle_rad, angle / 60 * (Math.PI / 3))
        assert.equal(p.location, location)
        assert.equal(p.length_m, n / 20)
      }
    }
  }
  for (const length of [-1, 0, 0.24, 0.26, 2.01, NaN, Infinity]) {
    assert.throws(() => pendulumParameters(length, 0, 'earth'), RangeError)
  }
  for (const angle of [-61, 61, 0.1, NaN, Infinity]) assert.throws(() => pendulumParameters(1, angle, 'moon'), RangeError)
  assert.throws(() => pendulumParameters(1, 0, 'venus'), RangeError)
})

test('pendulum samples require seconds, signed radians and signed radians per second', () => {
  const sample = { time_s: 0.5, angle_rad: -0.5, angular_velocity_rad_s: 1 }
  assert.ok(validPendulumSample(sample))
  assert.ok(validPendulumSample({ ...sample, angle_rad: 0, angular_velocity_rad_s: -1 }))
  for (const key of Object.keys(sample)) assert.ok(!validPendulumSample({ ...sample, [key]: Infinity }))
  assert.ok(!validPendulumSample({ ...sample, time_s: -1 }))
  assert.ok(!validPendulumSample({ time_s: 0, height_m: 40, velocity_m_s: 0 }))
  assert.ok(!validPendulumSample({ time_s: 0, angle_deg: 30, angular_velocity_rad_s: 0 }))
})

test('signed scales invert once, include zero and support moving time windows', () => {
  const time = scale([10, 14], 62, 274)
  assert.equal(time.position(12), 168)
  const y = scale([-1, 1], 106, 19)
  assert.deepEqual([1, 0, -1].map(y.position), [19, 62.5, 106])
  assert.deepEqual(y.ticks(2), [-1, 0, 1])
  assert.ok(scale([-3, 5], 0, 1).ticks(4).includes(0))
  for (const value of [-1, 0, 2]) {
    const constant = scale([value, value], 0, 100)
    assert.equal(constant.position(value), 50)
    assert.ok(constant.ticks(4).every(Number.isFinite))
  }
  for (const bad of [[1, -1], [0, Infinity], [NaN, 1]]) assert.throws(() => scale(bad, 0, 10), RangeError)
  assert.throws(() => time.position(NaN), RangeError)
})
