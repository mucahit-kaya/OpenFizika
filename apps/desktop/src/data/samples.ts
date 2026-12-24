import csv from './earth-40m.csv?raw'

export type Sample = Readonly<{
  time_s: number
  height_m: number
  velocity_m_s: number
}>

function readSamples(raw: string): Sample[] {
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

export const samples = readSamples(csv)
export const duration = samples[samples.length - 1].time_s
export const startHeight = samples[0].height_m
export const maxSpeed = Math.max(...samples.map(s => Math.abs(s.velocity_m_s)))

export function closest(time: number): Sample {
  let left = 0
  let right = samples.length - 1
  while (right - left > 1) {
    const mid = Math.floor((left + right) / 2)
    if (samples[mid].time_s < time) left = mid
    else right = mid
  }
  return time - samples[left].time_s < samples[right].time_s - time
    ? samples[left] : samples[right]
}
