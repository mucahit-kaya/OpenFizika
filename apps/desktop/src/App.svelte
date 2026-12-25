<script lang="ts">
  import {
    Activity, Atom, BookOpen, Clock3, Eye, Gauge, Minus, Moon, Pause, Play, Plus, Presentation,
    RotateCcw, RotateCw, SlidersHorizontal, StepForward, Sun, Timer
  } from '@lucide/svelte'
  import { untrack } from 'svelte'
  import { initialLanguage, saveLanguage, type Locale } from './locale'
  import LanguagePicker from './LanguagePicker.svelte'
  import Guide from './Guide.svelte'
  import { guide, type Activity as ActivityId } from './guide'
  import { createPlayer } from './player.svelte.js'
  import { rangeTime } from './playback'
  import { messages } from './text'
  import Scene from './Scene.svelte'
  import Plot from './Plot.svelte'

  const initial = initialLanguage(typeof window === 'undefined' ? undefined : window)
  let locale = $state<Locale>(initial.locale)
  const { text, format, formatHeight, spokenHeight, formatTime, tickLabel, timelineValue } = $derived(messages[locale])

  function chooseLanguage(choice: Locale) {
    locale = choice
    saveLanguage(window, choice)
  }

  const player = createPlayer()
  let guideButton: HTMLButtonElement
  let guideOpen = $state(false)
  let activity = $state<ActivityId>('where')
  let interrupted = $state(false)

  function openGuide() {
    if (guideOpen || document.querySelector('dialog[open]')) return
    interrupted = player.pause()
    guideOpen = true
  }

  function closeGuide() {
    guideOpen = false
    guideButton.focus({ preventScroll: true })
  }

  // Keep the language of the event until the next contact or interval.
  const contactLocale = $derived(player.contactId ? untrack(() => locale) : null)
  let dark = $state(false)
  let board = $state(false)
  const overlays = $state({ vector: true, trail: true, guide: true, landscape: true })
  const overlayKeys = ['vector', 'trail', 'guide', 'landscape'] as const
  const locations = ['earth', 'moon', 'mars'] as const
  const sample = $derived(player.frame?.snapshot)
  const time = $derived(sample && formatTime(sample.time_s))
  const speed = $derived(sample && format(Math.abs(sample.velocity_m_s)))
  const samples = $derived(player.trajectory)
  const duration = $derived(player.duration)
  const startHeight = $derived(player.parameters?.height_m ?? 0)
  const maxSpeed = $derived(Math.abs(samples.at(-1)?.velocity_m_s ?? 0))

  $effect.pre(() => { document.documentElement.lang = locale })
  $effect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.board = String(board)
  })

  function timelineKeys(event: KeyboardEvent) {
    // A continuous range preserves exact endpoints. Arrow keys move 0.01 s.
    const delta: Record<string, number> = {
      ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01,
      PageUp: 0.1, PageDown: -0.1,
    }
    const key = event.key
    if (key === 'Home' || key === 'End' || key in delta) {
      event.preventDefault()
      if (key === 'Home' || key === 'End') player.seek(key === 'Home' ? 0 : duration)
      else player.seekBy(delta[key])
    }
  }
</script>

<svelte:head><title>{text.experiment} · OpenFizika</title></svelte:head>
<svelte:document onvisibilitychange={() => { if (document.hidden) player.pause() }} />

<header>
  <div class="shell toolbar">
    <div class="brand"><span class="logo"><Atom size={25} /></span><span>OpenFizika</span></div>
    <div class="title">
      <h1>{text.experiment}</h1>
      {#if player.preview}
        <span class="preview" role="note" aria-describedby="preview-description">{text.preview}</span>
        <span id="preview-description" hidden>{text.previewDescription}</span>
      {/if}
    </div>
    <button bind:this={guideButton} class="guide-trigger icon" aria-haspopup="dialog"
      aria-label={guide[locale].title} title={guide[locale].title} onclick={openGuide}>
      <BookOpen />
    </button>
    <button class="board" aria-label={text.board} aria-pressed={board}
      title={text.board} onclick={() => board = !board}>
      <Presentation /><span>{text.board}</span>
    </button>
    <LanguagePicker {locale} prompt={initial.prompt} choose={chooseLanguage} />
    <button class="icon" aria-label={dark ? text.light : text.dark}
      title={dark ? text.light : text.dark} onclick={() => dark = !dark}>
      {#if dark}<Sun />{:else}<Moon />{/if}
    </button>
  </div>
</header>

{#if guideOpen}
  <Guide {locale} bind:activity preview={player.preview} close={closeGuide}
    paused={interrupted && !!player.frame && !player.frame.playing && !player.finished && !player.error} />
{/if}

<main class="shell">
  {#if player.error}
    <p role="alert">{text[player.error]}</p>
    <button onclick={player.retry}>{text.retry}</button>
  {:else if player.frame && sample && player.parameters && player.gravity}
    <span class="announcement" role="status">
      {#key player.contactId}
        {#if contactLocale}<span lang={contactLocale}>{messages[contactLocale].text.contact}</span>{/if}
      {/key}
    </span>
    <div class="workspace">
      <aside class="settings panel">
        <section class="conditions" aria-busy={player.pending}>
          <h2><SlidersHorizontal />{text.conditions}</h2>
          <label for="release">{text.release}<strong>{tickLabel(startHeight)} m</strong></label>
          <div class="stepper">
            <button class="icon" aria-label={text.lower} disabled={startHeight === 1 && !player.pending}
              onclick={() => player.adjustHeight(-1)}><Minus /></button>
            <input id="release" type="range" min="1" max="50" step="1" value={startHeight}
              aria-valuetext={tickLabel(startHeight) + ' m'}
              oninput={event => player.change({ height_m: event.currentTarget.valueAsNumber })}
              onpointercancel={event => {
                const slider = event.currentTarget
                if (slider.hasPointerCapture(event.pointerId)) slider.releasePointerCapture(event.pointerId)
                slider.valueAsNumber = startHeight
              }} />
            <button class="icon" aria-label={text.raise} disabled={startHeight === 50 && !player.pending}
              onclick={() => player.adjustHeight(1)}><Plus /></button>
          </div>
          <div class="bounds" aria-hidden="true"><span>{tickLabel(1)} m</span><span>{tickLabel(50)} m</span></div>
          <div id="location">{text.location}</div>
          <div class="locations" role="group" aria-labelledby="location">
            {#each locations as location}
              <button aria-pressed={location === player.parameters.location}
                onclick={() => player.change({ location })}>{text[location]}</button>
            {/each}
          </div>
          <dl>
            <div><dt>{text.gravity}</dt><dd>{format(player.gravity)} m/s²</dd></div>
            <div><dt>{text.drag}</dt><dd>{text.none}</dd></div>
          </dl>
        </section>
        <section>
          <h2 id="rate"><Gauge />{text.rate}</h2>
          <div class="rates" role="group" aria-labelledby="rate">
            {#each [0.25, 0.5, 1, 2] as rate}
              <button aria-pressed={player.frame.rate === rate} onclick={() => player.setRate(rate)}>
                {tickLabel(rate)}×
              </button>
            {/each}
          </div>
        </section>
        <section>
          <h2><Eye />{text.settings}</h2>
          {#each overlayKeys as key}
            <button class="option" role="switch" aria-checked={overlays[key]}
              onclick={() => overlays[key] = !overlays[key]}>
              {text[key]}<span aria-hidden="true"></span>
            </button>
          {/each}
        </section>
      </aside>

      <section class="experiment panel" aria-label={text.experiment}>
        <dl class="compact">
          <div><dt>{text.time}</dt><dd>{time} s</dd></div>
          <div>
            <dt>{text.height}</dt>
            <dd class="height" aria-label={spokenHeight(sample.height_m)}>
              {formatHeight(sample.height_m)} m
            </dd>
          </div>
          <div><dt>{text.speed}</dt><dd class="speed">{speed} m/s</dd></div>
        </dl>
        <Scene {locale} location={player.parameters.location} trace={player.trace} {startHeight} {sample} {...overlays} />
        <div class="transport">
          <div class="timeline">
            <span>{time} s</span>
            <input type="range" min="0" max={duration} step="any"
              disabled={player.pending}
              aria-label={text.timeline} aria-valuetext={timelineValue(sample.time_s, sample.height_m, player.finished)}
              value={sample.time_s} onpointerdown={player.pause} onpointercancel={player.pause}
              oninput={event => player.seek(rangeTime(event.currentTarget.valueAsNumber, duration))}
              onkeydown={timelineKeys} />
            <span>{formatTime(duration)} s</span>
          </div>
          <div class="actions">
            <button class="icon" title={text.reset} aria-label={text.reset} onclick={player.reset} disabled={player.pending}>
              <RotateCcw />
            </button>
            <button class="primary" onclick={player.toggle} disabled={player.pending}>
              {#if player.frame.playing}<Pause fill="currentColor" />{text.pause}
              {:else if player.finished}<RotateCw />{text.replay}
              {:else}<Play fill="currentColor" />{text.play}{/if}
            </button>
            <button aria-label={text.step} title={text.step} onclick={player.step} disabled={player.finished || player.pending}>
              <StepForward />+{tickLabel(0.1)} s
            </button>
            <button class="halfway" aria-label={text.halfwayLabel} onclick={() => player.seek(duration / 2)} disabled={player.pending}>
              <Timer />{text.halfway}
            </button>
          </div>
        </div>
      </section>

      <section class="measurements panel">
        <h2><Activity />{text.measurements}</h2>
        <div class="clock"><span><Clock3 size={18} />{text.time}</span><strong>{time} <small>s</small></strong></div>
        <Plot {locale} {samples} {duration} quantity="height" {sample} maximum={startHeight} unit="m" />
        <Plot {locale} {samples} {duration} quantity="speed" {sample} maximum={maxSpeed} unit="m/s" />
        <div class="legend">
          <span>{text.elapsed}</span><span>{text.predicted}</span>
        </div>
      </section>
    </div>
  {:else}
    <p role="status">{text.loading}</p>
  {/if}
</main>

<style>
  .announcement { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
</style>
