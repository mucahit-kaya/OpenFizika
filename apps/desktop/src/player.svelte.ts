import { invoke, isTauri } from '@tauri-apps/api/core'
import { onDestroy } from 'svelte'
import { checkOpening, controls, type Action, type Frame, type Opening, type Sample, type Send } from './playback'
import { text } from './text'

const nativeSend: Send = ({ snapshot }, action) => {
  const { run_id, generation, sequence } = snapshot
  return invoke<Frame>('control_drop', { version: { run_id, generation, sequence }, action })
}

async function open(native: boolean) {
  if (native) return { ...await invoke<Opening>('open_drop'), send: nativeSend }
  const { preview } = await import('./data/samples')
  const csv = await import('./data/earth-40m.csv?raw')
  return preview(csv.default)
}

export function createPlayer() {
  const native = isTauri()
  let trajectory = $state.raw<Sample[]>([])
  let frame = $state.raw<Frame>()
  let error = $state('')
  let contactId = $state('')
  let channel: ReturnType<typeof controls> | undefined
  let animation = 0
  let destroyed = false
  let wantsPlay = false
  let seeking: number | undefined
  const duration = $derived(trajectory.at(-1)?.time_s ?? 0)
  const finished = $derived(frame?.snapshot.time_s === duration)

  function request(action: Action) {
    cancelAnimationFrame(animation)
    channel?.request(action)
  }

  function display(next: Frame) {
    if (frame?.snapshot.generation !== next.snapshot.generation && !next.contact) contactId = ''
    frame = next
    seeking = undefined
    wantsPlay = next.playing
    if (next.playing) {
      if (document.hidden) pause()
      else animation = requestAnimationFrame(() => request({ type: 'tick' }))
    }
  }

  function pause() {
    if (!wantsPlay) return
    wantsPlay = false
    request({ type: 'pause' })
  }

  function fail(reason: unknown) {
    cancelAnimationFrame(animation)
    wantsPlay = false
    error = native ? text.nativeError : text.previewError
    if (typeof reason === 'string') error += ' ' + reason
  }

  async function start() {
    channel?.close()
    error = ''
    frame = undefined
    contactId = ''
    try {
      const session = await open(native)
      if (destroyed) return
      checkOpening(session)
      trajectory = session.trajectory
      channel = controls(session.frame, session.send, display, snapshot => {
        contactId = [snapshot.run_id, snapshot.generation, snapshot.sequence].join('-')
      }, fail)
      display(session.frame)
    } catch (reason) {
      if (!destroyed) fail(reason)
    }
  }

  void start()
  onDestroy(() => {
    destroyed = true
    cancelAnimationFrame(animation)
    channel?.close()
  })

  function seek(t: number) {
    if (!Number.isFinite(t)) return
    wantsPlay = false
    seeking = Math.max(0, Math.min(duration, t))
    request({ type: 'seek', time_s: seeking })
  }

  return {
    get source() { return native ? text.nativeSource : text.previewSource },
    get error() { return error },
    get frame() { return frame },
    get trajectory() { return trajectory },
    get duration() { return duration },
    get finished() { return finished },
    get contactId() { return contactId },
    seek, pause, retry: start,
    seekBy(delta: number) { seek((seeking ?? frame!.snapshot.time_s) + delta) },
    reset() {
      wantsPlay = false
      seeking = 0
      request({ type: 'reset' })
    },
    step() {
      wantsPlay = false
      request({ type: 'step' })
    },
    setRate(rate: number) { request({ type: 'rate', rate }) },
    toggle() {
      if (wantsPlay) return pause()
      if (document.hidden) return
      wantsPlay = true
      request({ type: (seeking ?? frame!.snapshot.time_s) === duration ? 'replay' : 'play' })
    },
  }
}
