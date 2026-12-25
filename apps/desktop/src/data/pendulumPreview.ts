import { gravity } from '../locations.js'
import { pendulumDefaults, peakSpeed, type PendulumParameters, type PendulumSample } from '../pendulum.js'
import type { Curve, Frame, Opening, Transport, Version } from '../pendulumPlayback.js'

type Quarter = { period_s: number; samples: [number, number][] }

export function readTable(raw: string): Quarter[] {
  const rows: Quarter[] = JSON.parse(raw)
  if (!Array.isArray(rows) || rows.length !== 60) throw new Error('Invalid pendulum table')
  let previous = 2 * Math.PI / Math.sqrt(9.81)
  for (const [index, row] of rows.entries()) {
    const angle = (index + 1) * Math.PI / 180
    const peak = peakSpeed({ ...pendulumDefaults, initial_angle_rad: angle })
    const { period_s, samples } = row
    if (!Number.isFinite(period_s) || period_s <= previous || period_s > 2.16
        || !Array.isArray(samples) || samples.length !== 129) throw new Error('Invalid quarter')
    previous = period_s
    for (const [i, pair] of samples.entries()) {
      const [a, w] = pair
      if (pair.length !== 2 || !Number.isFinite(a) || !Number.isFinite(w)
          || Math.abs(Math.hypot(2 * Math.sqrt(9.81) * Math.sin(a / 2), w) - peak) > 1e-8
          || (i === 0 && (Math.abs(a - angle) > 1e-14 || w !== 0))
          || (i === 128 && (Math.abs(a) > 1e-12 || Math.abs(w + peak) > 1e-8))
          || (i > 0 && (a >= samples[i-1][0] || w >= samples[i-1][1]))) throw new Error('Invalid knot')
    }
  }
  return rows
}

export function sampler(rows: Quarter[], p: PendulumParameters) {
  const sign = Math.sign(p.initial_angle_rad)
  const factor = Math.sqrt((gravity[p.location] / p.length_m) / 9.81)
  const row = rows[Math.round(Math.abs(p.initial_angle_rad) * 180 / Math.PI) - 1]
  const period_s = sign === 0 ? null : row.period_s / factor

  function sample(time_s: number): PendulumSample {
    if (!Number.isFinite(time_s) || time_s < 0) throw new RangeError('Invalid time')
    if (period_s === null) return { time_s, angle_rad: 0, angular_velocity_rad_s: 0 }
    if (time_s / period_s > 1e6) throw new Error('pendulum_range')
    const phase = ((time_s % period_s) / period_s) * 4
    const quarter = Math.min(3, Math.floor(phase))
    const index = (quarter % 2 ? quarter + 1 - phase : phase - quarter) * 128
    const left = Math.min(127, Math.floor(index))
    const value = (k: number) => row.samples[left][k]
      + (index - left) * (row.samples[left + 1][k] - row.samples[left][k])
    return {
      time_s,
      angle_rad: sign * (quarter === 1 || quarter === 2 ? -1 : 1) * value(0),
      angular_velocity_rad_s: sign * (quarter >= 2 ? -1 : 1) * factor * value(1),
    }
  }
  return { period_s, sample }
}

export function preview(raw: string, clock = () => performance.now() / 1000) {
  const rows = readTable(raw)
  let model = sampler(rows, pendulumDefaults)
  let anchor = 0
  let frame: Frame = {
    snapshot: { run_id: 1, generation: 0, sequence: 0, ...model.sample(0) }, rate: 1, playing: false,
  }
  function window(version: Version, start_s: number): Curve {
    const period = model.period_s
    let end_s = start_s + 20
    if (period !== null) {
      end_s = Math.min(end_s, period * 1e6)
      if (end_s / period > 1e6) end_s -= end_s * Number.EPSILON
    }
    const samples = Array.from({ length: 801 }, (_, i) =>
      model.sample(i === 800 ? end_s : start_s + (end_s - start_s) * i / 800))
    return { version, start_s, end_s, samples }
  }
  function opening(parameters: PendulumParameters): Opening {
    const { run_id, generation, sequence } = frame.snapshot
    return { parameters, gravity_m_s2: gravity[parameters.location], period_s: model.period_s,
      frame, window: window({ run_id, generation, sequence }, 0) }
  }
  function check(v: Version) {
    const s = frame.snapshot
    if (v.run_id !== s.run_id || v.generation !== s.generation || v.sequence !== s.sequence) {
      throw new Error('Stale preview command')
    }
  }
  function position(v: Version, time: number) {
    frame = { rate: frame.rate, playing: false, snapshot: {
      run_id: v.run_id, generation: v.generation + 1, sequence: 0, ...model.sample(time),
    } }
  }
  const api: Transport = {
    async window(v, start) { check(v); return window(v, start) },
    async configure(v, p) {
      check(v)
      model = sampler(rows, p)
      position(v, 0)
      return opening(p)
    },
    async control(v, action) {
      check(v)
      if (action.type === 'seek' || action.type === 'reset') {
        position(v, action.type === 'seek' ? action.time_s : 0)
      } else {
        const now = clock()
        const elapsed = frame.playing ? (now - anchor) * frame.rate : 0
        const time = frame.snapshot.time_s + elapsed + (action.type === 'step' ? 0.1 : 0)
        frame = {
          snapshot: { ...v, sequence: v.sequence + 1, ...model.sample(time) },
          rate: action.type === 'rate' ? action.rate : frame.rate,
          playing: action.type === 'play' || (frame.playing && action.type !== 'pause' && action.type !== 'step'),
        }
        anchor = now
      }
      return frame
    },
  }
  return { initial: opening(pendulumDefaults), api }
}
