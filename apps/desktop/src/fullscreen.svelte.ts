import { onMount } from 'svelte'
import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

// One controller for the window. Do not mount another one on experiment changes.
export function fullscreenWindow() {
  let active = $state(false)
  let available = $state(false)
  let failed = $state(false)
  let busy = false
  let disposed = false
  let revision = 0
  let native: ReturnType<typeof getCurrentWindow> | undefined
  let refresh: ReturnType<typeof setTimeout>
  let dismiss: ReturnType<typeof setTimeout>

  function notify() {
    failed = true
    clearTimeout(dismiss)
    dismiss = setTimeout(() => { failed = false }, 5000)
  }

  async function sync() {
    const id = ++revision
    try {
      const current = native ? await native.isFullscreen() : !!document.fullscreenElement
      if (!disposed && id === revision) active = current
    } catch {
      if (!disposed && id === revision) notify()
    }
  }

  function schedule() {
    clearTimeout(refresh)
    refresh = setTimeout(sync, 120)
  }

  onMount(() => {
    if (isTauri()) {
      try { native = getCurrentWindow() }
      catch { notify(); return () => clearTimeout(dismiss) }
    }
    available = !!native || !!document.fullscreenEnabled
    void sync()
    document.addEventListener('fullscreenchange', sync)
    window.addEventListener('focus', schedule)
    window.addEventListener('resize', schedule)
    return () => {
      disposed = true
      document.removeEventListener('fullscreenchange', sync)
      window.removeEventListener('focus', schedule)
      window.removeEventListener('resize', schedule)
      clearTimeout(refresh)
      clearTimeout(dismiss)
    }
  })

  async function toggle(exitOnly = false) {
    if (!available || busy || disposed) return
    busy = true
    failed = false
    ++revision
    try {
      if (native) {
        const current = await native.isFullscreen()
        if (!disposed && (current || !exitOnly)) await native.setFullscreen(!current)
      } else if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (!exitOnly) {
        // Browser user activation must still be live when requesting full screen.
        await document.documentElement.requestFullscreen()
      }
    } catch {
      if (!disposed) notify()
    } finally {
      if (!disposed) {
        await sync()
        if (native && !disposed) schedule()
      }
      busy = false
    }
  }

  return {
    get active() { return active },
    get available() { return available },
    get failed() { return failed },
    toggle,
  }
}
