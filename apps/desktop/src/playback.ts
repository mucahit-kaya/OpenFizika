export type Sample = Readonly<{
  time_s: number
  height_m: number
  velocity_m_s: number
}>

export type Version = { run_id: number; generation: number; sequence: number }
export type Snapshot = Sample & Version
export type Frame = { snapshot: Snapshot; playing: boolean; rate: number; contact: boolean }
export type Parameters = Readonly<{ height_m: number; location: 'earth' | 'moon' | 'mars' }>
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
type Command = Action | { type: 'configure'; parameters: Parameters }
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

export function checkOpening(
  { parameters, gravity_m_s2, duration_s, trajectory, frame }: Opening,
  expected: Parameters = { height_m: 40, location: 'earth' },
  previous?: Frame,
) {
  const { snapshot } = frame
  const end = trajectory.at(-1)
  if (!same(parameters, expected) || !Number.isInteger(parameters.height_m)
      || parameters.height_m < 1 || parameters.height_m > 50
      || !Number.isFinite(gravity_m_s2) || gravity_m_s2 <= 0
      || trajectory.length < 3 || trajectory.length > 802 || trajectory[0].time_s !== 0
      || trajectory[0].height_m !== parameters.height_m || trajectory[0].velocity_m_s !== 0
      || !trajectory.every((p, i) => validPoint(p) && (!i || p.time_s > trajectory[i - 1].time_s))
      || !trajectory.some(p => p.time_s === duration_s / 2)
      || !end || end.time_s !== duration_s || end.height_m !== 0 || end.velocity_m_s >= 0
      || !Number.isSafeInteger(snapshot.run_id) || snapshot.run_id < 1
      || snapshot.sequence !== 0 || snapshot.time_s !== 0 || snapshot.velocity_m_s !== 0
      || snapshot.height_m !== parameters.height_m || frame.playing || frame.contact || !validFrame(frame)
      || (previous
        ? !accepts(previous.snapshot, snapshot, { type: 'configure', parameters }) || frame.rate !== previous.rate
        : snapshot.generation !== 0)) throw new Error('Invalid free-fall configuration')
}

// Only acknowledgements advance the command version. Publish a coherent view
// once the queue drains, never a new curve alongside the previous snapshot.
export function controls(
  initial: Opening, send: Send, configure: Configure, display: (view: Opening) => void,
  contact: (snapshot: Snapshot) => void, fail: (error: unknown) => void,
) {
  let current = initial
  let desired = initial.parameters
  let busy = false
  let closed = false
  const queue: Command[] = []

  async function drain() {
    busy = true
    try {
      while (queue.length) {
        const command = queue.shift()!
        const previous = current.frame
        if (command.type === 'configure' && !same(current.parameters, command.parameters)) {
          const next = await configure(previous, command.parameters)
          if (closed) return
          if (!next) throw new Error('Missing configuration response')
          checkOpening(next, command.parameters, previous)
          current = next
        } else {
          // A burst can return to the acknowledged settings before it is sent.
          // Still request an authoritative release, invalidating the old interval.
          const action: Action = command.type === 'configure' ? { type: 'reset' } : command
          const next = await send(previous, action)
          if (closed) return
          if (!accepts(previous.snapshot, next.snapshot, action) || !validFrame(next)
              || next.snapshot.time_s > current.duration_s || next.snapshot.height_m > current.parameters.height_m) {
            throw new Error('Unexpected playback response')
          }
          current = { ...current, frame: next }
          if (next.contact && !queue.some(c => c.type === 'configure')) contact(next.snapshot)
        }
        if (!queue.length) display(current)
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
    change(edit: Partial<Parameters>) {
      const parameters = { ...desired, ...edit }
      if (closed || same(parameters, desired)) return false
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
