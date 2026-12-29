<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import type { Lab } from './study.svelte'
  import { Timer } from '@lucide/svelte'
  import { pendulumPlayer } from '../pendulumPlayer.svelte'
  import { messages } from '../text'
  import { pendulumText } from '../pendulumText'
  import { peakSpeed, signedDomain } from '../pendulum'
  import type { Locale } from '../locale'
  import PendulumScene from '../PendulumScene.svelte'
  import ScientificPlot from '../ScientificPlot.svelte'
  import PlaybackBar from '../PlaybackBar.svelte'
  import Places from './Places.svelte'
  import Quantity from './Quantity.svelte'

  let { locale, suspended, lab }: { locale: Locale; suspended: boolean; lab: Lab } = $props()
  const saved = untrack(() => lab)
  const player = pendulumPlayer(saved.swing)
  const { text, format, formatTime, fineTick, angular, tickLabel } = $derived(messages[locale])
  const labels = $derived(pendulumText[locale])
  const view = $derived(player.view)
  const p = $derived(view?.parameters)
  const s = $derived(view?.frame.snapshot)
  const period = $derived(view?.period_s)
  const range = $derived(view?.window)
  const degrees = (a: number) => a * 180 / Math.PI
  const release = $derived(Math.round(degrees(p?.initial_angle_rad ?? 0)))
  let second = $state(saved.second ?? false)
  const series = $derived((range?.samples ?? []).map(row => ({
    time_s: row.time_s, value: second ? row.angular_velocity_rad_s : degrees(row.angle_rad),
  })))
  $effect(() => { if (suspended) untrack(player.pause) })
  onDestroy(() => {
    saved.second = second
    if (s && p) saved.swing = { parameters: p, time: s.time_s }
  })
</script>

<svelte:document onvisibilitychange={() => { if (document.hidden) player.pause() }} />

{#if player.error}
  <p role="alert">{labels[player.error]}</p><button onclick={player.retry}>{text.retry}</button>
{:else if view && p && s && range}
  <Places {locale} location={p.location} gravity={view.gravity_m_s2} select={location => player.change({location})} />
  <div class="ac-scene">
    <PendulumScene {locale} parameters={p} sample={s} history={[]} arc landscape vector={false} trail={false} />
    <span>{labels.period} · {period ? formatTime(period) + ' s' : labels.equilibrium}</span>
  </div>
  <PlaybackBar {locale} mode={view.frame.playing ? 'pause' : 'play'} toggle={player.toggle} reset={player.reset}
    step={{ run: player.step, disabled: player.pending, label: text.step, caption: '+' + tickLabel(.1) + ' s' }}
    timeline={{ start: range.start_s, end: range.end_s, time: s.time_s, valueText: formatTime(s.time_s) + ' s',
      pause: player.pause, drag: player.drag, seekBy: player.seekBy, seek: player.seek }}>
    <button class="halfway" title={labels.hint} disabled={!period || player.pending}
      onclick={() => period && player.seek(period / 4)}><Timer />{labels.crossing}</button>
  </PlaybackBar>
  <div class="ac-inputs">
    <Quantity label={labels.length} value={Math.round(20*p.length_m)} min={5} max={40} reading={format(p.length_m)+' m'}
      lower={labels.lower+' · '+labels.length} raise={labels.raise+' · '+labels.length} pending={player.pending}
      adjust={delta => player.adjust('length', delta)} set={length => player.change({length})} />
    <Quantity label={labels.release} value={release} min={-60} max={60} reading={(release > 0 ? '+' : '')+release+'°'}
      lower={labels.lower+' · '+labels.release} raise={labels.raise+' · '+labels.release} pending={player.pending}
      adjust={delta => player.adjust('degrees', delta)} set={degrees => player.change({degrees})} />
  </div>
  <div class="ac-plots">
    <button aria-pressed={!second} onclick={() => second = false}>{labels.angle}<b>{format(degrees(s.angle_rad))}°</b></button>
    <button aria-pressed={second} onclick={() => second = true}>{labels.velocity}<b>{angular(s.angular_velocity_rad_s)} rad/s</b></button>
  </div>
  <ScientificPlot {series} current={{time_s: s.time_s, value: second ? s.angular_velocity_rad_s : degrees(s.angle_rad)}}
    timeDomain={[range.start_s, range.end_s]} valueDomain={signedDomain(second ? peakSpeed(p) : Math.abs(release))}
    label={second ? labels.velocity : labels.angle} timeLabel={text.time} unit={second ? 'rad/s' : '°'}
    tone={second ? 'speed' : 'height'} formatValue={second ? angular : format} {formatTime} tickLabel={fineTick} />
  {#if player.preview}<p class="ac-note">{text.preview} · {labels.preview}</p>{/if}
{:else}
  <p role="status">{labels.loading}</p>
{/if}
