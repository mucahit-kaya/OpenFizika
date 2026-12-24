export type Sample = Readonly<{
  time_s: number
  height_m: number
  velocity_m_s: number
}>

export type Version = { run_id: number; generation: number; sequence: number }
export type Snapshot = Sample & Version
export type Frame = { snapshot: Snapshot; playing: boolean; rate: number; contact: boolean }
export type Opening = { frame: Frame; trajectory: Sample[] }
export type Action =
  | { type: 'tick' | 'play' | 'pause' | 'step' | 'reset' | 'replay' }
  | { type: 'seek'; time_s: number }
  | { type: 'rate'; rate: number }
export type Send = (frame: Frame, action: Action) => Promise<Frame>

export function accepts(current: Version, next: Version, action: Action): boolean {
  if (next.run_id !== current.run_id || !Number.isSafeInteger(next.sequence)
      || !Number.isSafeInteger(next.generation)) return false
  if (action.type === 'seek' || action.type === 'reset' || action.type === 'replay') {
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

export function checkOpening({ trajectory, frame }: Opening) {
  if (trajectory.length < 2 || trajectory.length > 302 || trajectory[0].time_s !== 0
      || !trajectory.every((p, i) => validPoint(p) && (!i || p.time_s > trajectory[i - 1].time_s))
      || !Number.isSafeInteger(frame.snapshot.run_id) || frame.snapshot.run_id < 1
      || frame.snapshot.generation !== 0 || frame.snapshot.sequence !== 0
      || frame.playing || frame.contact || !validFrame(frame)
      || frame.snapshot.time_s !== 0) throw new Error('Invalid initial free-fall data')
}

// Serialize commands against the last acknowledgement, even if a newer user
// intent supersedes its display. Contact is delivered once before moving on.
export function controls(
  initial: Frame, send: Send, display: (frame: Frame) => void,
  contact: (snapshot: Snapshot) => void, fail: (error: unknown) => void,
) {
  let current = initial
  let busy = false
  let closed = false
  const queue: Action[] = []

  async function drain() {
    busy = true
    try {
      while (queue.length) {
        const action = queue.shift()!
        const next = await send(current, action)
        if (closed) return
        if (!accepts(current.snapshot, next.snapshot, action) || !validFrame(next)) {
          throw new Error('Unexpected playback response')
        }
        current = next
        if (next.contact) contact(next.snapshot)
        if (!queue.length) display(next)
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
    close() {
      closed = true
      queue.length = 0
    },
  }
}
