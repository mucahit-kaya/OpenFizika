import type { Sample } from './playback.js'

// Interpolate validated samples on their own time grid. Keep the last
// pre-impact reading when the shared clock continues past this landing.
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
