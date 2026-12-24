<script lang="ts">
  import {
    Activity, Atom, Clock3, Eye, Gauge, Earth, Moon, Pause, Play, Presentation,
    RotateCcw, RotateCw, SlidersHorizontal, StepForward, Sun, Timer
  } from '@lucide/svelte'
  import { createPlayer } from './player.svelte.js'
  import { format, formatTime, text } from './text'
  import Scene from './Scene.svelte'
  import Plot from './Plot.svelte'

  const player = createPlayer()
  let dark = $state(false)
  let board = $state(false)
  const overlays = $state({ vector: true, trail: true, guide: true })
  const overlayKeys = ['vector', 'trail', 'guide'] as const
  const sample = $derived(player.frame?.snapshot)
  const time = $derived(sample && formatTime(sample.time_s))
  const height = $derived(sample && format(sample.height_m))
  const speed = $derived(sample && format(Math.abs(sample.velocity_m_s)))
  const samples = $derived(player.trajectory)
  const duration = $derived(player.duration)
  const startHeight = $derived(samples[0]?.height_m ?? 0)
  const maxSpeed = $derived(Math.abs(samples.at(-1)?.velocity_m_s ?? 0))

  $effect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.board = String(board)
  })

  function timelineKeys(event: KeyboardEvent) {
    // A continuous range preserves exact endpoints. Arrow keys move one sample interval.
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

<svelte:document onvisibilitychange={() => { if (document.hidden) player.pause() }} />

<header>
  <div class="shell toolbar">
    <div class="brand"><span class="logo"><Atom size={25} /></span><span>OpenFizika</span></div>
    <h1>{text.experiment}</h1>
    <button class="board" aria-label={text.board} aria-pressed={board}
      title={text.board} onclick={() => board = !board}>
      <Presentation /><span>{text.board}</span>
    </button>
    <button class="icon" aria-label={dark ? text.light : text.dark}
      title={dark ? text.light : text.dark} onclick={() => dark = !dark}>
      {#if dark}<Sun />{:else}<Moon />{/if}
    </button>
  </div>
</header>

<main class="shell">
  <div class="intro">
    <p>{text.question}</p>
    <span><Earth size={17} />{player.source}</span>
  </div>

  {#if player.error}
    <p role="alert">{player.error}</p>
    <button onclick={player.retry}>{text.retry}</button>
  {:else if player.frame && sample}
    <span class="announcement" role="status">
      {#key player.contactId}{#if player.contactId}{text.contact}{/if}{/key}
    </span>
    <div class="workspace">
      <aside class="settings panel">
        <section>
          <h2><SlidersHorizontal />{text.conditions}</h2>
          <dl>
            <div><dt>{text.release}</dt><dd>{startHeight} m</dd></div>
            <div><dt>{text.gravity}</dt><dd>9.81 m/s²</dd></div>
            <div><dt>{text.drag}</dt><dd>{text.none}</dd></div>
          </dl>
        </section>
        <section>
          <h2 id="rate"><Gauge />{text.rate}</h2>
          <div class="rates" role="group" aria-labelledby="rate">
            {#each [0.25, 0.5, 1, 2] as rate}
              <button aria-pressed={player.frame.rate === rate} onclick={() => player.setRate(rate)}>
                {rate}×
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
          <div><dt>{text.height}</dt><dd class="height">{height} m</dd></div>
          <div><dt>{text.speed}</dt><dd class="speed">{speed} m/s</dd></div>
        </dl>
        <Scene {samples} {startHeight} {maxSpeed} {sample} {...overlays} />
        <div class="transport">
          <div class="timeline">
            <span>{time} s</span>
            <input type="range" min="0" max={duration} step="any"
              aria-label={text.timeline} aria-valuetext={time + ' s'}
              value={sample.time_s} onpointerdown={player.pause} onpointercancel={player.pause}
              oninput={event => player.seek(event.currentTarget.valueAsNumber)}
              onkeydown={timelineKeys} />
            <span>{formatTime(duration)} s</span>
          </div>
          <div class="actions">
            <button class="icon" title={text.reset} aria-label={text.reset} onclick={player.reset}>
              <RotateCcw />
            </button>
            <button class="primary" onclick={player.toggle}>
              {#if player.frame.playing}<Pause fill="currentColor" />{text.pause}
              {:else if player.finished}<RotateCw />{text.replay}
              {:else}<Play fill="currentColor" />{text.play}{/if}
            </button>
            <button aria-label={text.step} title={text.step} onclick={player.step} disabled={player.finished}>
              <StepForward />+0.1 s
            </button>
            <button class="halfway" onclick={() => player.seek(duration / 2)}>
              <Timer />{text.halfway}
            </button>
          </div>
        </div>
      </section>

      <section class="measurements panel">
        <h2><Activity />{text.measurements}</h2>
        <div class="clock"><span><Clock3 size={18} />{text.time}</span><strong>{time} <small>s</small></strong></div>
        <Plot {samples} {duration} quantity="height" {sample} maximum={startHeight} unit="m" />
        <Plot {samples} {duration} quantity="speed" {sample} maximum={maxSpeed} unit="m/s" />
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
