import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { preview, readTable, sampler } from '../build/tests/data/pendulumPreview.js'
import { checkOpening, connect, version } from '../build/tests/pendulumPlayback.js'
import { peakSpeed, pendulumDefaults, pendulumParameters, signedDomain } from '../build/tests/pendulum.js'
import { serializeOpens } from '../build/tests/opens.js'
import { pendulumText } from '../build/tests/pendulumText.js'
import { messages } from '../build/tests/text.js'
import { scale } from '../build/tests/plot.js'

const raw = readFileSync('src/data/pendulum.json', 'utf8')
const table = readTable(raw)
const flush = () => new Promise(resolve => setImmediate(resolve))
const close = (actual, expected, tolerance) => assert.ok(Math.abs(actual - expected) <= tolerance,
  actual + ' differs from ' + expected)
const earth = pendulumDefaults

test('the 40 ms grid misses the crossing and even the analytic limit needs numerical headroom', () => {
  const peak = 1.6212900967283874
  const grid = 1.6212844383477107
  assert.ok(peak > peakSpeed(earth))
  assert.throws(() => scale([-grid, grid], 100, 0).position(-peak), RangeError)
  const axis = scale(signedDomain(peakSpeed(earth)), 100, 0)
  assert.ok(axis.position(-peak) < 100 && axis.position(peak) > 0)
  assert.equal(axis.position(0), 50)
  assert.equal(scale(signedDomain(0), 100, 0).position(0), 50)
  const small = scale(signedDomain(peakSpeed(pendulumParameters(2, 1, 'moon'))), 100, 0)
  for (const [locale, copy] of Object.entries(pendulumText)) {
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(pendulumText.en).sort())
    assert.ok(Object.values(copy).every(s => s.trim()))
    const labels = small.ticks(4).map(messages[locale].fineTick)
    assert.equal(new Set(labels).size, 5)
    assert.equal(labels[2], '0')
    assert.ok(labels[1].includes(locale === 'en' ? '.' : ','))
  }
})

test('the offline quarter table rejects wrong units, direction, shape and energy', () => {
  for (const corrupt of [
    t => t.pop(), t => t[1].samples.splice(5, 1), t => { t[30].period_s = 0 },
    t => { t[59].samples[45][0] += .1 }, t => { t[0].samples[128][1] *= -1 },
  ]) {
    const bad = structuredClone(table)
    corrupt(bad)
    assert.throws(() => readTable(JSON.stringify(bad)))
  }
})

test('signed quarter reflections, nonlinear periods, equilibrium and off-grid samples', () => {
  for (const [body, expected] of [['earth', 2.04098988951913], ['moon', 5.02247576441255], ['mars', 3.31885594480813]]) {
    const model = sampler(table, pendulumParameters(1, 30, body))
    close(model.period_s, expected, 1e-10)
    const rest = sampler(table, pendulumParameters(1, 0, body))
    assert.equal(rest.period_s, null)
    assert.deepEqual(rest.sample(1234), { time_s: 1234, angle_rad: 0, angular_velocity_rad_s: 0 })
    for (const degrees of [1, 30, 60]) for (const length of [.25, 2]) {
      const positive = sampler(table, pendulumParameters(length, degrees, body))
      const negative = sampler(table, pendulumParameters(length, -degrees, body))
      const T = positive.period_s
      assert.equal(negative.period_s, T)
      for (let i = 1; i <= 4; i++) {
        const seam = i * T / 4
        const at = positive.sample(seam)
        const before = positive.sample(seam - 1e-8), after = positive.sample(seam + 1e-8)
        close(before.angle_rad, after.angle_rad, 2e-7)
        close(before.angular_velocity_rad_s, after.angular_velocity_rad_s, 1e-6)
        const mirrored = negative.sample(seam)
        close(mirrored.angle_rad, -at.angle_rad, 1e-12)
        close(mirrored.angular_velocity_rad_s, -at.angular_velocity_rad_s, 1e-12)
        if (i % 2) {
          close(at.angle_rad, 0, 1e-12)
          assert.equal(Math.sign(at.angular_velocity_rad_s), i === 1 ? -1 : 1)
        } else {
          close(at.angle_rad, (i === 2 ? -1 : 1) * degrees * Math.PI / 180, 1e-12)
          close(at.angular_velocity_rad_s, 0, 1e-12)
        }
      }
    }
  }
  const sample = sampler(table, earth).sample(.1)
  close(sample.angle_rad, .499247399252, 3e-5)
  close(sample.angular_velocity_rad_s, -.483555348858, 2e-4)
  const moon = sampler(table, pendulumParameters(2, -60, 'moon'))
  close(moon.sample(moon.period_s/4).angular_velocity_rad_s, .9, 1e-7)
})

test('openings bind all rows, metadata, versions and release to the intended run', () => {
  const { initial } = preview(raw)
  checkOpening(initial, earth, true)
  for (const change of [
    o => { o.gravity_m_s2 = 1.62 }, o => { o.parameters.location = 'moon' },
    o => { o.period_s = String(o.period_s) }, o => { o.period_s = 2*Math.PI/Math.sqrt(9.81) },
    o => { o.period_s *= 1.01 }, o => { o.period_s = null }, o => { o.period_s = Infinity },
    o => { o.frame.snapshot.run_id = Number.MAX_SAFE_INTEGER + 1 }, o => { o.frame.playing = true },
    o => { o.frame.snapshot.angle_rad *= -1 }, o => { o.frame.rate = 0 },
    o => { o.window.version.run_id++ }, o => { o.window.version.generation++ },
    o => { o.window.start_s++ }, o => { o.window.samples.reverse() },
    o => { o.window.samples[23].time_s = NaN }, o => { o.window.samples[77].angular_velocity_rad_s *= -1 },
    o => { o.window.samples[1].angle_rad = 2 }, o => { o.window.samples[321].angular_velocity_rad_s = 1000 },
  ]) {
    const bad = structuredClone(initial)
    change(bad)
    assert.throws(() => checkOpening(bad, earth, true))
  }
})

function trial(wrap = api => api, frozen) {
  let now = 0
  const { initial, api } = preview(raw, () => now)
  const views = [], errors = []
  const channel = connect(initial, wrap(api), true, (v, clear) => views.push({ v, clear }), e => errors.push(e), frozen)
  return {
    api, initial, channel, views, errors, set(t) { now = t },
    get view() { return views.at(-1)?.v ?? initial },
    async send(type, args = {}) { channel.send({ type, ...args }); await flush() },
  }
}

test('reversed bottom velocity and stale, impossible or nonfinite replies never reach display', async () => {
  for (const mutate of [
    s => { s.angular_velocity_rad_s *= -1 }, s => { s.angle_rad = 2 }, s => { s.angular_velocity_rad_s = 1000 },
    s => { s.time_s += .01 }, s => { s.run_id++ }, s => { s.generation-- }, s => { s.sequence++ },
    s => { s.angular_velocity_rad_s = NaN },
  ]) {
    const t = trial(api => ({ ...api, async control(...args) {
      const f = structuredClone(await api.control(...args))
      mutate(f.snapshot)
      return f
    } }))
    await t.send('seek', { time_s: t.initial.period_s / 4 })
    await t.send('play')
    assert.equal(t.views.length, 0)
    assert.equal(t.errors.length, 1)
  }
  for (const stale of [0, -1]) {
    const t = trial(api => ({ ...api, async control(...args) {
      const f = structuredClone(await api.control(...args))
      f.snapshot.sequence = stale
      return f
    } }))
    await t.send('play')
    assert.equal(t.errors.length, 1)
  }
})

test('clock, paused step, overlapping batches, frozen drag, 100 cycles and range recovery', async () => {
  let held, batches = 0
  const t = trial(api => ({ ...api, window(...args) { batches++; return api.window(...args) } }), () => held)
  await t.send('play')
  t.set(.2)
  await t.send('rate', { rate: 2 })
  t.set(.5)
  await t.send('step')
  close(t.view.frame.snapshot.time_s, .9, 1e-12)
  assert.equal(t.view.frame.playing, false)
  await t.send('play')
  await t.send('seek', { time_s: 19.999 })
  assert.equal(t.view.frame.playing, false)
  held = t.view.window
  await t.send('seek', { time_s: 20 })
  assert.equal(t.view.window, held)
  assert.equal(batches, 0)
  held = undefined
  await t.send('play')
  t.set(.5005)
  await t.send('tick')
  close(t.view.frame.snapshot.time_s, 20.001, 1e-12)
  assert.equal(t.view.frame.playing, true)
  assert.equal(batches, 1)
  const p = t.initial.period_s
  await t.send('seek', { time_s: 100 * p })
  assert.equal(t.view.frame.snapshot.time_s, 100*p)
  assert.equal(t.view.window.samples.length, 801)
  await t.send('seek', { time_s: p / 4 })
  assert.equal(t.view.window.start_s, 0)
  close(t.view.frame.snapshot.angular_velocity_rad_s, -1.62129009673, 1e-7)
  await t.send('seek', { time_s: p * 1e6 - .01 })
  assert.ok(t.view.window.end_s / p <= 1e6 && t.view.window.end_s - t.view.window.start_s < 20)
  await t.send('step')
  assert.equal(t.errors.length, 1)
  assert.match(t.errors[0].message, /pendulum_range/)
  const fresh = trial()
  await fresh.send('step')
  assert.equal(fresh.view.frame.snapshot.time_s, .1)
})

test('a stale window fails atomically and reset during a delayed valid window hides the old frame', async () => {
  const bad = trial(api => ({ ...api, async window(...args) {
    const result = await api.window(...args)
    result.version.generation--
    return result
  } }))
  await bad.send('seek', { time_s: 32 })
  assert.equal(bad.errors.length, 1)
  assert.equal(bad.views.length, 0)
  const gate = Promise.withResolvers()
  const t = trial(api => ({ ...api, async window(...args) { await gate.promise; return api.window(...args) } }))
  t.channel.send({ type: 'seek', time_s: 32 })
  await flush()
  t.channel.send({ type: 'reset' })
  gate.resolve()
  await flush()
  assert.equal(t.views.length, 1)
  assert.equal(t.view.frame.snapshot.time_s, 0)
  assert.equal(t.view.window.start_s, 0)
  assert.equal(t.view.window.end_s, 20)
  assert.equal(t.views[0].clear, true)
})

test('rapid configuration merges intent, retains rate, and resets equilibrium without a period', async () => {
  let count = 0
  const t = trial(api => ({ ...api, configure(...args) { count++; return api.configure(...args) } }))
  await t.send('rate', { rate: .25 })
  await t.send('play')
  t.channel.configure(pendulumParameters(2, 30, 'moon'))
  t.channel.configure(pendulumParameters(2, -30, 'mars'))
  t.channel.configure(pendulumParameters(2, 0, 'earth'))
  await flush()
  assert.equal(count, 2)
  assert.equal(t.views.length, 3)
  assert.equal(t.view.frame.rate, .25)
  assert.equal(t.view.frame.playing, false)
  assert.equal(t.view.period_s, null)
  assert.equal(t.view.parameters.length_m, 2)
  const bad = structuredClone(t.view)
  const prior = structuredClone(t.view.frame)
  prior.snapshot.generation--
  checkOpening(bad, bad.parameters, true, prior)
  bad.window.samples[50].angle_rad = 1e-12
  assert.throws(() => checkOpening(bad, bad.parameters, true, prior))
  await t.send('step')
  assert.equal(t.view.frame.snapshot.time_s, .1)
  assert.equal(t.view.frame.snapshot.angle_rad, 0)
})

test('a disposed run cannot deliver success or failure to a remount reusing the numeric ID', async () => {
  for (const fails of [false, true]) {
    const gate = Promise.withResolvers()
    const old = trial(api => ({ ...api, async control(...args) { await gate.promise; return api.control(...args) } }))
    old.channel.send({ type: 'play' })
    old.channel.close()
    const current = trial()
    assert.equal(version(old.initial.frame.snapshot).run_id, current.initial.frame.snapshot.run_id)
    await current.send('step')
    if (fails) gate.reject(new Error('Late command'))
    else gate.resolve()
    await flush()
    assert.equal(old.views.length + old.errors.length, 0)
    assert.equal(current.view.frame.snapshot.time_s, .1)
  }
})

test('native opens are serialized across experiments and recover after failure', async () => {
  const open = serializeOpens(), gate = Promise.withResolvers(), order = []
  const first = open(async () => { order.push('drop'); await gate.promise })
  const second = open(async () => { order.push('swing'); throw new Error('Failure') })
  const last = open(async () => { order.push('retry'); return 3 })
  await flush()
  assert.deepEqual(order, ['drop'])
  gate.resolve()
  await first
  await assert.rejects(second, /Failure/)
  assert.equal(await last, 3)
  assert.deepEqual(order, ['drop', 'swing', 'retry'])
})

test('zero restores the last accepted signed release, even at a moving zero crossing', async () => {
  const t = trial()
  for (const degrees of [-60, 1, 60, -1]) {
    t.channel.configure(pendulumParameters(1, degrees, 'earth'))
    await flush()
    await t.send('seek', { time_s: t.view.period_s / 4 })
    close(t.view.frame.snapshot.angle_rad, 0, 1e-12)
    for (const location of ['earth', 'moon']) {
      t.channel.configure(pendulumParameters(2, 0, location))
      await flush()
      await t.send('step')
      assert.equal(t.channel.restoreDegrees, degrees)
    }
    const restored = pendulumParameters(2, t.channel.restoreDegrees, 'moon')
    t.channel.configure(restored)
    await flush()
    assert.deepEqual(t.view.parameters, restored)
    assert.equal(t.view.frame.snapshot.time_s, 0)
  }
  assert.deepEqual(t.errors, [])
  assert.equal(trial().channel.restoreDegrees, 30)
})

test('superseded and rejected configurations cannot change the remembered release', async () => {
  const gate = Promise.withResolvers()
  const t = trial(api => ({ ...api, async configure(...args) {
    await gate.promise
    const next = await api.configure(...args)
    if (args[1].length_m === 2) next.frame.snapshot.angle_rad = 7
    return next
  } }))
  t.channel.configure(pendulumParameters(1, -60, 'earth'))
  t.channel.configure(pendulumParameters(1, 0, 'earth'))
  assert.equal(t.channel.restoreDegrees, 30)
  gate.resolve()
  await flush()
  assert.equal(t.view.period_s, null)
  assert.equal(t.channel.restoreDegrees, 30)
  t.channel.configure(pendulumParameters(2, 10, 'earth'))
  await flush()
  assert.equal(t.errors.length, 1)
  assert.equal(t.channel.restoreDegrees, 30)
})

for (const delayed of ['play', 'tick', 'window']) {
  test('one guide pause waits behind a delayed ' + delayed + ' and preserves the accepted window', async () => {
    const gate = Promise.withResolvers(), commands = []
    const t = trial(api => ({
      ...api,
      async control(v, action) {
        commands.push(action.type)
        const reply = await api.control(v, action)
        if (action.type === delayed) await gate.promise
        return reply
      },
      async window(...args) {
        const reply = await api.window(...args)
        await gate.promise
        return reply
      },
    }))
    assert.equal(t.channel.pause(), false)
    assert.deepEqual(commands, [])
    await t.send('play')
    if (delayed !== 'play') {
      t.set(delayed === 'window' ? 20.25 : .25)
      await t.send('tick')
    }
    const before = t.view
    assert.equal(t.channel.pause(), true)
    assert.equal(t.channel.pause(), false)
    assert.equal(t.view, before)
    gate.resolve()
    await flush()
    assert.equal(t.channel.pause(), false)
    assert.deepEqual(commands, delayed === 'play' ? ['play', 'pause'] : ['play', 'tick', 'pause'])
    assert.notEqual(t.view.frame, before.frame)
    assert.equal(t.view.frame.playing, false)
    assert.equal(t.view.frame.snapshot.time_s, delayed === 'play' ? 0 : delayed === 'window' ? 20.25 : .25)
    if (delayed === 'window') assert.equal(t.view.window.start_s, 10)
    else assert.equal(t.view.window, before.window)
    assert.deepEqual(t.errors, [])
  })
}

test('a failed or disposed guide pause cannot publish a successful pause', async () => {
  for (const dispose of [false, true]) {
    const gate = Promise.withResolvers()
    const t = trial(api => ({ ...api, async control(v, action) {
      if (action.type === 'pause') await gate.promise
      return api.control(v, action)
    } }))
    await t.send('play')
    assert.equal(t.channel.pause(), true)
    if (dispose) {
      t.channel.close()
      gate.resolve()
    } else gate.reject(new Error('Pause failed'))
    await flush()
    assert.equal(t.errors.length, dispose ? 0 : 1)
    assert.equal(t.views.length, 1)
    assert.equal(t.view.frame.playing, true)
    assert.equal(t.channel.pause(), false)
  }
})
