<script lang="ts">
  import { Activity, Check, Clock3, Eye, Gauge, SlidersHorizontal, Timer } from '@lucide/svelte'
  import type { Locale } from '../locale'
  import type { createPlayer } from '../player.svelte'
  import { rangeTime, type Frame, type Parameters, type Sample, type Track } from '../playback'
  import { interpolate } from '../interpolate'
  import { messages } from '../text'
  import { comparisonText } from './copy'
  import DropPairScene from './DropPairScene.svelte'
  import Quantity from '../academy/Quantity.svelte'
  import ScientificPlot from '../ScientificPlot.svelte'
  import PlaybackBar from '../PlaybackBar.svelte'

  let { locale, player, first, last, frame }: {
    locale: Locale
    player: ReturnType<typeof createPlayer>
    first: Track
    last: Parameters
    frame: Frame
  } = $props()
  const pairs = [['earth', 'moon'], ['earth', 'mars'], ['mars', 'moon']] as const
  const { text, format, formatHeight, spokenHeight, tickLabel, formatTime } = $derived(messages[locale])
  const t = $derived(comparisonText[locale])
  let landscape = $state(true)
  let trail = $state(true)

  const a = $derived(first.parameters.location)
  const b = $derived(last.location)
  const now = $derived(frame.snapshot.time_s)
  const reached = $derived(now >= first.duration_s)
  const left = $derived(interpolate(first.trajectory, now))
  const right = $derived(frame.snapshot)
  const dots = $derived(Array.from({ length: Math.ceil(first.duration_s * 4) },
    (_, i) => interpolate(first.trajectory, i / 4)))
  const duration = $derived(player.duration)
  const elapsed = $derived(formatTime(now) + ' s')
  const description = $derived(elapsed + ', ' + text[a] + ' ' + spokenHeight(left.height_m)
    + ', ' + text[b] + ' ' + spokenHeight(right.height_m))

  const height = (s: Sample) => ({ time_s: s.time_s, value: s.height_m })
  const speed = (s: Sample) => ({ time_s: s.time_s, value: Math.abs(s.velocity_m_s) })
  // Keep the four polylines stable as the clock advances.
  const leftHeights = $derived(first.trajectory.map(height))
  const rightHeights = $derived(player.trajectory.map(height))
  const leftSpeeds = $derived(first.trajectory.map(speed))
  const rightSpeeds = $derived(player.trajectory.map(speed))
  const timeDomain = $derived([0, duration] as const)
  const heightDomain = $derived([0, last.height_m] as const)
  const speedDomain = $derived([0, leftSpeeds.at(-1)!.value] as const)
</script>

{#snippet names(details: boolean)}
  <div class={details ? 'bodies' : 'keys'}>
    <div><b><i></i>{text[a]}</b>{#if details}<span>g = {format(first.gravity_m_s2)} m/s²</span>{/if}</div>
    <div><b><i></i>{text[b]}</b>{#if details}<span>g = {format(player.gravity!)} m/s²</span>{/if}</div>
  </div>
{/snippet}

<div class="workspace comparison">
  <aside class="settings panel">
    <section class="conditions" aria-busy={player.pending}>
      <h2><SlidersHorizontal />{text.conditions}</h2>
      <Quantity label={text.release} value={last.height_m} min={1} max={50} reading={tickLabel(last.height_m) + ' m'}
        lower={text.lower} raise={text.raise} pending={player.pending} adjust={player.adjustHeight}
        set={height_m => player.change({ height_m })} />
      <div class="bounds" aria-hidden="true"><span>1 m</span><span>50 m</span></div>
      <div class="pairs" role="group" aria-label={t.pairs}>
        {#each pairs as [leftId, rightId]}
          <button aria-pressed={leftId === a && rightId === b} onclick={() => player.compare(leftId, rightId)}>
            {text[leftId]} – {text[rightId]}{#if leftId === a && rightId === b}<Check />{/if}
          </button>
        {/each}
      </div>
      <dl><div><dt>{text.drag}</dt><dd>{text.none}</dd></div></dl>
    </section>
    <section>
      <h2><Gauge />{text.rate}</h2>
      <div class="rates" role="group" aria-label={text.rate}>
        {#each [0.25, 0.5, 1, 2] as rate}
          <button aria-pressed={frame.rate === rate} onclick={() => player.setRate(rate)}>{tickLabel(rate)}×</button>
        {/each}
      </div>
      <p class="question">{t.question}</p>
    </section>
    <section>
      <h2><Eye />{text.settings}</h2>
      <button class="option" role="switch" aria-checked={trail} onclick={() => trail = !trail}>
        {text.trail}<span aria-hidden="true"></span>
      </button>
      <button class="option" role="switch" aria-checked={landscape} onclick={() => landscape = !landscape}>
        {text.landscape}<span aria-hidden="true"></span>
      </button>
    </section>
  </aside>

  <section class="experiment panel" aria-label={t.title}>
    {@render names(true)}
    <DropPairScene {locale} start={last.height_m} {landscape} {trail}
      left={{ location: a, point: left, dots }} right={{ location: b, point: right, dots: player.trace }} />
    <table aria-label={text.measurements}>
      <thead><tr><th>{text[a]}</th><th>{text.measurements}</th><th>{text[b]}</th></tr></thead>
      <tbody>
        <tr class="height">
          <td aria-label={spokenHeight(left.height_m)}>{formatHeight(left.height_m)} m</td>
          <th scope="row">{text.height}</th>
          <td aria-label={spokenHeight(right.height_m)}>{formatHeight(right.height_m)} m</td>
        </tr>
        <tr class="speed">
          <td>{format(-left.velocity_m_s)} m/s{reached ? '*' : ''}</td>
          <th scope="row">{text.speed}</th>
          <td>{format(-right.velocity_m_s)} m/s{player.finished ? '*' : ''}</td>
        </tr>
        <tr>
          <td>{reached ? formatTime(first.duration_s) + ' s' : '—'}</td>
          <th scope="row">{t.fallTime}</th>
          <td>{player.finished ? formatTime(duration) + ' s' : '—'}</td>
        </tr>
      </tbody>
    </table>
    <div class="outcome">
      <span class={{ concealed: reached }}>{t.approximation}</span>
      <span class={{ concealed: !reached }}>* {t.incident}</span>
    </div>
    <PlaybackBar {locale} disabled={player.pending}
      mode={frame.playing ? 'pause' : player.finished ? 'replay' : 'play'} toggle={player.toggle} reset={player.reset}
      step={{ run: player.step, disabled: player.finished, label: text.step, caption: '+' + tickLabel(0.1) + ' s' }}
      timeline={{ start: 0, end: duration, time: now, valueText: description,
        pause: player.pause, seekBy: player.seekBy, seek: value => player.seek(rangeTime(value, duration)) }}>
      <button class="halfway" disabled={player.pending} onclick={() => player.seek(first.duration_s)}>
        <Timer />{t.first}
      </button>
    </PlaybackBar>
  </section>

  <section class="measurements panel">
    <h2><Activity />{text.measurements}</h2>
    <div class="clock"><span><Clock3 size={18} />{text.time}</span><strong>{elapsed}</strong></div>
    {@render names(false)}
    <ScientificPlot series={rightHeights} current={height(right)} {timeDomain} valueDomain={heightDomain}
      peer={{ series: leftHeights, current: height(left), description: text.height + ' · ' + description }}
      label={text.height} timeLabel={text.time} unit="m" tone="height"
      formatValue={formatHeight} {formatTime} {tickLabel} />
    <ScientificPlot series={rightSpeeds} current={speed(right)} {timeDomain} valueDomain={speedDomain}
      peer={{ series: leftSpeeds, current: speed(left), description: text.speed + ' · ' + elapsed + ', '
        + text[a] + ' ' + format(-left.velocity_m_s) + ' m/s, ' + text[b] + ' ' + format(-right.velocity_m_s) + ' m/s'
        + (reached ? '. ' + t.incident : '') }}
      label={text.speed} timeLabel={text.time} unit="m/s" tone="speed"
      formatValue={format} {formatTime} {tickLabel} />
    <div class="gap"><span>{t.gap}</span><b>{player.finished ? formatTime(duration - first.duration_s) + ' s' : '—'}</b></div>
    <div class="legend"><span>{text.elapsed}</span><span>{text.predicted}</span></div>
  </section>
</div>

<style>
  .comparison { --drop-left: #165fb9; --drop-right: #a44c09; }
  :global([data-theme=dark]) .comparison { --drop-left: #8bc4ff; --drop-right: #ffba68; }
  /* At large text sizes, let the controls grow instead of clipping the transport. */
  .comparison .experiment {
    align-self: start;
    min-height: min(900px, var(--panel-height));
    max-height: none;
  }
  .pairs { display: grid; gap: 5px; }
  .pairs button { justify-content: space-between; text-align: start; }
  .question { color: var(--of-secondary); font-size: .94em; line-height: 1.4; margin: 14px 0 6px; }
  .bodies, .keys { display: grid; grid-template-columns: repeat(2, 1fr); text-align: center; }
  .bodies { padding-block: 10px; }
  .bodies > div, .keys > div { display: flex; justify-content: center; flex-wrap: wrap; align-items: baseline; gap: 3px 10px; }
  .bodies > div + div { border-left: 1px solid var(--of-divider); }
  .bodies span, .keys { font-size: .9em; color: var(--of-secondary); }
  .bodies b, .keys b { display: inline-flex; gap: .55em; align-items: center; color: var(--of-text); }
  i { width: .66em; height: .66em; border-radius: 50%; background: var(--drop-left); }
  div + div > b i { background: var(--drop-right); border-radius: 1px; transform: rotate(45deg); }
  table { width: 100%; table-layout: fixed; text-align: center; padding: 8px 0 2px; }
  thead { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  td { font-weight: 650; }
  td, th { overflow-wrap: anywhere; }
  tbody th { width: 29%; color: var(--of-secondary); font-weight: 500; font-size: .88em; }
  .outcome { display: grid; font-size: .86em; color: var(--of-secondary); text-align: center; padding: 3px 8px 10px; }
  .outcome span { grid-area: 1 / 1; }
  .concealed { visibility: hidden; }
  .gap { display: flex; flex-wrap: wrap; gap: 4px; justify-content: space-between;
    align-items: baseline; border-top: 1px solid var(--of-divider); padding-top: 8px; }
  .gap span { color: var(--of-secondary); }
  .gap b { font-size: 1.06em; }
  .clock { flex-wrap: wrap; }
  .comparison :global(.timeline) { flex-wrap: wrap; row-gap: 0; }
  .comparison :global(.timeline input) { flex-basis: 4em; }
  @container (max-width: 24em) {
    table { font-size: .9em; }
    .bodies span { font-size: .8em; }
  }
  @media (max-width: 800px) {
    .comparison .experiment { min-height: 0; }
    .comparison :global(.pair-scene) { flex-basis: clamp(220px, 34dvh, 360px); }
  }
</style>
