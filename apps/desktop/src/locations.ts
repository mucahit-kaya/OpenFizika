export const locations = ['earth', 'moon', 'mars'] as const
export type LocationId = typeof locations[number]

// Preset magnitudes in m/s². Native readings come from the accepted configuration.
export const gravity = { earth: 9.81, moon: 1.62, mars: 3.71 } as const satisfies Record<LocationId, number>
