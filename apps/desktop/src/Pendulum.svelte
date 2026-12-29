<script lang="ts">
  import { untrack } from 'svelte'
  import { Activity, BookOpen, Clock3, Eye, Gauge, Minus, Plus, SlidersHorizontal, Timer } from '@lucide/svelte'
  import type { ViewProps } from './LabShell.svelte'
  import { locations } from './locations'
  import { pendulumTitle } from './experiments'
  import { messages } from './text'
  import { pendulumText } from './pendulumText'
  import { peakSpeed, signedDomain } from './pendulum'
  import { pendulumPlayer } from './pendulumPlayer.svelte'
  import type { Frame } from './pendulumPlayback'
  import { guide } from './guide'
  import type { PendulumActivity } from './pendulumGuide'
  import PendulumGuide from './PendulumGuide.svelte'
  import PendulumScene from './PendulumScene.svelte'
  import PlaybackBar from './PlaybackBar.svelte'
  import ScientificPlot from './ScientificPlot.svelte'

  let { locale, layout, suspended = false }: ViewProps = $props()
  const labels = $derived(pendulumText[locale])
  const { text, format, formatTime, angular, fineTick, tickLabel } = $derived(messages[locale])
  const player = pendulumPlayer()
  $effect(() => { if (suspended) untrack(player.pause) })
  const view = $derived(player.view)
  const p = $derived(view?.parameters)
  const s = $derived(view?.frame.snapshot)
  const period = $derived(view?.period_s)
  const clock = $derived(formatTime(s?.time_s ?? 0) + ' s')
  const periodText = $derived(period ? formatTime(period) + ' s' : labels.equilibrium)
  const degrees = (a: number) => a * 180 / Math.PI
  const release = $derived(Math.round(degrees(p?.initial_angle_rad ?? 0)))
  const target = $derived(release ? 0 : player.restoreDegrees)
  const targetText = $derived((target && target > 0 ? '+' : '') + target + '°')
  const shortcut = $derived(release ? labels.zero : labels.restore + ' · ' + targetText)
  let guideButton: HTMLButtonElement
  let guideOpen = $state(false)
  let activity = $state<PendulumActivity>('length')
  let interrupted = $state.raw<Frame>()
  const overlays = $state({ arc: true, vector: true, trail: true, landscape: true })
  const keys = ['arc', 'vector', 'trail', 'landscape'] as const
  const range = $derived(view?.window)
  const rows = $derived(range?.samples ?? [])
  const angles = $derived(rows.map(row => ({ time_s: row.time_s, value: degrees(row.angle_rad) })))
  const velocities = $derived(rows.map(row => ({ time_s: row.time_s, value: row.angular_velocity_rad_s })))
  const timeDomain = $derived([range?.start_s ?? 0, range?.end_s ?? 20] as const)
  const angleDomain = $derived(signedDomain(Math.abs(release)))
  const velocityDomain = $derived(signedDomain(p ? peakSpeed(p) : 0))
  const history = $derived.by(() => {
    if (!range || !period || !s || !overlays.trail) return []
    const i = Math.ceil(800 * (s.time_s - range.start_s) / (range.end_s - range.start_s))
    const after = Math.max(player.trailStart, s.time_s - period / 7)
    return rows.slice(Math.max(0, i - 14), i).filter(row => row.time_s >= after && row.time_s < s!.time_s)
  })

  function openGuide() {
    if (guideOpen || document.querySelector('dialog[open]')) return
    interrupted = player.pause()
    guideOpen = true
  }

  function closeGuide() {
    guideOpen = false
    interrupted = undefined
    if (guideButton?.isConnected && document.activeElement !== guideButton) guideButton.focus({ preventScroll: true })
  }
</script>

<svelte:document onvisibilitychange={() => { if (document.hidden) player.pause() }} />

{#snippet tools()}
  <button bind:this={guideButton} class="guide-trigger icon" aria-haspopup="dialog"
    aria-label={guide[locale].title} title={guide[locale].title} onclick={openGuide}>
    <BookOpen />
  </button>
{/snippet}

{@render layout(content, player.preview ? { label: text.preview, description: labels.preview } : undefined, tools)}

{#if guideOpen}
  <PendulumGuide {locale} bind:activity preview={player.preview} close={closeGuide}
    paused={!!interrupted && !!view && view.frame !== interrupted && !view.frame.playing && !player.error} />
{/if}

{#snippet slider(key: 'length' | 'degrees', label: string, value: number, min: number, max: number, reading: string)}
  <label for={key}>{label}<strong>{reading}</strong></label>
  <div class="stepper">
    <button class="icon" aria-label={labels.lower + ' · ' + label} disabled={value === min && !player.pending}
      onclick={() => player.adjust(key, -1)}><Minus /></button>
    <input id={key} type="range" {min} {max} step="1" {value} aria-valuetext={reading}
      oninput={event => player.change({ [key]: event.currentTarget.valueAsNumber })}
      onpointercancel={event => {
        const input = event.currentTarget
        if (input.hasPointerCapture(event.pointerId)) input.releasePointerCapture(event.pointerId)
        input.valueAsNumber = value
      }} />
    <button class="icon" aria-label={labels.raise + ' · ' + label} disabled={value === max && !player.pending}
      onclick={() => player.adjust(key, 1)}><Plus /></button>
  </div>
{/snippet}

{#snippet content()}
  {#if player.error}
    <p role="alert">{labels[player.error]}</p>
    <button onclick={player.retry}>{text.retry}</button>
  {:else if view && p && s && range}
    <div class="workspace pendulum">
      <aside class="settings panel">
        <section class="conditions" aria-busy={player.pending}>
          <h2><SlidersHorizontal />{text.conditions}</h2>
          {@render slider('length', labels.length, Math.round(p.length_m * 20), 5, 40, format(p.length_m) + ' m')}
          <div class="bounds" aria-hidden="true"><span>{format(.25)} m</span><span>{format(2)} m</span></div>
          {@render slider('degrees', labels.release, release, -60, 60, (release > 0 ? '+' : '') + release + '°')}
          <div class="angle-bounds">
            <span>−60°</span>
            <button aria-label={shortcut} title={shortcut} disabled={player.pending || target === undefined}
              onclick={() => player.change({ degrees: target })}>{targetText}</button>
            <span>+60°</span>
          </div>
          <div id="location">{text.location}</div>
          <div class="locations" role="group" aria-labelledby="location">
            {#each locations as location}
              <button aria-pressed={location === p.location} onclick={() => player.change({ location })}>{text[location]}</button>
            {/each}
          </div>
          <dl><div><dt>{text.gravity}</dt><dd>{format(view.gravity_m_s2)} m/s²</dd></div></dl>
        </section>
        <section>
          <h2 id="rate"><Gauge />{text.rate}</h2>
          <div class="rates" role="group" aria-labelledby="rate">
            {#each [0.25, 0.5, 1, 2] as rate}
              <button aria-pressed={view.frame.rate === rate} onclick={() => player.setRate(rate)}>{tickLabel(rate)}×</button>
            {/each}
          </div>
        </section>
        <section>
          <h2><Eye />{text.settings}</h2>
          {#each keys as key}
            <button class="option" role="switch" aria-checked={overlays[key]} onclick={() => overlays[key] = !overlays[key]}>
              {key === 'trail' || key === 'landscape' ? text[key] : labels[key]}<span aria-hidden="true"></span>
            </button>
          {/each}
        </section>
      </aside>

      <section class="experiment panel" aria-label={pendulumTitle[locale]}>
        <dl class="compact">
          <div><dt>{labels.period}</dt><dd>{periodText}</dd></div>
          <div><dt>{labels.angle}</dt><dd class="height">{format(degrees(s.angle_rad))}°</dd></div>
          <div><dt>{labels.velocity}</dt><dd class="speed">{angular(s.angular_velocity_rad_s)} rad/s</dd></div>
        </dl>
        <PendulumScene {locale} parameters={p} sample={s} {history} {...overlays} />
        <PlaybackBar {locale} mode={view.frame.playing ? 'pause' : 'play'} toggle={player.toggle} reset={player.reset}
          step={{ run: player.step, disabled: player.pending, label: text.step, caption: '+' + tickLabel(.1) + ' s' }}
          timeline={{ start: range.start_s, end: range.end_s, time: s.time_s, valueText: clock,
            pause: player.pause, drag: player.drag, seekBy: player.seekBy, seek: player.seek }}>
          <button class="halfway" aria-describedby="crossing-hint" title={labels.hint}
            disabled={!period || player.pending} onclick={() => period && player.seek(period / 4)}>
            <Timer />{labels.crossing}
          </button>
          <span id="crossing-hint" hidden>{labels.hint}</span>
        </PlaybackBar>
      </section>

      <section class="measurements panel">
        <h2><Activity />{text.measurements}</h2>
        <div class="clock"><span><Clock3 size={18} />{text.time}</span><strong>{clock}</strong></div>
        <div class="clock period"><span>{labels.period}</span><b>{periodText}</b></div>
        <ScientificPlot series={angles} current={{ time_s: s.time_s, value: degrees(s.angle_rad) }}
          {timeDomain} valueDomain={angleDomain} label={labels.angle} timeLabel={text.time} unit="°" tone="height"
          formatValue={format} {formatTime} tickLabel={fineTick} />
        <ScientificPlot series={velocities} current={{ time_s: s.time_s, value: s.angular_velocity_rad_s }}
          {timeDomain} valueDomain={velocityDomain} label={labels.velocity} timeLabel={text.time} unit="rad/s" tone="speed"
          formatValue={angular} {formatTime} tickLabel={fineTick} />
        <div class="legend"><span>{text.elapsed}</span><span>{text.predicted}</span></div>
      </section>
    </div>
  {:else}
    <p role="status">{labels.loading}</p>
  {/if}
{/snippet}

<style>
  .angle-bounds { display: flex; justify-content: space-around; align-items: center; gap: 4px; margin-block: 4px; }
  .angle-bounds span { color: var(--of-secondary); font-size: .85em; }
  .clock { flex-wrap: wrap; }
  .period b { font-size: 1.12em; font-weight: 600; }
  .pendulum .experiment { overflow: visible; }
</style>
