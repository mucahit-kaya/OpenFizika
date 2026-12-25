import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { accepts, checkOpening, controls, rangeTime } from '../build/tests/playback.js'
import { preview } from '../build/tests/data/samples.js'

const raw = readFileSync(new URL('../src/data/earth-40m.csv', import.meta.url), 'utf8')
const end = 2.855686245854129
const action = type => ({ type })
const seek = time_s => ({ type: 'seek', time_s })

test('only trusted interval changes establish a generation, ordinary sequences can skip', () => {
  const v = { run_id: 1, generation: 4, sequence: 10 }
  const tick = action('tick')
  assert.ok(accepts(v, { ...v, sequence: 14 }, tick))
  for (const change of [{}, { sequence: 9 }, { sequence: 2 ** 53 }, { sequence: 10.1 },
    { run_id: 2, sequence: 11 }, { generation: 3, sequence: 300 }, { generation: 5, sequence: 0 }]) {
    assert.ok(!accepts(v, { ...v, ...change }, tick))
  }
  for (const type of ['reset', 'seek', 'replay']) {
    assert.ok(accepts(v, { ...v, generation: 5, sequence: 0 }, action(type)))
    assert.ok(!accepts(v, { ...v, generation: 5, sequence: 1 }, action(type)))
    assert.ok(!accepts(v, { ...v, generation: 6, sequence: 0 }, action(type)))
  }
})

test('preview interpolates before contact, preserves signs and seeks silently', async () => {
  const p = preview(raw)
  checkOpening(p)
  assert.equal(p.trajectory.length, 288)
  const one = await p.send(p.frame, seek(1))
  assert.equal(one.snapshot.height_m, 35.095)
  assert.equal(one.snapshot.velocity_m_s, -9.81)
  const half = await p.send(one, seek(end / 2))
  assert.equal(half.snapshot.height_m, 30)
  const near = await p.send(half, seek(2.854))
  assert.equal(near.snapshot.time_s, 2.854)
  assert.ok(near.snapshot.height_m > 0 && near.snapshot.height_m < 0.05)
  assert.ok(near.snapshot.velocity_m_s < 0 && !near.contact)
  const silent = await p.send(near, seek(end))
  assert.equal(silent.snapshot.height_m, 0)
  assert.ok(!silent.playing && !silent.contact)
  const reverse = await p.send(silent, seek(1))
  assert.equal(reverse.snapshot.time_s, 1)
  assert.throws(() => checkOpening({ ...p, trajectory: p.trajectory.map(s =>
    s.time_s === 1 ? { ...s, velocity_m_s: 9.81 } : s) }))
})

test('preview clock uses the preceding rate and stops exactly once', async () => {
  let ms = 0
  const p = preview(raw, () => ms)
  let frame = await p.send(p.frame, action('play'))
  ms = 500
  frame = await p.send(frame, { type: 'rate', rate: 2 })
  ms = 750
  frame = await p.send(frame, action('pause'))
  assert.equal(frame.snapshot.time_s, 1)
  frame = await p.send(frame, action('reset'))
  for (let i = 1; i <= 30; i++) {
    frame = await p.send(frame, action('step'))
    assert.equal(frame.contact, i === 29)
    if (i >= 29) assert.equal(frame.snapshot.time_s, end)
  }
  frame = await p.send(frame, action('replay'))
  assert.ok(frame.playing && !frame.contact)
  assert.equal(frame.snapshot.time_s, 0)
  ms += 2000
  frame = await p.send(frame, action('tick'))
  assert.ok(!frame.playing && frame.contact)
  assert.equal(frame.snapshot.time_s, end)
})

function delayed() {
  const calls = [], displayed = [], contacts = [], errors = []
  const initial = preview(raw)
  const channel = controls(initial, (frame, command) =>
    new Promise((resolve, reject) => calls.push({ frame, command, resolve, reject })),
    (frame, parameters) =>
      new Promise((resolve, reject) => calls.push({ frame, parameters, resolve, reject })),
    view => displayed.push(view), snapshot => contacts.push(snapshot), error => errors.push(error))
  async function configure(index, override = {}) {
    const { frame, parameters, resolve } = calls[index]
    resolve({ ...await initial.configure(frame, parameters), ...override })
    await Promise.resolve()
  }
  async function reply(index, version, flags = {}) {
    const { frame, resolve } = calls[index]
    resolve({ ...frame, contact: false, ...flags, snapshot: { ...frame.snapshot, ...version } })
    await Promise.resolve()
  }
  return { ...channel, calls, displayed, contacts, errors, reply, configure }
}

test('one tick in flight, seek bursts coalesce and stale displays stay suppressed', async () => {
  const c = delayed()
  c.request(action('tick'))
  c.request(action('tick'))
  for (const t of [2, 1.8, 1.7]) c.request(seek(t))
  assert.equal(c.calls.length, 1)
  await c.reply(0, { sequence: 3 })
  assert.equal(c.displayed.length, 0)
  assert.deepEqual(c.calls[1].command, seek(1.7))
  assert.equal(c.calls[1].frame.snapshot.sequence, 3)
  c.request(seek(1))
  c.request(seek(0.5))
  await c.reply(1, { generation: 1, sequence: 0 })
  assert.deepEqual(c.calls[2].command, seek(0.5))
  await c.reply(2, { generation: 2, sequence: 0, time_s: 0.5 })
  assert.deepEqual(c.displayed.map(view => view.frame.snapshot.time_s), [0.5])
})

test('late contact survives pause, reset twice and replay without repainting a stale frame', async () => {
  const c = delayed()
  for (const type of ['tick', 'pause', 'reset', 'reset', 'replay']) c.request(action(type))
  await c.reply(0, { sequence: 1, time_s: end, height_m: 0, velocity_m_s: -28.014282071829 }, { contact: true })
  assert.equal(c.contacts.length, 1)
  await c.reply(1, { sequence: 2 })
  await c.reply(2, { generation: 1, sequence: 0 })
  await c.reply(3, { generation: 2, sequence: 0 })
  assert.equal(c.displayed.length, 0)
  await c.reply(4, { generation: 3, sequence: 0, time_s: 0, height_m: 40, velocity_m_s: 0 }, { playing: true })
  assert.equal(c.displayed.length, 1)
  assert.equal(c.contacts.length, 1)
  assert.equal(c.errors.length, 0)
})

test('teardown ignores late replies and failed or invalid replies never publish data', async () => {
  const c = delayed()
  c.request(action('tick'))
  c.request(action('play'))
  c.close()
  await c.reply(0, { sequence: 1 })
  assert.equal(c.displayed.length + c.errors.length, 0)
  assert.equal(c.calls.length, 1)
  for (const fault of ['stale', 'failure', 'sign']) {
    const q = delayed()
    q.request(action('tick'))
    if (fault === 'failure') {
      q.calls[0].reject(new Error('IPC failed'))
      await Promise.resolve()
    } else await q.reply(0, fault === 'sign' ? { sequence: 1, velocity_m_s: 9.81 } : { sequence: 0 })
    assert.equal(q.displayed.length, 0)
    assert.equal(q.errors.length, 1)
  }
})

test('invalid playback metadata cannot change the accepted state', async () => {
  const c = delayed()
  c.request(action('tick'))
  await c.reply(0, { sequence: 1 }, { rate: Infinity })
  assert.equal(c.displayed.length, 0)
  assert.equal(c.errors.length, 1)
})

test('scaled preview keeps exact landmarks and a physical quarter-second trail', async () => {
  const p = preview(raw)
  let worst = 0
  for (const [location, g] of [['earth', 9.81], ['moon', 1.62], ['mars', 3.71]]) {
    for (let h = 1; h <= 50; h++) {
      const parameters = { height_m: h, location }
      const view = await p.configure(p.frame, parameters)
      checkOpening(view, parameters, p.frame)
      const { frame, duration_s: t, trajectory, trail } = view
      const expected = Math.sqrt(2 * h / g)
      assert.equal(rangeTime(Number(t.toPrecision(15)), t), t)
      assert.equal(rangeTime(t - 1e-9, t), t - 1e-9)
      assert.ok(Math.abs(t - expected) <= 1e-12 + 1e-12 * expected)
      assert.equal(trajectory.length, 288)
      assert.equal(view.gravity_m_s2, g)
      assert.equal(frame.snapshot.height_m, h)
      const half = await p.send(frame, seek(t / 2))
      assert.ok(Math.abs(half.snapshot.height_m - 0.75 * h) < 1e-12)
      assert.equal(half.snapshot.time_s, t / 2)
      const last = await p.send(frame, seek(t))
      assert.equal(last.snapshot.height_m, 0)
      assert.equal(last.contact, false)
      assert.ok(Math.abs(last.snapshot.velocity_m_s + Math.sqrt(2 * h * g)) < 1e-12)
      const bound = (h / 40) * 9.81 * 0.01 ** 2 / 8
      for (const time of [trajectory[1].time_s / 2, t * 0.4137, t - 0.0001, ...(h === 40 ? [1] : [])]) {
        const { snapshot, contact } = await p.send(frame, seek(time))
        assert.ok(!contact && snapshot.height_m > 0)
        const error = Math.abs(snapshot.height_m - (h - g * time ** 2 / 2))
        worst = Math.max(error, worst)
        assert.ok(error <= bound + 1e-12 && error <= 0.00016)
        assert.ok(Math.abs(snapshot.velocity_m_s + g * time) < 1e-12)
      }
      assert.equal(trail.length, Math.ceil(t * 4))
      trail.forEach((point, i) => {
        assert.equal(point.time_s, i / 4)
        assert.ok(Math.abs(point.height_m - (h - g * point.time_s ** 2 / 2)) <= 0.00016)
      })
      let current = frame
      for (let i = 1; i <= 82; i++) {
        current = await p.send(current, action('step'))
        assert.equal(current.contact, i === Math.ceil(expected * 10))
      }
      assert.equal(current.snapshot.time_s, t)
      assert.equal((await p.send(current, action('replay'))).snapshot.height_m, h)
    }
  }
  console.log('Maximum off-grid preview height error (m)', worst)
})

test('interleaved edits preserve the last height and location and suppress late playback', async () => {
  const c = delayed()
  c.request(action('play'))
  await c.reply(0, { sequence: 1 }, { playing: true, rate: 2 })
  assert.equal(c.change({ location: 'earth' }), false)
  assert.equal(c.change({ height_m: 40 }), false)
  c.request(action('tick'))
  c.change({ location: 'moon' })
  for (let height_m = 2; height_m <= 50; height_m++) c.change({ height_m })
  assert.equal(c.calls.length, 2)
  await c.reply(1, { sequence: 2, time_s: 1, height_m: 35.095, velocity_m_s: -9.81 })
  assert.deepEqual(c.calls[2].parameters, { height_m: 50, location: 'moon' })
  c.change({ height_m: 15 })
  c.change({ location: 'mars' })
  c.change({ height_m: 1 })
  await c.configure(2)
  assert.equal(c.displayed.length, 1)
  assert.deepEqual(c.calls[3].parameters, { height_m: 1, location: 'mars' })
  await c.configure(3)
  const { parameters, frame, trajectory, duration_s } = c.displayed[1]
  assert.deepEqual(parameters, c.calls[3].parameters)
  assert.equal(trajectory[0].height_m, 1)
  assert.equal(trajectory.at(-1).time_s, duration_s)
  assert.equal(frame.snapshot.generation, 2)
  assert.equal(frame.snapshot.sequence, 0)
  assert.equal(frame.snapshot.height_m, 1)
  assert.equal(frame.rate, 2)
  assert.ok(!frame.playing && !frame.contact)
  assert.deepEqual(c.contacts, [])
  assert.deepEqual(c.errors, [])
})

test('Earth to Moon to Earth publishes only a fresh Earth generation', async () => {
  const c = delayed()
  c.change({ location: 'moon' })
  c.change({ location: 'earth' })
  await c.configure(0)
  assert.equal(c.displayed.length, 0)
  await c.configure(1)
  assert.equal(c.displayed.length, 1)
  assert.equal(c.displayed[0].frame.snapshot.generation, 2)
  assert.equal(c.displayed[0].duration_s, end)
  assert.equal(c.displayed[0].parameters.location, 'earth')
  c.request(action('reset'))
  await c.reply(2, { generation: 3 })
  c.request(action('tick'))
  await c.reply(3, { generation: 2, sequence: 300 })
  assert.equal(c.displayed.length, 2)
  assert.equal(c.errors.length, 1)
})

test('old releases, mismatched curves and failed configurations cannot replace the view', async () => {
  for (const fault of ['generation', 'curve', 'parameters', 'error', 'closed']) {
    const c = delayed()
    c.request(action('reset'))
    await c.reply(0, { generation: 1 })
    c.change({ location: 'moon' })
    const old = preview(raw)
    if (fault === 'error') {
      c.calls[1].reject(new Error('Native failure'))
      await Promise.resolve()
    } else {
      if (fault === 'closed') c.close()
      await c.configure(1, {
        generation: { frame: old.frame }, curve: { trajectory: old.trajectory },
        parameters: { parameters: old.parameters }, closed: {},
      }[fault])
    }
    assert.equal(c.displayed.length, 1)
    assert.equal(c.errors.length, fault === 'closed' ? 0 : 1)
  }
})
