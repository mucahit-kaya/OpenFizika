import type { LocationId } from '@desktop/locations'
import type { experiments } from './wiki'

export type Settings = { location: LocationId; height: number; length: number; angle: number }
export type Reading = { value: number; velocity: number }
export type Run = {
  end: number
  period?: number | null
  sample: (time: number) => Reading
}

// Only the selected experiment fetches its data. Sample in SI, convert on display.
export async function loadPreview(kind: typeof experiments[number]) {
  if (kind === 'free-fall') {
    const [{ preview, interpolate }, { default: csv }] = await Promise.all([
      import('@desktop/data/samples'), import('@desktop/data/earth-40m.csv?raw'),
    ])
    const drop = preview(csv)
    return async ({ location, height }: Settings): Promise<Run> => {
      const view = await drop.configure(drop.frame, { location, height_m: height })
      if (!view) throw Error('Preview configuration failed')
      return {
        end: view.duration_s,
        sample(t) {
          const point = interpolate(view.trajectory, t)
          return { value: point.height_m, velocity: point.velocity_m_s }
        },
      }
    }
  }
  const [{ sampler, readTable }, { pendulumParameters }, { default: json }] = await Promise.all([
    import('@desktop/data/pendulumPreview'), import('@desktop/pendulum'), import('@desktop/data/pendulum.json?raw'),
  ])
  const table = readTable(json)
  return async ({ length, angle, location }: Settings): Promise<Run> => {
    const motion = sampler(table, pendulumParameters(length, angle, location))
    // Display two periods. At equilibrium show five seconds of stationary data.
    return {
      end: motion.period_s === null ? 5 : 2 * motion.period_s,
      period: motion.period_s,
      sample(t) {
        const point = motion.sample(t)
        return { value: point.angle_rad, velocity: point.angular_velocity_rad_s }
      },
    }
  }
}
