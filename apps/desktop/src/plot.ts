export type Point = Readonly<{ time_s: number; value: number }>
export type Domain = readonly [minimum: number, maximum: number]

// Constant series still need a finite display span, including the stationary case.
export function scale([min, max]: Domain, from: number, to: number) {
  if (min === max) {
    const padding = Math.max(1, Math.abs(min) * 0.1)
    min -= padding
    max += padding
  }
  const span = max - min
  if (!(span > 0) || !Number.isFinite(span)) throw new RangeError('Invalid plot domain')

  function position(value: number) {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError('Point outside plot domain')
    }
    return from + ((value - min) / span) * (to - from)
  }

  function ticks(intervals: number) {
    const values = Array.from({ length: intervals + 1 }, (_, i) =>
      i === intervals ? max : min + span * (i / intervals))
    if (min < 0 && max > 0) {
      // Keep zero explicit even for asymmetric domains.
      const nearest = Math.round(-min / span * intervals)
      values[Math.max(1, Math.min(intervals - 1, nearest))] = 0
    }
    return values
  }
  return { position, ticks }
}
