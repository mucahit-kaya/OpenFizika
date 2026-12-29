import type { Bookmark } from './academy/study.svelte'
import { invoke, isTauri } from '@tauri-apps/api/core'
import type { LocationId } from './locations'
import { openNative } from './opens'
import { onMount } from 'svelte'
import {
  checkOpening, controls, type Action, type Configure, type DropView, type Frame, type Opening,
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

export function createPlayer(resume?: Bookmark<Parameters>) {
  const native = typeof window !== 'undefined' && isTauri()
  let view = $state.raw<DropView>()
  let saved: { parameters: Parameters; time: number; rate: number } | undefined
  let switching = false
  let arrivals = $state.raw<LocationId[]>([])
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

  function display(next: DropView) {
    const { frame } = next
    if (view?.frame.snapshot.generation !== frame.snapshot.generation && !frame.contact) contactId = ''
    view = next
    switching = false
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

  function change(edit: Partial<Parameters> & { companion?: LocationId }) {
    if (switching || !channel?.change(edit)) return
    cancelAnimationFrame(animation)
    pending = true
    wantsPlay = false
    seeking = undefined
  }

  function compare(first: LocationId, last: LocationId) {
    if (!view || !channel || switching || error) return
    if (!saved) {
      const { frame, parameters } = view
      saved = { parameters, time: frame.snapshot.time_s, rate: frame.rate }
    }
    change({ location: last, companion: first })
    switching = !view.companion
  }

  function restoreDrop() {
    if (!saved || pending || !channel) return
    const { parameters, time, rate } = saved
    saved = undefined
    change({ ...parameters, companion: undefined })
    switching = true
    // The queue publishes only after all three acknowledgements. Seek
    // pauses silently even if the single drop was playing on entry.
    request({ type: 'seek', time_s: time })
    request({ type: 'rate', rate })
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
    saved = undefined
    switching = false
    arrivals = []
    contactId = ''
    try {
      const session = await open(native)
      runId = session.frame.snapshot.run_id
      if (destroyed) return release()
      checkOpening(session)
      channel = controls(session, session.send, session.configure, display, (snapshot, locations) => {
        arrivals = locations
        contactId = [snapshot.run_id, snapshot.generation, snapshot.sequence].join('-')
      }, fail)
      if (resume) {
        const { parameters, time } = resume
        resume = undefined
        channel.change(parameters)
        request({ type: 'seek', time_s: time })
      } else display(session)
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
    get companion() { return view?.companion },
    get arrivals() { return contactId ? arrivals : [] },
    compare, restoreDrop,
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
    setRate(rate: number) { if (!switching) request({ type: 'rate', rate }) },
    toggle() {
      if (wantsPlay) return pause()
      if (document.hidden) return
      wantsPlay = true
      request({ type: (seeking ?? view!.frame.snapshot.time_s) === duration ? 'replay' : 'play' })
    },
  }
}
