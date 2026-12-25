import { invoke, isTauri } from '@tauri-apps/api/core'
import { openNative } from './opens'
import { onMount } from 'svelte'
import {
  checkOpening, controls, type Action, type Configure, type Frame, type Opening,
  type Parameters, type Send,
} from './playback'

function version({ snapshot }: Frame) {
  const { run_id, generation, sequence } = snapshot
  return { run_id, generation, sequence }
}

const nativeSend: Send = (frame, action) =>
  invoke('control_drop', { version: version(frame), action })

const nativeConfigure: Configure = (frame, parameters) =>
  invoke('configure_drop', { version: version(frame), parameters })

async function open(native: boolean) {
  if (native) {
    return { ...await openNative(() => invoke<Opening>('open_drop')), send: nativeSend, configure: nativeConfigure }
  }
  const { preview } = await import('./data/samples')
  const csv = await import('./data/earth-40m.csv?raw')
  return preview(csv.default)
}

export function createPlayer() {
  const native = typeof window !== 'undefined' && isTauri()
  let view = $state.raw<Opening>()
  let error = $state<'nativeError' | 'previewError'>()
  let contactId = $state('')
  let pending = $state(false)
  let channel: ReturnType<typeof controls> | undefined
  let runId: number | undefined
  function release() {
    if (native && runId !== undefined) void invoke('close_experiment', { runId }).catch(() => {})
    runId = undefined
  }
  let animation = 0
  let destroyed = false
  let wantsPlay = false
  let seeking: number | undefined
  const duration = $derived(view?.duration_s ?? 0)
  const finished = $derived(view?.frame.snapshot.time_s === duration)
  const trajectory = $derived(view?.trajectory)
  const previewTrail = $derived(view?.trail)
  const trace = $derived(previewTrail ?? trajectory?.filter(s => Number.isInteger(s.time_s * 4)) ?? [])

  function request(action: Action) {
    cancelAnimationFrame(animation)
    channel?.request(action)
  }

  function display(next: Opening) {
    const { frame } = next
    if (view?.frame.snapshot.generation !== frame.snapshot.generation && !frame.contact) contactId = ''
    view = next
    pending = false
    seeking = undefined
    wantsPlay = frame.playing
    if (frame.playing) {
      if (document.hidden) pause()
      else animation = requestAnimationFrame(() => request({ type: 'tick' }))
    }
  }

  function pause() {
    if (!wantsPlay) return false
    wantsPlay = false
    request({ type: 'pause' })
    return true
  }

  function change(edit: Partial<Parameters>) {
    if (!channel?.change(edit)) return
    cancelAnimationFrame(animation)
    pending = true
    wantsPlay = false
    seeking = undefined
  }

  function fail() {
    cancelAnimationFrame(animation)
    wantsPlay = false
    error = native ? 'nativeError' : 'previewError'
  }

  async function start() {
    channel?.close()
    release()
    error = undefined
    view = undefined
    contactId = ''
    try {
      const session = await open(native)
      runId = session.frame.snapshot.run_id
      if (destroyed) return release()
      checkOpening(session)
      channel = controls(session, session.send, session.configure, display, snapshot => {
        contactId = [snapshot.run_id, snapshot.generation, snapshot.sequence].join('-')
      }, fail)
      display(session)
    } catch {
      if (!destroyed) fail()
    }
  }

  onMount(() => {
    void start()
    return () => {
      destroyed = true
      cancelAnimationFrame(animation)
      channel?.close()
      release()
    }
  })

  function seek(t: number) {
    if (pending || !Number.isFinite(t)) return
    wantsPlay = false
    seeking = Math.max(0, Math.min(duration, t))
    request({ type: 'seek', time_s: seeking })
  }

  return {
    preview: !native,
    get error() { return error },
    get frame() { return view?.frame },
    get parameters() { return view?.parameters },
    get gravity() { return view?.gravity_m_s2 },
    get pending() { return pending },
    get trajectory() { return trajectory ?? [] },
    get trace() { return trace },
    get duration() { return duration },
    get finished() { return finished },
    get contactId() { return contactId },
    seek, pause, change, retry: start,
    adjustHeight(delta: number) {
      if (channel) change({ height_m: Math.max(1, Math.min(50, channel.desired.height_m + delta)) })
    },
    seekBy(delta: number) { seek((seeking ?? view!.frame.snapshot.time_s) + delta) },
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
      request({ type: (seeking ?? view!.frame.snapshot.time_s) === duration ? 'replay' : 'play' })
    },
  }
}
