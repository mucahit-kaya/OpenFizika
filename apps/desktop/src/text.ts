export const text = {
  experiment: 'Free fall',
  question: 'How high is the ball halfway through the fall?',
  source: 'Precomputed example · Earth, 40 m',
  board: 'Board mode',
  light: 'Switch to light theme',
  dark: 'Switch to dark theme',
  conditions: 'Initial conditions',
  height: 'Height',
  release: 'Release height',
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
