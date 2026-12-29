<script lang="ts">
  import { Pause, Play, RotateCcw, RotateCw, StepForward } from '@lucide/svelte'
  import type { Snippet } from 'svelte'
  import type { Locale } from './locale'
  import { messages } from './text'

  import { command } from './shortcuts'

  type Timeline = {
    start: number
    end: number
    time: number
    valueText: string
    pause: () => void
    drag?: (active: boolean) => void
    seek: (time: number) => void
    seekBy: (delta: number) => void
  }

  let { locale, disabled = false, mode, toggle, reset, step, timeline, children }: {
    locale: Locale
    disabled?: boolean
    mode: 'play' | 'pause' | 'replay'
    toggle: () => void
    reset: () => void
    step?: { run: () => void; disabled: boolean; label: string; caption: string }
    timeline?: Timeline
    children?: Snippet
  } = $props()
  const { text, formatTime } = $derived(messages[locale])

  // The mounted transport owns playback keys, including in an Academy lab.
  function playbackKeys(event: KeyboardEvent) {
    const action = command(event)
    const run = action === 'toggle' ? toggle : action === 'reset' ? reset :
      action === 'step' && !step?.disabled ? step?.run : undefined
    if (!run || disabled) return
    event.preventDefault()
    if (!event.repeat) run()
  }

  function timelineKeys(event: KeyboardEvent) {
    if (!timeline) return
    // A continuous range preserves exact endpoints. Arrow keys move 0.01 s.
    const delta: Record<string, number> = {
      ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01,
      PageUp: 0.1, PageDown: -0.1,
    }
    const key = event.key
    if (key === 'Home' || key === 'End' || Object.hasOwn(delta, key)) {
      event.preventDefault()
      if (key === 'Home' || key === 'End') timeline.seek(key === 'Home' ? timeline.start : timeline.end)
      else timeline.seekBy(delta[key])
    }
  }
</script>

<svelte:window onkeydown={playbackKeys} />

<div class="transport">
  {#if timeline}
    <div class="timeline">
      <span>{formatTime(timeline.time)} s</span>
      <input type="range" min={timeline.start} max={timeline.end} step="any" {disabled}
        aria-label={text.timeline} aria-valuetext={timeline.valueText}
        value={timeline.time} onpointerdown={event => {
          timeline?.drag?.(true)
          timeline?.pause()
          if (timeline?.drag) event.currentTarget.setPointerCapture(event.pointerId)
        }} onlostpointercapture={() => timeline?.drag?.(false)}
        onpointercancel={() => { timeline?.drag?.(false); timeline?.pause() }}
        oninput={event => timeline?.seek(event.currentTarget.valueAsNumber)}
        onkeydown={timelineKeys} />
      <span>{formatTime(timeline.end)} s</span>
    </div>
  {/if}
  <div class="actions">
    <button class="icon" aria-keyshortcuts="R" title={text.reset} aria-label={text.reset} onclick={reset} {disabled}>
      <RotateCcw />
    </button>
    <button class="primary" aria-keyshortcuts="Space" onclick={toggle} {disabled}>
      {#if mode === 'pause'}<Pause fill="currentColor" />
      {:else if mode === 'replay'}<RotateCw />
      {:else}<Play fill="currentColor" />{/if}{text[mode]}
    </button>
    {#if step}
      <button aria-keyshortcuts="ArrowRight" aria-label={step.label} title={step.label} onclick={step.run} disabled={step.disabled || disabled}>
        <StepForward />{step.caption}
      </button>
    {/if}
    {@render children?.()}
  </div>
</div>
