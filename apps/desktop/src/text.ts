export const text = {
  experiment: 'Free fall',
  question: 'How high is the ball halfway through the fall?',
  nativeSource: 'C++ model',
  previewSource: 'Browser preview · Interpolated CSV',
  nativeError: 'The native experiment could not run.',
  previewError: 'The browser preview could not load.',
  retry: 'Retry',
  loading: 'Loading free fall…',
  contact: 'Ground contact',
  board: 'Board mode',
  light: 'Switch to light theme',
  dark: 'Switch to dark theme',
  conditions: 'Initial conditions',
  height: 'Height',
  release: 'Release height',
  lower: 'Decrease release height by 1 m',
  raise: 'Increase release height by 1 m',
  location: 'Location',
  earth: 'Earth',
  moon: 'Moon',
  mars: 'Mars',
  gravity: 'Gravity',
  drag: 'Air resistance',
  none: 'None',
  speed: 'Speed',
  velocity: 'Vertical velocity',
  time: 'Time',
  measurements: 'Measurements',
  elapsed: 'Elapsed',
  predicted: 'Predicted',
  settings: 'Display',
  vector: 'Velocity arrow',
  trail: 'Motion trail',
  guide: 'Height guide',
  landscape: 'Landscape',
  rate: 'Playback speed',
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay',
  reset: 'Reset',
  step: 'Advance 0.1 seconds',
  halfway: 'Halfway',
  timeline: 'Simulation time',
  ground: 'Ground',
}

const twoPlaces = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const threePlaces = new Intl.NumberFormat('en', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
export const format = (value: number) => twoPlaces.format(value)
export const formatTime = (seconds: number) => threePlaces.format(seconds)

// Keep a positive height distinct from ground even below display precision.
export function formatHeight(metres: number, spoken = false) {
  if (metres > 0 && metres < 0.01) return spoken ? 'less than 0.01' : '<0.01'
  return format(metres === 0 ? 0 : metres)
}

const axis = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
export const tickLabel = (value: number) => axis.format(value)
export const ticks = (maximum: number, intervals: number) =>
  Array.from({ length: intervals + 1 }, (_, i) => maximum * (i / intervals))
