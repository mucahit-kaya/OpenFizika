import type { Bookmark } from './academy/study.svelte'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { onMount } from 'svelte'
import { openNative } from './opens'
import { pendulumDefaults, pendulumParameters } from './pendulum'
import { checkOpening, connect, type Opening, type Action, type Transport } from './pendulumPlayback'
import type { LocationId } from './locations'

async function open(native: boolean) {
  if (native) {
    const initial = await openNative(() => invoke<Opening>('open_pendulum'))
    const api: Transport = {
      configure: (version, parameters) => invoke('configure_pendulum', { version, parameters }),
      control: (version, action) => invoke('control_pendulum', { version, action }),
      window: (version, start) => invoke('pendulum_window', { version, start }),
    }
    return { initial, api }
  }
  const { preview } = await import('./data/pendulumPreview')
  const raw = await import('./data/pendulum.json?raw')
  return preview(raw.default)
}

export function pendulumPlayer(resume?: Bookmark<Opening['parameters']>) {
  const native = typeof window !== 'undefined' && isTauri()
  let view = $state.raw<Opening>()
  let error = $state<'nativeError' | 'previewError' | 'range'>()
  let pending = $state(false)
  let trailStart = $state(0)
  let channel: ReturnType<typeof connect> | undefined
  let animation = 0, disposed = false
  let runId: number | undefined
  let seeking: number | undefined
  let frozen: Opening['window'] | undefined

  function release() {
    cancelAnimationFrame(animation)
    channel?.close()
    channel = undefined
    frozen = undefined
    if (native && runId !== undefined) void invoke('close_experiment', { runId }).catch(() => {})
    runId = undefined
  }

  function fail(reason: unknown) {
    release()
    error = (reason instanceof Error ? reason.message : reason) === 'pendulum_range'
      ? 'range' : native ? 'nativeError' : 'previewError'
  }

  function request(action: Action) {
    cancelAnimationFrame(animation)
    channel?.send(action)
  }

  function pause() {
    if (!channel?.pause()) return
    cancelAnimationFrame(animation)
    // A queued Play may still have the original paused frame on screen.
    return view?.frame
  }

  function display(next: Opening, clearTrail: boolean) {
    view = next
    if (clearTrail) trailStart = next.frame.snapshot.time_s
    pending = false
    seeking = undefined
    if (next.frame.playing) {
      if (document.hidden) pause()
      else animation = requestAnimationFrame(() => request({ type: 'tick' }))
    }
  }

  async function start() {
    error = undefined
    view = undefined
    try {
      const { initial, api } = await open(native)
      runId = initial.frame.snapshot.run_id
      if (disposed) return release()
      checkOpening(initial, pendulumDefaults, !native)
      channel = connect(initial, api, !native, display, fail, () => frozen)
      if (resume) {
        const { parameters, time } = resume
        resume = undefined
        channel.configure(parameters)
        request({ type: 'seek', time_s: time })
      } else display(initial, true)
    } catch (reason) {
      if (!disposed) fail(reason)
    }
  }

  onMount(() => {
    void start()
    return () => { disposed = true; release() }
  })

  function change(edit: { length?: number; degrees?: number; location?: LocationId }) {
    if (!channel) return
    const p = channel.desired
    const next = pendulumParameters(edit.length === undefined ? p.length_m : edit.length / 20,
      edit.degrees ?? Math.round(p.initial_angle_rad * 180 / Math.PI), edit.location ?? p.location)
    if (!channel.configure(next)) return
    cancelAnimationFrame(animation)
    pending = true
    frozen = undefined
    seeking = undefined
  }

  function seek(t: number) {
    if (!view || pending) return
    seeking = t
    request({ type: 'seek', time_s: t })
  }

  return {
    preview: !native, retry: start, pause, change, seek,
    drag(active: boolean) { frozen = active && !pending ? view?.window : undefined },
    get view() { return view },
    get trailStart() { return trailStart },
    get error() { return error },
    get pending() { return pending },
    get restoreDegrees() { return channel?.restoreDegrees },
    adjust(key: 'length' | 'degrees', delta: number) {
      if (!channel) return
      const p = channel.desired
      const current = Math.round(key === 'length' ? p.length_m * 20 : p.initial_angle_rad * 180 / Math.PI)
      const [min, max] = key === 'length' ? [5, 40] : [-60, 60]
      change({ [key]: Math.max(min, Math.min(max, current + delta)) })
    },
    seekBy(delta: number) {
      if (!view) return
      const t = (seeking ?? view.frame.snapshot.time_s) + delta
      seek(Math.min(view.window.end_s, Math.max(view.window.start_s, t)))
    },
    setRate(rate: number) { request({ type: 'rate', rate }) },
    step() { request({ type: 'step' }) },
    reset() { frozen = undefined; seeking = 0; request({ type: 'reset' }) },
    toggle() {
      if (channel?.wantsPlay) return pause()
      if (document.hidden) return
      request({ type: 'play' })
    },
  }
}
