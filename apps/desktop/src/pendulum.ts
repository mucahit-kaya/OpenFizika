import { gravity, type LocationId } from './locations.js'

export type PendulumParameters = Readonly<{
  length_m: number
  initial_angle_rad: number
  location: LocationId
}>

export type PendulumSample = Readonly<{
  time_s: number
  angle_rad: number
  angular_velocity_rad_s: number
}>

export const lengthControl = { min_m: 0.25, max_m: 2, step_m: 0.05 } as const
export const angleControl = { min_deg: -60, max_deg: 60 } as const

// This is the desktop input boundary. The physical model need not quantize length.
export function pendulumParameters(length_m: number, degrees: number, location: LocationId): PendulumParameters {
  const { min_m, max_m, step_m } = lengthControl
  const steps = (length_m - min_m) / step_m
  if (!Number.isFinite(length_m) || length_m < min_m || length_m > max_m
      || Math.abs(steps - Math.round(steps)) > 1e-12
      || !Number.isInteger(degrees) || degrees < angleControl.min_deg || degrees > angleControl.max_deg
      || typeof location !== 'string' || !Object.hasOwn(gravity, location)) {
    throw new RangeError('Invalid pendulum controls')
  }
  return { length_m, initial_angle_rad: degrees * Math.PI / 180, location }
}

export const pendulumDefaults = pendulumParameters(1, 30, 'earth')

export function validPendulumSample(sample: PendulumSample) {
  return Number.isFinite(sample.time_s) && sample.time_s >= 0
    && Number.isFinite(sample.angle_rad) && Number.isFinite(sample.angular_velocity_rad_s)
}

export function peakSpeed(p: PendulumParameters) {
  return 2 * Math.sqrt(gravity[p.location] / p.length_m) * Math.sin(Math.abs(p.initial_angle_rad) / 2)
}

// Reserve space beyond the physical extrema, including between grid knots.
export function signedDomain(peak: number): readonly [number, number] {
  if (peak === 0) return [-1, 1]
  const step = 10 ** (Math.floor(Math.log10(peak)) - 1)
  const limit = Math.ceil(peak * 1.06 / step) * step
  return [-limit, limit]
}

export function sameSettings(a: PendulumParameters, b: PendulumParameters) {
  return a.location === b.location && a.length_m === b.length_m && a.initial_angle_rad === b.initial_angle_rad
}
