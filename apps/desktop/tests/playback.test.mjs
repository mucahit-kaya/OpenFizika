import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { accepts, checkOpening, controls, rangeTime } from '../build/tests/playback.js'
import { preview } from '../build/tests/data/samples.js'
import { interpolate } from '../build/tests/interpolate.js'
import { messages } from '../build/tests/text.js'

const { formatHeight, spokenHeight } = messages.en

const raw = readFileSync(new URL('../src/data/earth-40m.csv', import.meta.url), 'utf8')
const end = 2.855686245854129
const action = type => ({ type })
const seek = time_s => ({ type: 'seek', time_s })

test('height distinguishes positive sub-centimetre values from signed zero', () => {
  for (const h of [Number.MIN_VALUE, 0.0048, 0.005, 0.009999999999999998]) {
    assert.equal(formatHeight(h), '<0.01')
    assert.equal(spokenHeight(h), 'less than 0.01 metres')
  }
  for (const [h, label] of [[0, '0.00'], [-0, '0.00'], [0.01, '0.01'], [19, '19.00'], [35.095, '35.10']]) {
    assert.equal(formatHeight(h), label)
    assert.equal(spokenHeight(h), label + ' m')
  }
})

test('19 m Mars preview stays airborne at step 32 and contacts only at step 33', async () => {
  const p = preview(raw, () => 0)
  const drop = await p.configure(p.frame, { location: 'mars', height_m: 19 })
  const t = Math.sqrt(38 / 3.71)
  const bound = (19 / 40) * 9.81 * 0.01 ** 2 / 8
  let frame = drop.frame
  for (let i = 1; i <= 32; i++) {
    frame = await p.send(frame, action('step'))
    assert.equal(frame.contact, false)
  }
  const s = frame.snapshot
  assert.ok(Math.abs(s.time_s - 3.2) <= 1e-12 * (1 + 3.2) && s.time_s < drop.duration_s)
  assert.ok(Math.abs(s.height_m - 0.0048) <= bound)
  assert.ok(Math.abs(s.velocity_m_s + 11.872) <= 1e-8 + 1e-9 * 11.872)
  assert.equal(formatHeight(s.height_m), '<0.01')
  const hit = await p.send(frame, action('step'))
  assert.ok(hit.contact && !hit.playing)
  assert.equal(hit.snapshot.sequence, 33)
  assert.ok(Math.abs(hit.snapshot.time_s - t) <= 1e-12 * (1 + t))
  assert.equal(hit.snapshot.height_m, 0)
  assert.equal(formatHeight(hit.snapshot.height_m), '0.00')
  const later = await p.send(hit, action('step'))
  assert.equal(later.contact, false)
  assert.equal(later.snapshot.velocity_m_s, hit.snapshot.velocity_m_s)
  const replay = await p.send(later, action('replay'))
  assert.ok(replay.playing && !replay.contact)
  assert.equal(formatHeight(replay.snapshot.height_m), '19.00')
  const silent = await p.send(replay, seek(drop.duration_s))
  assert.ok(!silent.playing && !silent.contact)
  assert.equal(formatHeight(silent.snapshot.height_m), '0.00')
})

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

// Every case gets its own real CSV preview. Alter only the acknowledgement under test.
function trial() {
  let ms = 0
  const p = preview(raw, () => ms)
  const displayed = [], contacts = [], errors = []
  let alter
  const channel = controls(p, async (frame, command) => alter(await p.send(frame, command)),
    p.configure, view => displayed.push(view.frame), s => contacts.push(s), e => errors.push(e))
  async function send(command, change = frame => frame) {
    alter = change
    channel.request(command)
    await new Promise(resolve => setImmediate(resolve))
  }
  return { send, displayed, contacts, errors, duration: p.duration_s, elapse: () => { ms = 3000 } }
}

const changeSample = fields => frame => ({ ...frame, snapshot: { ...frame.snapshot, ...fields } })

for (const [name, setup, command, alter] of [
  ['wrong step height', [], action('step'), changeSample({ height_m: 1 })],
  ['wrong step velocity', [], action('step'), changeSample({ velocity_m_s: -20 })],
  ['wrong seek height at a knot', [], seek(0.1), changeSample({ height_m: 39.95094 })],
  ['changed state on a paused rate edit', [action('step')], { type: 'rate', rate: 2 },
    changeSample({ height_m: 39 })],
  ['interior height between the two allowed models', [], seek(0.105),
    changeSample({ height_m: 40 - 9.81 * 0.105 ** 2 / 2 - 0.00006 })],
  ['wrong velocity inside the last short segment', [], seek(end - 0.001), changeSample({ velocity_m_s: -28 })],
  ['premature contact', [], action('step'), f => ({ ...f, contact: true })],
  ['airborne endpoint', [], seek(end), f => ({ ...f, snapshot: { ...f.snapshot, height_m: 0.1 } })],
  ['contact on seek', [], seek(end), f => ({ ...f, contact: true })],
  ['missing contact', [seek(2.8)], action('step'), f => ({ ...f, contact: false })],
  ['repeated contact', [seek(2.8), action('step')], action('step'), f => ({ ...f, contact: true })],
  ['running at impact', [seek(2.8)], action('step'), f => ({ ...f, playing: true })],
  ['lost incident speed', [seek(2.8)], action('step'), f => ({
    ...f, snapshot: { ...f.snapshot, velocity_m_s: -1 },
  })],
]) {
  test('never publish or announce ' + name, async () => {
    const c = trial()
    for (const before of setup) await c.send(before)
    assert.equal(c.errors.length, 0)
    const counts = () => [c.displayed.length, c.contacts.length, c.errors.length]
    const [shown, announced] = counts()
    await c.send(command, alter)
    await c.send(action('reset'))
    assert.deepEqual(counts(), [shown, announced, 1])
  })
}

test('step, silent endpoint seek, replay and elapsed pause or rate change obey contact semantics', async () => {
  for (const last of [action('pause'), { type: 'rate', rate: 2 }]) {
    const c = trial()
    await c.send(action('step'))
    assert.equal(c.displayed[0].snapshot.height_m, 39.95095)
    await c.send(seek(c.duration))
    assert.equal(c.displayed[1].snapshot.height_m, 0)
    assert.equal(c.contacts.length, 0)
    await c.send(action('replay'))
    c.elapse()
    await c.send(last)
    const hit = c.displayed[3]
    assert.equal(hit.snapshot.time_s, c.duration)
    assert.equal(hit.playing, false)
    await c.send(action('step'))
    await c.send(action('reset'))
    assert.deepEqual(c.contacts, [hit.snapshot])
    assert.equal(c.displayed.length, 6)
    assert.deepEqual(c.errors, [])
  }
})

test('validate paused edits, exact knots and both models on nonuniform segments', async () => {
  const c = trial()
  await c.send(seek(0.1))
  await c.send({ type: 'rate', rate: 2 })
  for (const { snapshot, playing } of c.displayed) {
    assert.equal(snapshot.time_s, 0.1)
    assert.equal(snapshot.height_m, 39.95095)
    assert.ok(Math.abs(snapshot.velocity_m_s + 0.981) < 1e-12)
    assert.equal(playing, false)
  }
  for (const t of [0.105, (1.42 + end / 2) / 2, end / 2, (2.85 + end) / 2]) {
    await c.send(seek(t))
    const previewHeight = c.displayed.at(-1).snapshot.height_m
    const exact = 40 - 9.81 * t * t / 2
    assert.ok(Math.abs(previewHeight - exact) <= 0.00016)
    await c.send(seek(t), changeSample({ height_m: exact, velocity_m_s: -9.81 * t }))
    assert.equal(c.displayed.at(-1).snapshot.height_m, exact)
  }
  assert.equal(c.displayed.length, 10)
  assert.deepEqual(c.contacts, [])
  assert.deepEqual(c.errors, [])
})

test('a paused rate change must retain the accepted off-grid sample', async () => {
  const c = trial()
  const t = 0.105
  // The exact height and the slightly lower chord are each valid for this time,
  // but a rate edit cannot switch models at an unchanged playback position.
  await c.send(seek(t), changeSample({ height_m: 40 - 9.81 * t * t / 2 }))
  assert.equal(c.displayed.length, 1)
  await c.send({ type: 'rate', rate: 2 })
  assert.equal(c.errors.length, 1)
  assert.equal(c.displayed.length, 1)
  assert.deepEqual(c.contacts, [])
})

function delayed(rate = 1) {
  const calls = [], displayed = [], contacts = [], errors = []
  const initial = preview(raw, () => 0)
  initial.frame.rate = rate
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
    const { frame, command, resolve } = calls[index]
    const reply = await initial.send(frame, command)
    resolve({ ...reply, ...flags, snapshot: { ...reply.snapshot, ...version } })
    await Promise.resolve()
  }
  return { ...channel, calls, displayed, contacts, errors, reply, configure }
}

test('closing a preview isolates a new player even with the same run and command version', async () => {
  for (const reject of [true, false]) {
    const old = delayed()
    old.request(seek(2.8))
    await old.reply(0)
    old.request(action('step'))
    old.request(action('replay'))
    old.close()

    const fresh = delayed()
    fresh.request(seek(2.8))
    await fresh.reply(0)
    fresh.request(action('step'))
    assert.deepEqual(old.calls[1].frame.snapshot, fresh.calls[1].frame.snapshot)
    assert.equal(fresh.calls[1].frame.snapshot.run_id, 1)
    if (reject) old.calls[1].reject(new Error('Late error'))
    else await old.reply(1)
    await fresh.reply(1)
    assert.equal(old.calls.length, 2)
    assert.equal(old.displayed.length, 1)
    assert.equal(old.contacts.length + old.errors.length + fresh.errors.length, 0)
    assert.equal(fresh.displayed.length, 2)
    assert.deepEqual(fresh.contacts, [fresh.displayed[1].frame.snapshot])
    assert.equal(fresh.contacts[0].time_s, end)
  }
})

test('queued configuration suppresses obsolete contact but still validates the crossing', async () => {
  for (const contact of [true, false]) {
    const c = delayed()
    c.request(seek(2.8))
    await c.reply(0)
    c.request(action('step'))
    c.change({ location: 'moon' })
    await c.reply(1, {}, { contact })
    assert.deepEqual(c.contacts, [])
    assert.equal(c.displayed.length, 1)
    if (contact) {
      await c.configure(2)
      assert.equal(c.displayed[1].parameters.location, 'moon')
      assert.equal(c.displayed[1].frame.snapshot.time_s, 0)
      assert.deepEqual(c.errors, [])
    } else {
      assert.equal(c.calls.length, 2)
      assert.equal(c.errors.length, 1)
    }
  }
})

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
  c.request(action('play'))
  await c.reply(0, { sequence: 1 })
  for (const type of ['tick', 'pause', 'reset', 'reset', 'replay']) c.request(action(type))
  await c.reply(1, { sequence: 2, time_s: end, height_m: 0, velocity_m_s: -28.014282071829 },
    { contact: true, playing: false })
  assert.equal(c.contacts.length, 1)
  await c.reply(2, { sequence: 3 })
  await c.reply(3, { generation: 1, sequence: 0 })
  await c.reply(4, { generation: 2, sequence: 0 })
  assert.equal(c.displayed.length, 1)
  await c.reply(5, { generation: 3, sequence: 0, time_s: 0, height_m: 40, velocity_m_s: 0 }, { playing: true })
  assert.equal(c.displayed.length, 2)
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
  const c = delayed(2)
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

test('invalid initial physics or unknown requested location cannot open a view', () => {
  const opening = preview(raw)
  assert.throws(() => checkOpening({ ...opening, gravity_m_s2: 1.62 }))
  const parameters = { height_m: 40, location: 'venus' }
  assert.throws(() => checkOpening({ ...opening, parameters }, parameters))
})

test('inconsistent lunar configurations fail once without publishing and can be retried', async t => {
  const earth = preview(raw)
  const parameters = { height_m: 40, location: 'moon' }
  const moon = await earth.configure(earth.frame, parameters)
  checkOpening(moon, parameters, earth.frame)
  const mutate = field => moon.trajectory.map((p, i) =>
    i === 100 ? { ...p, [field]: p[field] + 0.00001 } : p)
  const faults = {
    'Earth duration and curve with lunar metadata': {
      duration_s: earth.duration_s, trajectory: earth.trajectory,
    },
    'wrong positive gravity': { gravity_m_s2: 3.71 },
    'interior height': { trajectory: mutate('height_m') },
    'interior signed velocity': { trajectory: mutate('velocity_m_s') },
    'invalid duration': { duration_s: NaN },
    'stretched duration and timestamps': {
      duration_s: moon.duration_s * 1.01,
      trajectory: moon.trajectory.map(p => ({ ...p, time_s: p.time_s * 1.01 })),
    },
  }
  for (const [name, fault] of Object.entries(faults)) {
    await t.test(name, async () => {
      const c = delayed()
      c.change(parameters)
      await c.configure(0, fault)
      assert.equal(c.displayed.length, 0)
      assert.equal(c.contacts.length, 0)
      assert.equal(c.errors.length, 1)
      c.request(action('play'))
      assert.equal(c.calls.length, 1)
      const retry = delayed()
      retry.change(parameters)
      await retry.configure(0)
      assert.deepEqual(retry.displayed, [moon])
      assert.equal(retry.errors.length, 0)
    })
  }
})

const pairs = [['earth', 'moon'], ['earth', 'mars'], ['mars', 'moon']]
const g = { earth: 9.81, moon: 1.62, mars: 3.71 }
const drain = () => new Promise(resolve => setImmediate(resolve))

function comparison() {
  let now = 0
  const p = preview(raw, () => now)
  const views = [], events = [], errors = []
  const channel = controls(p, p.send, p.configure, view => views.push(view),
    (_, landed) => events.push(landed), error => errors.push(error))
  return { ...channel, views, events, errors, clock(ms) { now = ms } }
}

test('every equal-height pair shares physical seconds and preserves incident readings', async () => {
  const c = comparison()
  for (const [companion, location] of pairs) {
    for (let height_m = 1; height_m <= 50; height_m++) {
      const first = Math.sqrt(2 * height_m / g[companion])
      const last = Math.sqrt(2 * height_m / g[location])
      const before = c.views.length
      c.change({ height_m, companion, location })
      await drain()
      assert.equal(c.views.length, before + 1)
      const view = c.views.at(-1)
      assert.deepEqual(view.parameters, { height_m, location })
      assert.deepEqual(view.companion.parameters, { height_m, location: companion })
      assert.equal(view.frame.snapshot.time_s, 0)
      assert.equal(view.frame.playing, false)
      assert.ok(Math.abs(view.duration_s - last) < 1e-12)
      assert.ok(Math.abs(view.companion.duration_s - first) < 1e-12)
      for (const t of [0, first / 2, view.companion.duration_s, (first + last) / 2, view.duration_s, first / 3]) {
        c.request(seek(t))
        await drain()
        const { frame, companion: track } = c.views.at(-1)
        const left = interpolate(track.trajectory, frame.snapshot.time_s)
        assert.equal(left.height_m === 0, t >= track.duration_s)
        assert.equal(frame.snapshot.height_m === 0, t === view.duration_s)
        for (const [sample, body, time] of [[left, companion, Math.min(t, first)], [frame.snapshot, location, t]]) {
          assert.ok(Math.abs(sample.time_s - time) < 1e-12)
          // Maximum chord error g Δt²/8 on the scaled CSV grid, plus floating-point slack.
          const bound = height_m / 40 * 9.81 * 0.01 ** 2 / 8 + 1e-10
          assert.ok(Math.abs(sample.height_m - (height_m - g[body] * time ** 2 / 2)) <= bound)
          assert.ok(Math.abs(sample.velocity_m_s + g[body] * time) < 1e-8)
        }
      }
    }
  }
  assert.deepEqual(c.events, [])
  assert.deepEqual(c.errors, [])
})

test('19 m on Mars stays airborne at step 32, then the lunar clock keeps running', async () => {
  const c = comparison()
  c.change({ height_m: 19, companion: 'mars', location: 'moon' })
  for (let i = 0; i < 32; i++) c.request(action('step'))
  await drain()
  const { companion, frame } = c.views.at(-1)
  assert.equal(formatHeight(interpolate(companion.trajectory, frame.snapshot.time_s).height_m), '<0.01')
  assert.deepEqual(c.events, [])
  c.request(action('step'))
  c.request(action('play'))
  await drain()
  assert.deepEqual(c.events, [['mars']])
  assert.equal(c.views.at(-1).frame.playing, true)
  c.clock(5000)
  c.request(action('tick'))
  await drain()
  assert.deepEqual(c.events, [['mars'], ['moon']])
  assert.equal(c.views.at(-1).frame.playing, false)
  c.request(action('replay'))
  await drain()
  c.clock(15000)
  c.request(action('tick'))
  await drain()
  assert.deepEqual(c.events.at(-1), ['mars', 'moon'])
  assert.deepEqual(c.errors, [])
})

test('late curve replies are checked, coalesced and never mixed across comparisons', async () => {
  const c = delayed()
  c.change({ height_m: 19, companion: 'mars', location: 'moon' })
  c.change({ height_m: 49 })
  c.change({ height_m: 50, companion: 'earth', location: 'mars' })
  for (const [i, location] of ['mars', 'moon', 'earth', 'mars'].entries()) {
    assert.equal(c.displayed.length, 0)
    assert.deepEqual(c.calls[i].parameters, { height_m: i < 2 ? 19 : 50, location })
    await c.configure(i)
  }
  assert.equal(c.displayed.length, 1)
  assert.equal(c.displayed[0].companion.parameters.location, 'earth')
  assert.equal(c.displayed[0].frame.snapshot.generation, 4)
  assert.deepEqual(c.errors, [])
})

test('bad pairs, corrupt companion samples and late replies after close stay out of the view', async () => {
  for (const companion of ['moon', 'mars', 'unknown']) {
    const c = delayed()
    c.change({ companion, location: 'mars' })
    assert.deepEqual(c.calls, [])
    assert.equal(c.errors.length, 1)
  }
  for (const closed of [true, false]) {
    const c = delayed()
    c.change({ companion: 'mars', location: 'moon' })
    if (closed) c.close()
    await c.configure(0, { trajectory: [] })
    assert.equal(c.calls.length, 1)
    assert.equal(c.errors.length, closed ? 0 : 1)
    assert.equal(c.displayed.length, 0)
  }
})

test('return to the same clock location restores the paused single drop without a contact', async () => {
  const c = comparison()
  c.change({ companion: 'earth', location: 'moon' })
  await drain()
  c.request(action('play'))
  await drain()
  c.change({ companion: undefined, location: 'moon' })
  c.request(seek(1))
  c.request({ type: 'rate', rate: 0.5 })
  await drain()
  const restored = c.views.at(-1)
  assert.equal(restored.companion, undefined)
  assert.equal(restored.frame.playing, false)
  assert.equal(restored.frame.snapshot.time_s, 1)
  assert.equal(restored.frame.rate, 0.5)
  assert.deepEqual(c.events, [])
  assert.deepEqual(c.errors, [])
})
