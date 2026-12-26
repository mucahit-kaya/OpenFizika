import { gravity } from './locations.js'
import { peakSpeed, sameSettings, validPendulumSample, type PendulumSample, type PendulumParameters } from './pendulum.js'

export type Version = { run_id: number; generation: number; sequence: number }
export type Snapshot = Version & PendulumSample
export type Frame = { snapshot: Snapshot; playing: boolean; rate: number }
export type Curve = { version: Version; start_s: number; end_s: number; samples: PendulumSample[] }
export type Opening = {
  parameters: PendulumParameters
  gravity_m_s2: number
  period_s: number | null
  frame: Frame
  window: Curve
}
export type Action = { type: 'tick' | 'pause' | 'play' | 'step' | 'reset' }
  | { type: 'rate'; rate: number } | { type: 'seek'; time_s: number }
export type Transport = {
  control: (version: Version, action: Action) => Promise<Frame>
  configure: (version: Version, parameters: PendulumParameters) => Promise<Opening>
  window: (version: Version, start: number) => Promise<Curve>
}

export function version({ run_id, generation, sequence }: Version): Version {
  return { run_id, generation, sequence }
}

function ensure(ok: boolean) {
  if (!ok) throw new Error('Invalid pendulum response')
}

function checkFrame(f: Frame) {
  const { run_id, generation, sequence } = f.snapshot
  ensure([run_id, generation, sequence].every(x => Number.isSafeInteger(x) && x >= 0)
    && run_id > 0 && typeof f.playing === 'boolean' && [0.25, 0.5, 1, 2].includes(f.rate))
}

// Check the conserved amplitude and the direction in each quarter independently.
// Linear preview interpolation slightly shortens the energy vector between knots.
function inspector(o: Opening, preview: boolean) {
  const { parameters: p, period_s: period } = o
  const amplitude = Math.abs(p.initial_angle_rad)
  const sign = Math.sign(p.initial_angle_rad)
  const frequency = Math.sqrt(o.gravity_m_s2 / p.length_m)
  const peak = peakSpeed(p)
  const slack = preview ? 4e-5 : 1e-8
  if (amplitude === 0) ensure(period === null)
  else {
    // Bound the mean of (1 - k² sin² u)^(-1/2) by convexity. The mean
    // of sin² u is 1/2, so the midpoint and endpoint chord bound the period.
    const limit = 2 * Math.PI / frequency
    const k = Math.sin(amplitude / 2)
    ensure(period !== null && Number.isFinite(period)
      && period >= limit / Math.sqrt(1 - k*k/2) && period <= limit * (1 + 1 / Math.cos(amplitude / 2)) / 2)
  }
  return (s: PendulumSample) => {
    ensure(validPendulumSample(s))
    const { angle_rad: a, angular_velocity_rad_s: w, time_s: t } = s
    if (t === 0) ensure(Math.abs(a - p.initial_angle_rad) <= 1e-14 && w === 0)
    if (period === null) return ensure(a === 0 && w === 0)
    ensure(t / period <= 1e6 && Math.abs(a) <= amplitude + 1e-8 && Math.abs(w) <= peak + 1e-7)
    const u = 2 * frequency * Math.sin(a / 2)
    ensure(Math.abs(Math.hypot(u, w) - peak) <= peak * slack + 1e-8)
    // The energy phase advances at frequency * cos(theta/2). Its distance
    // from the closest quarter landmark is bounded even for negative releases.
    const cycles = (t % period) / period
    const quarter = Math.round(4 * cycles)
    const delta = (cycles - quarter / 4) * period * frequency
    const phase = Math.atan2(-sign * w, sign * u) - quarter * Math.PI / 2
    const measured = Math.atan2(Math.sin(phase), Math.cos(phase))
    const bound = delta * Math.cos(amplitude / 2)
    ensure(measured >= Math.min(bound, delta) - slack && measured <= Math.max(bound, delta) + slack)
  }
}

function checkWindow(o: Opening, start: number, preview: boolean) {
  const { window: w, period_s } = o
  const s = o.frame.snapshot
  const end = Math.min(start + 20, period_s === null ? Infinity : period_s * 1e6)
  ensure(w.version.run_id === s.run_id && w.version.generation === s.generation && w.version.sequence === s.sequence
    && Number.isFinite(w.end_s) && start === w.start_s && start >= 0 && end > start && Math.abs(w.end_s - end) < 1e-8
    && Array.isArray(w.samples) && w.samples.length === 801)
  const check = inspector(o, preview)
  let previous: PendulumSample | undefined
  const acceleration = o.gravity_m_s2 / o.parameters.length_m
  const maxJerk = acceleration * peakSpeed(o.parameters)
  for (let i = 0; i <= 800; i++) {
    const row = w.samples[i]
    check(row)
    ensure(row.time_s === (i === 800 ? w.end_s : start + (w.end_s - start) * i / 800))
    if (previous) {
      // Trapezoidal integral of angular velocity, with bounded second derivative.
      const dt = row.time_s - previous.time_s
      const step = dt * (row.angular_velocity_rad_s + previous.angular_velocity_rad_s) / 2
      ensure(dt > 0 && Math.abs(row.angle_rad - previous.angle_rad - step)
        <= maxJerk * dt ** 3 / 12 + (preview ? 6e-5 : 2e-8))
    }
    previous = row
  }
}

function checkCurrent(o: Opening, preview: boolean) {
  const s = o.frame.snapshot
  inspector(o, preview)(s)
  const { samples, start_s, end_s } = o.window
  ensure(s.time_s >= start_s && s.time_s <= end_s)
  const i = Math.min(799, Math.floor(800 * (s.time_s - start_s) / (end_s - start_s)))
  const a = samples[i], b = samples[i + 1]
  const f = (s.time_s - a.time_s) / (b.time_s - a.time_s)
  const chord = (x: number, y: number) => x + (y - x) * f
  const error = (s.time_s - a.time_s) * (b.time_s - s.time_s) * o.gravity_m_s2 / (2 * o.parameters.length_m)
  ensure(Math.abs(s.angle_rad - chord(a.angle_rad, b.angle_rad))
    <= error * Math.sin(Math.abs(o.parameters.initial_angle_rad)) + (preview ? 6e-5 : 1e-8))
  ensure(Math.abs(s.angular_velocity_rad_s - chord(a.angular_velocity_rad_s, b.angular_velocity_rad_s))
    <= error * peakSpeed(o.parameters) + (preview ? 4e-4 : 1e-7))
}

export function checkOpening(o: Opening, p: PendulumParameters, preview: boolean, old?: Frame) {
  checkFrame(o.frame)
  const s = o.frame.snapshot
  ensure(sameSettings(o.parameters, p) && o.gravity_m_s2 === gravity[p.location] && !o.frame.playing
    && s.time_s === 0 && s.sequence === 0 && o.frame.rate === (old?.rate ?? 1)
    && (old ? s.run_id === old.snapshot.run_id && s.generation === old.snapshot.generation + 1 : s.generation === 0))
  checkWindow(o, 0, preview)
  checkCurrent(o, preview)
}

async function advance(o: Opening, action: Action, api: Transport, preview: boolean,
  frozen: () => Curve | undefined, disposed: () => boolean): Promise<Opening> {
  const old = o.frame, prior = old.snapshot
  const frame = await api.control(version(prior), action)
  if (disposed()) return o
  checkFrame(frame)
  const s = frame.snapshot
  const seek = action.type === 'seek' || action.type === 'reset'
  ensure(s.run_id === prior.run_id && (seek
    ? s.generation === prior.generation + 1 && s.sequence === 0
    : s.generation === prior.generation && s.sequence > prior.sequence))
  const playing = action.type === 'play' || (old.playing && (action.type === 'tick' || action.type === 'rate'))
  ensure(frame.playing === playing && frame.rate === (action.type === 'rate' ? action.rate : old.rate))
  const t = s.time_s
  const expected = action.type === 'reset' ? 0 : action.type === 'seek' ? action.time_s
    : prior.time_s + (action.type === 'step' ? 0.1 : 0)
  ensure(old.playing && !seek ? t >= expected : t === expected)
  const next = { ...o, frame }
  const held = frozen()
  const w = held && t >= held.start_s && t <= held.end_s ? held : o.window
  next.window = w
  const rolling = !held && (frame.playing || action.type === 'step') && t >= w.end_s - 1 && w.end_s - w.start_s === 20
  const start = action.type === 'reset' ? 0 : t < w.start_s || t > w.end_s || rolling
    ? Math.max(0, Math.floor(t) - 10) : w.start_s
  if (start !== w.start_s) {
    next.window = await api.window(version(s), start)
    checkWindow(next, start, preview)
    // A drag may have started while an overlapping batch was in flight.
    const dragged = frozen()
    if (dragged && t >= dragged.start_s && t <= dragged.end_s) next.window = dragged
  }
  checkCurrent(next, preview)
  return next
}

type Command = Action | { type: 'configure'; parameters: PendulumParameters }

export function connect(opening: Opening, api: Transport, preview: boolean,
  display: (value: Opening, clearTrail: boolean) => void, fail: (reason: unknown) => void,
  frozen: () => Curve | undefined = () => undefined) {
  let current = opening
  let desired = opening.parameters
  let wantsPlay = opening.frame.playing
  let lastRelease = opening.parameters.initial_angle_rad
  let closed = false, busy = false
  let clearTrail = false
  const queue: Command[] = []

  async function drain() {
    if (busy) return
    busy = true
    try {
      while (queue.length && !closed) {
        const cmd = queue.shift()!
        if (cmd.type === 'configure') {
          const prior = current.frame
          const next = await api.configure(version(prior.snapshot), cmd.parameters)
          checkOpening(next, cmd.parameters, preview, prior)
          current = next
        } else {
          current = await advance(current, cmd, api, preview, frozen, () => closed)
        }
        clearTrail ||= cmd.type === 'configure' || cmd.type === 'reset' || cmd.type === 'seek'
        if (!closed && !queue.length) {
          // Only a published configuration can become the restore target.
          const release = current.parameters.initial_angle_rad
          if (release !== 0) lastRelease = release
          display(current, clearTrail)
          clearTrail = false
        }
      }
    } catch (reason) {
      if (!closed) fail(reason)
      closed = true
    } finally { busy = false }
  }

  function send(command: Command) {
    if (closed || (busy && command.type === 'tick')) return
    // Track intent even while a Play acknowledgement or a window is in flight.
    if (command.type !== 'tick' && command.type !== 'rate') wantsPlay = command.type === 'play'
    if ((command.type === 'configure' || command.type === 'seek') && queue.at(-1)?.type === command.type) queue.pop()
    queue.push(command)
    void drain()
  }
  return {
    send,
    get desired() { return desired },
    get wantsPlay() { return !closed && wantsPlay },
    get restoreDegrees() { return Math.round(lastRelease * 180 / Math.PI) },
    pause() {
      if (closed || !wantsPlay) return false
      send({ type: 'pause' })
      return true
    },
    configure(p: PendulumParameters) {
      if (sameSettings(desired, p)) return false
      desired = p
      send({ type: 'configure', parameters: p })
      return true
    },
    close() { closed = true; queue.length = 0 },
  }
}
