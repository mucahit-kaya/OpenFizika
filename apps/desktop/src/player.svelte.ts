import { onDestroy } from 'svelte'
import { closest, duration } from './data/samples'

// Temporary playback for a bundled example. The display sample never drives the clock.
export function createPlayer() {
  let elapsed = $state(0)
  let playing = $state(false)
  let rate = $state(1)
  let last = 0
  let frame = 0
  const sample = $derived(closest(elapsed))

  function pause() {
    playing = false
    cancelAnimationFrame(frame)
  }

  function advance(now: number) {
    elapsed = Math.min(duration, elapsed + (now - last) * rate / 1000)
    last = now
    if (elapsed === duration) pause()
  }

  function tick() {
    advance(performance.now())
    if (playing) frame = requestAnimationFrame(tick)
  }

  function toggle() {
    if (playing) {
      pause()
    } else if (!document.hidden) {
      if (elapsed === duration) elapsed = 0
      last = performance.now()
      playing = true
      frame = requestAnimationFrame(tick)
    }
  }

  function seek(time: number) {
    pause()
    elapsed = Math.min(duration, Math.max(0, time))
  }

  onDestroy(pause)
  return {
    get sample() { return sample },
    get playing() { return playing },
    get finished() { return elapsed === duration },
    get elapsed() { return elapsed },
    get rate() { return rate },
    setRate(value: number) {
      if (playing) advance(performance.now())
      rate = value
    },
    step() { seek(elapsed + 0.1) },
    toggle, pause, seek,
  }
}
