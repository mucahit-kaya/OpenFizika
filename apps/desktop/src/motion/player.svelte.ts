import { onMount } from 'svelte'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { openNative } from '../opens'
import { checkOpening, checkFrame, fromTable, previewFrame, defaults,
  type Spec, type Kind, type Opening, type Action, type Frame } from './model'

export function createMotion(kind: Kind) {
  const native = typeof window !== 'undefined' && isTauri()
  let spec = $state.raw<Spec>(defaults[kind])
  let data = $state.raw<Opening>()
  let frame = $state.raw<Frame>()
  let pending = $state(true)
  let error = $state<'nativeError' | 'previewError'>()
  let epoch = 0, raf = 0, last = 0
  let busy = false
  let queue: Action[] = []
  let runId: number | undefined
  function close(id?: number) {
    if (native && id) void invoke('close_experiment', {runId:id}).catch(() => {})
  }
  function dispose() {
    epoch++
    cancelAnimationFrame(raf)
    queue = []
    busy = false
    close(runId)
    runId = undefined
  }
  function fail() {
    dispose()
    pending = false
    error = native ? 'nativeError' : 'previewError'
  }

  async function configure(next: Spec) {
    dispose()
    const token = epoch
    spec = next
    pending = true
    error = undefined
    try {
      const result = native
        ? await openNative(() => token === epoch ? invoke<Opening>('open_motion', {spec:next}) : Promise.resolve(undefined))
        : fromTable(next, JSON.parse((await import('../data/motion.json?raw')).default))
      if (!result) return
      if (token !== epoch) return close(result.frame.version.run_id)
      runId = result.frame.version.run_id
      data = checkOpening(result, next)
      frame = result.frame
      pending = false
      last = performance.now()
    } catch { if (token === epoch) fail() }
  }

  async function drain() {
    if (pending || busy || !frame || !data || error) return
    const action = queue.shift()
    if (!action) return
    const token = epoch
    busy = true
    try {
      const now = performance.now()
      const next = native
        ? await invoke<Frame>('control_motion', {version:frame.version, action})
        : previewFrame(data.trajectory, frame, action, (now-last)/1000, kind)
      if (token !== epoch) return
      last = now
      frame = checkFrame(next,frame.sample.duration_s,kind,frame,action)
      busy = false
      if (queue.length) void drain()
      else if (frame.playing) raf = requestAnimationFrame(() => send({type:'tick'}))
    } catch { if (token === epoch) fail() }
  }

  function send(action: Action) {
    if (pending || error) return
    cancelAnimationFrame(raf)
    if (action.type === 'seek' && queue.at(-1)?.type === 'seek') queue.pop()
    queue.push(action)
    void drain()
  }
  onMount(() => {
    void configure(spec)
    return dispose
  })
  return {
    get frame() { return frame },
    get data() { return data },
    get spec() { return spec },
    get error() { return error },
    get pending() { return pending },
    preview: !native, configure, send,
    retry: () => configure(spec),
    pause: () => send({type:'pause'}),
    seek: (time_s: number) => send({type:'seek',time_s}),
  }
}
