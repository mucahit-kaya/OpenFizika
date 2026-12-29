<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import type { Lab } from './study.svelte'
  import { Timer } from '@lucide/svelte'
  import { createPlayer } from '../player.svelte'
  import { messages } from '../text'
  import { rangeTime } from '../playback'
  import type { Locale } from '../locale'
  import Scene from '../Scene.svelte'
  import Plot from '../Plot.svelte'
  import ScientificPlot from '../ScientificPlot.svelte'
  import PlaybackBar from '../PlaybackBar.svelte'
  import Places from './Places.svelte'
  import Quantity from './Quantity.svelte'

  let { locale, suspended, lab }: { locale: Locale; suspended: boolean; lab: Lab } = $props()
  const saved = untrack(() => lab)
  const player = createPlayer(saved.drop)
  const { text, format, formatHeight, formatTime, tickLabel, timelineValue } = $derived(messages[locale])
  const h = $derived(player.parameters?.height_m ?? 0)
  const frame = $derived(player.frame)
  const point = $derived(frame?.snapshot)
  const duration = $derived(player.duration)
  const samples = $derived(player.trajectory)
  const velocity = $derived(samples.map(s => ({ time_s: s.time_s, value: s.velocity_m_s })))
  let second = $state(saved.second ?? false)
  $effect(() => { if (suspended) untrack(player.pause) })
  onDestroy(() => {
    saved.second = second
    if (point && player.parameters) saved.drop = { parameters: player.parameters, time: point.time_s }
  })
</script>

<svelte:document onvisibilitychange={() => { if (document.hidden) player.pause() }} />

{#if player.error}
  <p role="alert">{text[player.error]}</p><button onclick={player.retry}>{text.retry}</button>
{:else if frame && point && player.parameters && player.gravity}
  <Places {locale} location={player.parameters.location} gravity={player.gravity} select={location => player.change({location})}/>
  <div class="ac-scene">
    <Scene {locale} location={player.parameters.location} trace={player.trace} startHeight={h} sample={point}
      landscape vector={false} trail guide />
  </div>
  <PlaybackBar {locale} disabled={player.pending}
    mode={frame.playing ? 'pause' : player.finished ? 'replay' : 'play'} toggle={player.toggle} reset={player.reset}
    step={{ run: player.step, disabled: player.finished, label: text.step, caption: '+' + tickLabel(0.1) + ' s' }}
    timeline={{ start: 0, end: duration, time: point.time_s,
      valueText: timelineValue(point.time_s, point.height_m, player.finished),
      pause: player.pause, seekBy: player.seekBy, seek: value => player.seek(rangeTime(value, duration)) }}>
    <button class="halfway" aria-label={text.halfwayLabel} disabled={player.pending} onclick={() => player.seek(duration / 2)}>
      <Timer />{text.halfway}
    </button>
  </PlaybackBar>
  <div class="ac-inputs">
    <Quantity label={text.release} value={h} min={1} max={50} reading={tickLabel(h) + ' m'}
      lower={text.lower} raise={text.raise} pending={player.pending} adjust={player.adjustHeight}
      set={height_m => player.change({height_m})} />
  </div>
  <div class="ac-plots">
    <button aria-pressed={!second} onclick={() => second = false}>{text.height}<b>{formatHeight(point.height_m)} m</b></button>
    <button aria-pressed={second} onclick={() => second = true}>{text.velocity}<b>{format(point.velocity_m_s)} m/s</b></button>
  </div>
  {#if second}
    <ScientificPlot series={velocity} current={{time_s: point.time_s, value: point.velocity_m_s}}
      timeDomain={[0, duration]} valueDomain={[velocity.at(-1)!.value, 0]}
      label={text.velocity} timeLabel={text.time} unit="m/s" tone="speed"
      formatValue={format} {formatTime} {tickLabel} />
  {:else}
    <Plot {locale} {samples} {duration} quantity="height" sample={point} maximum={h} unit="m" />
  {/if}
  {#if player.preview}<p class="ac-note">{text.preview} · {text.previewDescription}</p>{/if}
{:else}
  <p role="status">{text.loading}</p>
{/if}
