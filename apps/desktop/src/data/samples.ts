import { gravity } from '../locations.js'
import type { Action, Configure, Opening, Parameters, Sample, Send } from '../playback.js'

export function readSamples(raw: string): Sample[] {
  const [header, ...rows] = raw.trim().split(/\r?\n/)
  if (header !== 'time_s,height_m,velocity_m_s' || rows.length < 2) {
    throw new Error('Invalid free-fall sample file')
  }

  let previous = -Infinity
  return rows.map((row, i) => {
    const cells = row.split(',')
    const [time_s, height_m, velocity_m_s] = cells.map(Number)
    if (cells.length !== 3 || cells.some(cell => !cell.trim() || !Number.isFinite(Number(cell)))
        || (i === 0 && time_s !== 0) || time_s <= previous || height_m < 0) {
      throw new Error(`Invalid free-fall sample on line ${i + 2}`)
    }
    previous = time_s
    return { time_s, height_m, velocity_m_s }
  })
}

// Browser preview only. Interpolate the fixture at the clock time, including
// the short interval between the last centisecond and first contact.
export function interpolate(samples: Sample[], time: number): Sample {
  let left = 0
  let right = samples.length - 1
  if (time >= samples[right].time_s) return samples[right]
  while (right - left > 1) {
    const mid = Math.floor((left + right) / 2)
    if (samples[mid].time_s <= time) left = mid
    else right = mid
  }
  const a = samples[left]
  if (a.time_s === time) return a
  const b = samples[right]
  const fraction = (time - a.time_s) / (b.time_s - a.time_s)
  return {
    time_s: time,
    height_m: a.height_m + fraction * (b.height_m - a.height_m),
    velocity_m_s: a.velocity_m_s + fraction * (b.velocity_m_s - a.velocity_m_s),
  }
}

// Similarity scaling is specific to release from rest under uniform gravity
// without drag. Always scale the original fixture, never a previous preview.
function scaled(reference: Sample[], parameters: Parameters, generation: number, rate: number): Opening {
  const gravity_m_s2 = gravity[parameters.location]
  const r = parameters.height_m / 40
  const k = Math.sqrt(r * gravity.earth / gravity_m_s2)
  const trajectory = reference.map(p => ({
    time_s: k * p.time_s,
    height_m: r * p.height_m,
    velocity_m_s: r * p.velocity_m_s / k,
  }))
  const duration_s = trajectory.at(-1)!.time_s
  const trail = Array.from({ length: Math.ceil(duration_s * 4) },
    (_, i) => interpolate(trajectory, i / 4))
  return {
    parameters, gravity_m_s2, duration_s, trajectory, trail,
    frame: {
      snapshot: { ...trajectory[0], run_id: 1, generation, sequence: 0 },
      playing: false, rate, contact: false,
    },
  }
}

export function preview(raw: string, clock = () => performance.now()) {
  const reference = readSamples(raw)
  let view = scaled(reference, { height_m: 40, location: 'earth' }, 0, 1)
  const configure: Configure = async (frame, parameters) => {
    view = scaled(reference, parameters, frame.snapshot.generation + 1, frame.rate)
    return view
  }
  let last = 0
  const send: Send = async ({ snapshot, playing, rate }, action: Action) => {
    const { trajectory, duration_s: end } = view
    const now = clock()
    let { run_id, generation, sequence, time_s } = snapshot
    let contact = false
    if (action.type === 'seek' || action.type === 'reset' || action.type === 'replay') {
      generation++
      sequence = 0
      time_s = action.type === 'seek' ? action.time_s : 0
      playing = action.type === 'replay'
    } else {
      sequence++
      if (playing) time_s += (now - last) * rate / 1000
      if (action.type === 'step') time_s += 0.1
      if (action.type === 'rate') rate = action.rate
      if (action.type === 'play') playing = true
      if (action.type === 'pause' || action.type === 'step') playing = false
      contact = snapshot.time_s < end && time_s >= end
    }
    last = now
    return {
      snapshot: { run_id, generation, sequence, ...interpolate(trajectory, time_s) },
      playing: playing && time_s < end, rate, contact,
    }
  }
  return { ...view, send, configure }
}
