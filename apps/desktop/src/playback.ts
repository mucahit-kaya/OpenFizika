import { gravity, type LocationId } from './locations.js'

export type Sample = Readonly<{
  time_s: number
  height_m: number
  velocity_m_s: number
}>

export type Version = { run_id: number; generation: number; sequence: number }
export type Snapshot = Sample & Version
export type Frame = { snapshot: Snapshot; playing: boolean; rate: number; contact: boolean }
export type Parameters = Readonly<{ height_m: number; location: LocationId }>
export type Opening = {
  parameters: Parameters
  gravity_m_s2: number
  duration_s: number
  frame: Frame
  trajectory: Sample[]
  trail?: Sample[]
}
export type Action =
  | { type: 'tick' | 'play' | 'pause' | 'step' | 'reset' | 'replay' }
  | { type: 'seek'; time_s: number }
  | { type: 'rate'; rate: number }
// Only the longer fall owns the session clock. Retain the other curve
// without its obsolete run version or playback state.
export type Track = Pick<Opening, 'parameters' | 'duration_s' | 'trajectory' | 'gravity_m_s2'>
export type DropView = Opening & { companion?: Track }
type Setup = Parameters & { companion?: LocationId }
type Command = Action | { type: 'configure'; parameters: Setup }
export type Send = (frame: Frame, action: Action) => Promise<Frame>
export type Configure = (frame: Frame, parameters: Parameters) => Promise<Opening | null>

// A native range can serialize its maximum with only 15 significant digits.
// Restore the exact endpoint for this silent seek, never for a forward step.
export function rangeTime(value: number, duration: number) {
  return Math.abs(value - duration) <= 32 * Number.EPSILON * duration ? duration : value
}

export function accepts(current: Version, next: Version, action: Command): boolean {
  if (next.run_id !== current.run_id || !Number.isSafeInteger(next.sequence)
      || !Number.isSafeInteger(next.generation)) return false
  if (['seek', 'reset', 'replay', 'configure'].includes(action.type)) {
    return next.generation === current.generation + 1 && next.sequence === 0
  }
  return next.generation === current.generation && next.sequence > current.sequence
}

function validPoint(point: Sample) {
  return Number.isFinite(point.time_s) && point.time_s >= 0
    && Number.isFinite(point.height_m) && point.height_m >= 0
    && Number.isFinite(point.velocity_m_s) && point.velocity_m_s <= 0
}

function validFrame(frame: Frame) {
  return validPoint(frame.snapshot) && typeof frame.playing === 'boolean'
    && typeof frame.contact === 'boolean' && [0.25, 0.5, 1, 2].includes(frame.rate)
}

function same(a: Parameters, b: Parameters) {
  return a.height_m === b.height_m && a.location === b.location
}

// Check the supplied rows once per opening, independent of their time grid.
// The optional preview trail contains interpolated points and is not a source curve.
function validTrajectory(rows: Sample[], height: number, g: number, duration: number) {
  if (!Number.isFinite(duration) || duration <= 0 || duration >= 8
      || rows.length < 3 || rows.length > 802) return false

  // Convert the timestamp tolerance in seconds to metres for the gT² residual.
  const timeTolerance = 1e-12 + 1e-12 * duration
  if (Math.abs(g * duration * duration - 2 * height) > 2 * g * duration * timeTolerance) return false
  const first = rows[0]
  const last = rows[rows.length - 1]
  if (first.time_s !== 0 || first.height_m !== height || first.velocity_m_s !== 0
      || last.time_s !== duration || last.height_m !== 0 || last.velocity_m_s >= 0) return false

  let halfway = false
  for (const [i, row] of rows.entries()) {
    const { time_s: t, height_m: h, velocity_m_s: v } = row
    if (!validPoint(row) || (i > 0 && t <= rows[i - 1].time_s)) return false
    if (t < duration && h === 0) return false
    if (Math.abs(v + g * t) > 1e-8 + 1e-9 * g * t) return false // m/s
    if (Math.abs(h - height - v * t / 2) > 1e-8 + 1e-9 * h) return false // m
    if (t === duration / 2) {
      const expected = 0.75 * height
      halfway = Math.abs(h - expected) <= 1e-8 + 1e-9 * expected
    }
  }
  return halfway
}

export function checkOpening(
  { parameters, gravity_m_s2, duration_s, trajectory, frame }: Opening,
  expected: Parameters = { height_m: 40, location: 'earth' },
  previous?: Frame,
) {
  const { snapshot } = frame
  if (!same(parameters, expected) || !Number.isInteger(parameters.height_m)
      || parameters.height_m < 1 || parameters.height_m > 50
      || typeof parameters.location !== 'string' || !Object.hasOwn(gravity, parameters.location)
      || gravity_m_s2 !== gravity[parameters.location]
      || !validTrajectory(trajectory, parameters.height_m, gravity_m_s2, duration_s)
      || !Number.isSafeInteger(snapshot.run_id) || snapshot.run_id < 1
      || snapshot.sequence !== 0 || snapshot.time_s !== 0 || snapshot.velocity_m_s !== 0
      || snapshot.height_m !== parameters.height_m || frame.playing || frame.contact || !validFrame(frame)
      || (previous
        ? !accepts(previous.snapshot, snapshot, { type: 'configure', parameters }) || frame.rate !== previous.rate
        : snapshot.generation !== 0)) throw new Error('Invalid free-fall configuration')
}

function closeSI(actual: number, expected: number) {
  return Math.abs(actual - expected) <= 1e-8 + 1e-9 * Math.abs(expected)
}

// The accepted trajectory has strictly increasing times and contains both endpoints.
function validInterior({ trajectory, gravity_m_s2: g }: Opening, sample: Sample) {
  const { time_s: t, height_m: h, velocity_m_s: v } = sample
  let left = 0
  let right = trajectory.length - 1
  while (right - left > 1) {
    const mid = Math.floor((left + right) / 2)
    if (trajectory[mid].time_s <= t) left = mid
    else right = mid
  }
  const a = trajectory[left]
  if (t === a.time_s) return closeSI(h, a.height_m) && closeSI(v, a.velocity_m_s)

  const b = trajectory[right]
  const fraction = (t - a.time_s) / (b.time_s - a.time_s)
  if (!closeSI(v, a.velocity_m_s + fraction * (b.velocity_m_s - a.velocity_m_s))) return false

  // Preview follows the chord. The native parabola has a known offset in metres.
  const chord = a.height_m + fraction * (b.height_m - a.height_m)
  const offset = g * (t - a.time_s) * (b.time_s - t) / 2
  return closeSI(h, chord) || closeSI(h, chord + offset)
}

// Validate the acknowledged transition even when a queued edit supersedes its display.
function validTransition(current: Opening, action: Action, next: Frame) {
  const { frame, duration_s: end, parameters, trajectory } = current
  const previous = frame.snapshot
  const { time_s: time, height_m: height, velocity_m_s: velocity } = next.snapshot
  if (!accepts(previous, next.snapshot, action) || !validFrame(next)
      || time > end || height > parameters.height_m
      || next.rate !== (action.type === 'rate' ? action.rate : frame.rate)) return false

  const terminal = time === end
  const incident = trajectory[trajectory.length - 1].velocity_m_s
  if (velocity < incident) return false
  if (terminal) {
    if (height !== 0 || velocity >= 0 || Math.abs(velocity - incident) > 1e-8 + 1e-9 * Math.abs(incident)) return false
  } else if (height === 0 || !validInterior(current, next.snapshot)) return false
  if (time === 0 && (height !== parameters.height_m || velocity !== 0)) return false

  if (action.type === 'seek' || action.type === 'reset' || action.type === 'replay') {
    return time === (action.type === 'seek' ? action.time_s : 0)
      && !next.contact && next.playing === (action.type === 'replay')
  }

  // A running clock advances at the old rate even on pause or a rate change.
  const earliest = Math.min(end, previous.time_s + (action.type === 'step' ? 0.1 : 0))
  if (time < earliest || (!frame.playing && time !== earliest)) return false
  if (time === previous.time_s && (!closeSI(height, previous.height_m)
      || !closeSI(velocity, previous.velocity_m_s))) return false
  if (height > previous.height_m || velocity > previous.velocity_m_s) return false
  const running = action.type === 'play' || (frame.playing && action.type !== 'pause' && action.type !== 'step')
  return next.playing === (running && !terminal)
    && next.contact === (previous.time_s < end && terminal)
}

// Only acknowledgements advance the command version. Publish a coherent view
// once the queue drains, never a new curve alongside the previous snapshot.
export function controls(
  initial: Opening, send: Send, configure: Configure, display: (view: DropView) => void,
  contact: (snapshot: Snapshot, locations: LocationId[]) => void, fail: (error: unknown) => void,
) {
  let current = initial
  let desired: Setup = initial.parameters
  let companion: Track | undefined
  let busy = false
  let closed = false
  const queue: Command[] = []

  async function drain() {
    busy = true
    try {
      while (queue.length) {
        const command = queue.shift()!
        const previous = current.frame
        if (command.type === 'configure' && (command.parameters.companion || !same(current.parameters, command.parameters))) {
          const { height_m, location, companion: first } = command.parameters
          if (first && !(gravity[first] > gravity[location])) throw new Error('Invalid comparison pair')
          // Request the two native curves serially, never two active runs.
          // Each acknowledgement supplies the version for the next command.
          for (const body of first ? [first, location] : [location]) {
            const parameters = { height_m, location: body }
            if (!same(current.parameters, parameters)) {
              const next = await configure(current.frame, parameters)
              if (closed) return
              if (!next) throw new Error('Missing configuration response')
              checkOpening(next, parameters, current.frame)
              current = next
            }
            if (body === first) {
              const { trajectory, duration_s, gravity_m_s2 } = current
              companion = { parameters, trajectory, duration_s, gravity_m_s2 }
            }
          }
          if (!first) companion = undefined
        } else {
          // A burst can return to the acknowledged settings before it is sent.
          // Still request an authoritative release, invalidating the old interval.
          if (command.type === 'configure') companion = undefined
          const action: Action = command.type === 'configure' ? { type: 'reset' } : command
          const next = await send(previous, action)
          if (closed) return
          if (!validTransition(current, action, next)) {
            throw new Error('Unexpected playback response')
          }
          current = { ...current, frame: next }
          if (!queue.some(c => c.type === 'configure')) {
            const landed: LocationId[] = []
            if (companion && action.type !== 'seek' && previous.snapshot.time_s < companion.duration_s
                && next.snapshot.time_s >= companion.duration_s) landed.push(companion.parameters.location)
            if (next.contact) landed.push(current.parameters.location)
            if (landed.length) contact(next.snapshot, landed)
          }
        }
        if (!queue.length) display(companion ? { ...current, companion } : current)
      }
    } catch (error) {
      if (!closed) {
        closed = true
        queue.length = 0
        fail(error)
      }
    } finally {
      busy = false
    }
  }

  return {
    request(action: Action) {
      if (closed || (action.type === 'tick' && busy)) return
      if (action.type === 'seek' && queue.at(-1)?.type === 'seek') queue.pop()
      queue.push(action)
      if (!busy) void drain()
    },
    get desired() { return desired },
    change(edit: Partial<Setup>) {
      const parameters = { ...desired, ...edit }
      if (closed || (same(parameters, desired) && parameters.companion === desired.companion)) return false
      desired = parameters
      if (queue.at(-1)?.type === 'configure') queue.pop()
      queue.push({ type: 'configure', parameters })
      if (!busy) void drain()
      return true
    },
    close() {
      closed = true
      queue.length = 0
    },
  }
}
