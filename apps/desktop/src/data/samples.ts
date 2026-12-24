import type { Action, Frame, Sample, Send } from '../playback'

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
  const b = samples[right]
  const fraction = (time - a.time_s) / (b.time_s - a.time_s)
  return {
    time_s: time,
    height_m: a.height_m + fraction * (b.height_m - a.height_m),
    velocity_m_s: a.velocity_m_s + fraction * (b.velocity_m_s - a.velocity_m_s),
  }
}

export function preview(raw: string, clock = () => performance.now()) {
  const trajectory = readSamples(raw)
  const end = trajectory.at(-1)!.time_s
  const frame: Frame = {
    snapshot: { ...trajectory[0], run_id: 1, generation: 0, sequence: 0 },
    playing: false, rate: 1, contact: false,
  }
  let last = 0
  const send: Send = async ({ snapshot, playing, rate }, action: Action) => {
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
  return { trajectory, frame, send }
}
