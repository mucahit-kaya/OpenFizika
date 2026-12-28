import type { LocationId } from '../locations'

export type Spec =
  | { kind: 'projectile'; speed: number; angle: number; location: LocationId }
  | { kind: 'spring'; grams: number; stiffness: number; cm: number }
export type Kind = Spec['kind']
export const springCycles = 10
export const defaults = {
  projectile: { kind: 'projectile', speed: 20, angle: 45, location: 'earth' },
  spring: { kind: 'spring', grams: 1000, stiffness: 10, cm: 20 },
} as const satisfies Record<Kind, Spec>

export type Sample = {
  time_s: number; duration_s: number
  x_m: number; y_m: number; vx_m_s: number; vy_m_s: number
}
export type Frame = {
  sample: Sample
  version: { run_id: number; generation: number; sequence: number }
  rate: number; playing: boolean; contact: boolean
}
export type Opening = { spec: Spec; frame: Frame; trajectory: Sample[] }
export type Action = { type: 'play' | 'pause' | 'replay' | 'reset' | 'tick' | 'step' }
  | { type: 'rate'; rate: number } | { type: 'seek'; time_s: number }

function key(s: Spec) {
  return s.kind === 'projectile' ? [s.speed,s.angle,s.location].join('-')
    : [s.grams,s.stiffness,s.cm].join('-')
}

function valid(s: Sample, end: number) {
  return [s.time_s,s.x_m,s.y_m,s.vx_m_s,s.vy_m_s].every(Number.isFinite)
    && s.duration_s === end && s.time_s >= 0 && s.time_s <= end && s.y_m >= 0
}

export function checkFrame(f: Frame, end: number, prev?: Frame, action?: Action) {
  const v = f.version
  const jump = action && ['reset','replay','seek'].includes(action.type)
  if (!Number.isSafeInteger(v.run_id) || v.run_id < 1 ||
    (prev && prev.version.run_id !== v.run_id) ||
    v.generation !== (prev?.version.generation ?? 0) + (jump ? 1 : 0) ||
    v.sequence !== (prev && !jump ? prev.version.sequence+1 : 0) ||
    !valid(f.sample,end) || ![0.25,0.5,1,2].includes(f.rate) ||
    typeof f.playing !== 'boolean' || typeof f.contact !== 'boolean' ||
    (f.playing && f.sample.time_s === end)) throw Error('Invalid motion response')
  return f
}

export function checkOpening(data: Opening, spec: Spec) {
  const { trajectory: points, frame } = data
  const end = frame.sample.duration_s
  const last = points.length - 1
  const spring = spec.kind === 'spring'
  const intervals = spring ? springCycles * 128 : 256
  // The slowest spring (3 kg, 5 N/m) takes just under 49 s for ten cycles.
  const maxDuration = spring ? 49 : 40
  if (data.spec.kind !== spec.kind || key(spec) !== key(data.spec) ||
    !(end > 0 && end < maxDuration) || frame.sample.time_s !== 0 || frame.playing ||
    (last !== intervals && last !== 2 * intervals) ||
    !points.every((s,i) => valid(s,end) && Math.abs(s.time_s - end*i/last) < 1e-10)) {
    throw Error('Invalid motion table')
  }
  checkFrame(frame,end)
  return data
}

type Tables = Record<Kind, { trace: number[][]; scales: Record<string,number[]> }>

export function fromTable(spec: Spec, tables: Tables): Opening {
  const table = tables[spec.kind]
  const [traceDuration,x,y,vx,vy] = table.scales[key(spec)]
  // The offline spring trace spans two periods. Share endpoints between repeats.
  const repeats = spec.kind === 'spring' ? springCycles / 2 : 1
  const duration_s = traceDuration * repeats
  const steps = table.trace.length - 1
  const last = steps * repeats
  const trajectory = Array.from({ length: last + 1 }, (_,i) => {
    const [a,b,c,d] = table.trace[i === last ? steps : i % steps]
    return {
      time_s: duration_s * (i / last), duration_s,
      x_m: a*x, y_m: b*y, vx_m_s: c*vx, vy_m_s: d*vy,
    }
  })
  const version = {run_id: 1, generation: 0, sequence: 0}
  return { spec, trajectory, frame: { sample: trajectory[0], version, playing: false, rate: 1, contact: false } }
}

export function previewFrame(points: Sample[], f: Frame, action: Action, elapsed: number, kind: Kind): Frame {
  const end = f.sample.duration_s
  const jump = ['seek','reset','replay'].includes(action.type)
  let t = f.sample.time_s + (f.playing ? elapsed*f.rate : 0)
  if (jump) t = action.type === 'seek' ? action.time_s : 0
  if (action.type === 'step') t += 0.1
  t = Math.max(0, Math.min(end,t))
  const index = t/end*(points.length-1)
  // Keep exact table knots (including the first crossing) exact after division.
  const pos = Math.abs(index-Math.round(index)) < Number.EPSILON*points.length ? Math.round(index) : index
  const i = Math.floor(pos)
  const a = points[i], b = points[i+1] ?? a
  const mix = (k: keyof Sample) => a[k] + (b[k]-a[k])*(pos-i)
  const sample = { time_s:t, duration_s:end, x_m:mix('x_m'), y_m:mix('y_m'),
    vx_m_s:mix('vx_m_s'), vy_m_s:mix('vy_m_s') }
  const version = { ...f.version, generation:f.version.generation+Number(jump),
    sequence:jump ? 0 : f.version.sequence+1 }
  const playing = t < end && (action.type === 'play' || action.type === 'replay' ||
    (f.playing && (action.type === 'rate' || action.type === 'tick')))
  return { sample, version, playing, rate: action.type === 'rate' ? action.rate : f.rate,
    contact: kind === 'projectile' && !jump && f.sample.time_s < end && t === end }
}
