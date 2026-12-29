<script lang="ts">
  import { Activity, BookOpen, Clock3, Eye, Gauge, SlidersHorizontal, Timer } from '@lucide/svelte'
  import type { Lab } from '../academy/study.svelte'
  import { onDestroy, untrack } from 'svelte'
  import type { ViewProps } from '../LabShell.svelte'
  import { messages } from '../text'
  import { gravity } from '../locations'
  import { guide } from '../guide'
  import Guide from '../Guide.svelte'
  import ScientificPlot from '../ScientificPlot.svelte'
  import PlaybackBar from '../PlaybackBar.svelte'
  import { ui, lessons, levels, type Level } from '../academy/copy'
  import Quantity from '../academy/Quantity.svelte'
  import Places from '../academy/Places.svelte'
  import { motionText } from './text'
  import { createMotion } from './player.svelte'
  import { springCycles, type Kind, type Spec } from './model'
  import Scene from './Scene.svelte'

  let { locale, kind, layout, lab, suspended = false }: {
    locale: ViewProps['locale']; kind: Kind; layout?: ViewProps['layout']; lab?: Lab; suspended?: boolean
  } = $props()
  const saved = untrack(() => lab)
  const player = createMotion(untrack(() => kind), saved?.motion)
  const { text, format, formatTime, formatHeight, tickLabel } = $derived(messages[locale])
  const t = $derived(motionText[locale])
  const flight = $derived(kind === 'projectile')
  const incline = $derived(kind === 'ramp')
  const orbit = $derived(kind === 'circle')
  const note = $derived({projectile:t.fallNote, spring:t.note, ramp:t.rampNote, circle:t.circleNote}[kind])
  const jumpLabel = $derived({projectile:t.apex, spring:t.crossing, ramp:t.half, circle:t.quarter}[kind])
  const jumpDivisor = $derived({projectile:2, spring:4*springCycles, ramp:2, circle:8}[kind])
  const spec = $derived(player.spec)
  const data = $derived(player.data)
  const frame = $derived(player.frame)
  const sample = $derived(frame?.sample)
  const end = $derived(sample?.duration_s ?? 0)
  const period = $derived(end / springCycles)
  const time = $derived(sample?.time_s ?? 0)
  const mode = $derived(frame?.playing ? 'pause' : time >= end ? 'replay' : 'play')
  const first = $derived({projectile:text.height,spring:t.position,ramp:t.distance,circle:t.x}[kind])
  const second = $derived({projectile:t.vertical,spring:t.velocity,ramp:text.speed,circle:t.y}[kind])
  const secondUnit = $derived(orbit ? 'm' : 'm/s')
  const ordinate = $derived(orbit ? 'y_m' : flight ? 'vy_m_s' : 'vx_m_s')
  const pos = $derived(flight ? formatHeight(sample?.y_m ?? 0) : formatTime(sample?.x_m ?? 0))
  const secondReading = $derived(formatTime(sample?.[ordinate] ?? 0))
  const series = $derived(data?.trajectory ?? [])
  const positions = $derived(series.map(s => ({time_s:s.time_s,value:flight ? s.y_m : s.x_m})))
  const secondSeries = $derived(series.map(s => ({time_s:s.time_s,value:s[ordinate]})))
  const extent = $derived(Math.max(...positions.map(p => p.value)) * 1.02 || 1)
  const limit = $derived(Math.max(...secondSeries.map(p => Math.abs(p.value))) * 1.02 || 1)
  const reading = $derived(formatTime(time)+' s, '+first+' '+pos+' m, '+second+' '+secondReading+' '+secondUnit)
  const location = $derived(flight ? 'x = '+format(sample?.x_m ?? 0)+' m'
    : incline ? t.incline+' '+(spec.kind === 'ramp' ? spec.angle : 0)+'°'
    : orbit && spec.kind === 'circle' ? (spec.clockwise ? t.cw : t.ccw) : t.equilibrium)
  const view = $state({ path:true, landscape:true, marks:true, arrows:true })
  const toggles = $derived(flight ? ['path','marks','landscape'] as const
    : orbit ? ['arrows','marks'] as const : ['marks'] as const)
  let guideOpen = $state(false)
  let trigger: HTMLButtonElement
  let activity = $state<Level>('primary')
  const course = $derived(lessons[locale][kind])
  const lesson = $derived(course[activity])
  $effect(() => { if (suspended) untrack(player.pause) })
  onDestroy(() => {
    if (saved && sample && data) saved.motion = { parameters: data.spec, time: sample.time_s }
  })

  function fields(s: Spec) {
    if (s.kind === 'ramp') return [
      {label:t.incline,min:0,max:12,value:s.angle/5,reading:s.angle+'°',update:(i:number) => ({...s,angle:i*5})},
      {label:t.length,min:2,max:12,value:s.length,reading:s.length+' m',update:(i:number) => ({...s,length:i})},
      {label:t.friction,min:0,max:6,value:s.tenths,reading:'μ = '+tickLabel(s.tenths/10),update:(i:number) => ({...s,tenths:i})},
    ]
    if (s.kind === 'circle') return [
      {label:t.radius,min:1,max:6,value:s.radius_cm/50,reading:tickLabel(s.radius_cm/100)+' m',update:(i:number) => ({...s,radius_cm:i*50})},
      {label:t.period,min:2,max:12,value:s.period_ms/500,reading:tickLabel(s.period_ms/1000)+' s',update:(i:number) => ({...s,period_ms:i*500})},
    ]
    return s.kind === 'projectile' ? [
      {label:t.speed, min:1, max:6, value:s.speed/5, reading:s.speed+' m/s', update:(i:number) => ({...s,speed:i*5})},
      {label:t.angle, min:3, max:15, value:s.angle/5, reading:s.angle+'°', update:(i:number) => ({...s,angle:i*5})},
    ] : [
      {label:t.mass, min:1, max:6, value:s.grams/500, reading:tickLabel(s.grams/1000)+' kg', update:(i:number) => ({...s,grams:i*500})},
      {label:t.stiffness, min:1, max:8, value:s.stiffness/5, reading:s.stiffness+' N/m', update:(i:number) => ({...s,stiffness:i*5})},
      {label:t.amplitude, min:1, max:8, value:s.cm/5, reading:format(s.cm/100)+' m', update:(i:number) => ({...s,cm:i*5})},
    ]
  }

  function setField(field: ReturnType<typeof fields>[number], i: number) {
    if (i !== field.value && i >= field.min && i <= field.max) void player.configure(field.update(i))
  }
</script>

<svelte:document onvisibilitychange={() => { if (document.hidden) player.pause() }} />

{#snippet tools()}
  <button class="guide-trigger icon" bind:this={trigger} aria-haspopup="dialog" title={guide[locale].title}
    aria-label={guide[locale].title} onclick={() => { player.pause(); guideOpen = true }}><BookOpen /></button>
{/snippet}

{#snippet controls(s: Spec)}
  <div class="ac-inputs">
    {#each fields(s) as field}
      <Quantity {...field} lower={'− '+field.label} raise={'+ '+field.label} pending={false} set={i => setField(field,i)}
        adjust={delta => setField(field,field.value+delta)} />
    {/each}
  </div>
  {#if s.kind === 'projectile'}
    <Places {locale} location={s.location} gravity={gravity[s.location]}
      select={location => { if (s.location !== location) void player.configure({...s,location}) }}/>
  {:else if s.kind === 'circle'}
    <div class="directions" role="group" aria-label={t.sense}>
      {#each [false,true] as clockwise}
        <button aria-pressed={s.clockwise === clockwise}
          onclick={() => { if (s.clockwise !== clockwise) void player.configure({...s,clockwise}) }}>
          <span aria-hidden="true">{clockwise ? '↻' : '↺'}</span>{clockwise ? t.cw : t.ccw}
        </button>
      {/each}
    </div>
  {/if}
{/snippet}

{#snippet summary()}
  {#if sample && series.length}
    <dl class="facts">
      {#if flight}
        <div><dt>{t.range}</dt><dd>{format(series.at(-1)!.x_m)} m</dd></div>
        <div><dt>{t.horizontal}</dt><dd>{format(sample.vx_m_s)} m/s</dd></div>
      {:else if incline}
        <div><dt>{t.acceleration}</dt><dd>{formatTime(sample.acceleration_m_s2)} m/s²</dd></div>
      {:else if orbit}
        <div><dt>{text.speed}</dt><dd>{formatTime(Math.abs(series[0].vy_m_s))} m/s</dd></div>
        <div><dt>{t.center}</dt><dd>{formatTime(sample.acceleration_m_s2)} m/s²</dd></div>
      {:else}
        <div><dt>{t.period}</dt><dd>{formatTime(period)} s</dd></div>
      {/if}
    </dl>
    {#if incline && sample.acceleration_m_s2 === 0}<p class="motion-note" role="status">{t.rest}</p>{/if}
  {/if}
{/snippet}

{#snippet scene()}
  {#if sample && data && frame}
    <Scene spec={data.spec} {sample} points={series} label={t[kind]+', '+reading+', '+location}
      caption={location} decimal={locale === 'en' ? '.' : ','} {...view}/>
    <PlaybackBar {locale} {mode} disabled={player.pending}
      toggle={() => player.send({type:mode})} reset={() => player.send({type:'reset'})}
      step={{run:() => player.send({type:'step'}), disabled:time >= end, label:text.step, caption:'+'+tickLabel(.1)+' s'}}
      timeline={{ start:0,end,time,valueText:reading,pause:player.pause,seek:player.seek,
        seekBy:delta => player.seek(Math.max(0,Math.min(end,time+delta))) }}>
      <button class="halfway" disabled={player.pending} onclick={() => player.seek(end/jumpDivisor)}>
        <Timer />{jumpLabel}
      </button>
    </PlaybackBar>
  {/if}
{/snippet}

{#snippet plots()}
  {#if sample}
    <ScientificPlot series={positions} current={{time_s:time,value:flight ? sample.y_m : sample.x_m}}
      timeDomain={[0,end]} valueDomain={[flight || incline ? 0 : -extent,extent]} label={first}
      timeLabel={text.time} unit="m" tone="height" formatValue={flight ? formatHeight : formatTime}
      {formatTime} {tickLabel}/>
    <ScientificPlot series={secondSeries} current={{time_s:time,value:sample[ordinate]}}
      timeDomain={[0,end]} valueDomain={[incline ? 0 : -limit,limit]} label={second}
      timeLabel={text.time} unit={secondUnit} tone="speed" formatValue={formatTime} {formatTime} {tickLabel}/>
  {/if}
{/snippet}

{#snippet content()}
  {#if player.error}
    <p role="alert">{text[player.error]}</p><button onclick={player.retry}>{text.retry}</button>
  {:else if frame && data && sample}
    {#if layout}
      <div class="workspace" aria-busy={player.pending}>
        <aside class="settings panel">
          <section class="conditions">
            <h2><SlidersHorizontal />{text.conditions}</h2>
            {@render controls(spec)}
            {@render summary()}
          </section>
          <section>
            <h2><Gauge />{text.rate}</h2>
            <div class="rates" role="group" aria-label={text.rate}>
              {#each [0.25,0.5,1,2] as rate}
                <button aria-pressed={frame.rate === rate} onclick={() => player.send({type:'rate', rate})}>{tickLabel(rate)}×</button>
              {/each}
            </div>
          </section>
          <section>
            <h2><Eye />{text.settings}</h2>
            {#each toggles as key}
              <button class="option" role="switch" aria-checked={view[key]} onclick={() => view[key] = !view[key]}>
                {key === 'landscape' ? text.landscape : t[key]}<span aria-hidden="true"></span>
              </button>
            {/each}
            <p class="motion-note">{note}</p>
          </section>
        </aside>
        <section class="experiment panel" aria-label={t[kind]}>
          <dl class="compact">
            <div><dt>{text.time}</dt><dd>{formatTime(time)} s</dd></div>
            <div><dt>{first}</dt><dd class="height">{pos} m</dd></div>
            <div><dt>{second}</dt><dd class="speed">{secondReading} {secondUnit}</dd></div>
          </dl>
          {@render scene()}
        </section>
        <section class="measurements panel">
          <h2><Activity />{text.measurements}</h2>
          <div class="clock"><span><Clock3 size={18}/>{text.time}</span><strong>{formatTime(time)} <small>s</small></strong></div>
          {@render plots()}
          <div class="legend"><span>{text.elapsed}</span><span>{text.predicted}</span></div>
        </section>
      </div>
    {:else}
      <div class="mini-motion" aria-busy={player.pending}>
        {@render controls(spec)}
        {@render summary()}
        {@render scene()}
        {@render plots()}
        <p class="motion-note">{note} {player.preview ? ui[locale].browser : ''}</p>
      </div>
    {/if}
    <span class="motion-status" role="status">{frame.contact ? (incline ? t.finish : text.contact) : ''}</span>
  {:else}
    <p role="status">{text.loading}</p>
  {/if}
{/snippet}

{#if layout}
  {@render layout(content, player.preview ? {label:text.preview,description:ui[locale].browser} : undefined, tools)}
{:else}
  {@render content()}
{/if}

{#if guideOpen}
  <Guide labels={{...guide[locale],close:text.close}} items={levels} bind:activity
    itemTitle={level => course[level].title}
    close={() => { guideOpen=false; trigger?.focus({preventScroll:true}) }}>
    {#snippet introduction()}<p>{note}</p>{/snippet}
    {#snippet task()}
      <h3>{lesson.question}</h3>
      {#each lesson.intro as line}<p>{line}</p>{/each}
      <ol>{#each lesson.task as action}<li>{action}</li>{/each}</ol>
    {/snippet}
    {#snippet answer()}
      {#each lesson.solution as line}<p>{line}</p>{/each}
      {#each lesson.equations as equation}<p>{equation}</p>{/each}
    {/snippet}
  </Guide>
{/if}

<style>
  .directions { display: flex; flex-wrap: wrap; gap: 6px; }
  .directions button { flex: 1 1 98px; font-size: .88em; padding-inline: 5px; gap: 4px; white-space: normal; }
  .directions:lang(de) button { flex-basis: 12em; }
  .directions span { font-size: 1.44em; line-height: 1; }
  .facts dt { overflow-wrap: anywhere; }
  .motion-status { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  .motion-note { font-size: .88em; line-height: 1.45; color: var(--of-secondary); margin-top: 10px; }
  .ac-inputs { margin-bottom: 10px; }
  @media (min-width: 1150px) and (max-height: 810px) {
    .settings .ac-inputs { margin-block: 4px; gap: 5px; }
    .settings .facts { margin-block: 6px 0; gap: 2px; }
    .settings .motion-note { margin-top: 5px; line-height: 1.32; }
    .settings :global(.ac-control label) { margin-bottom: 1px; }
  }
  .facts { display: grid; gap: 5px; margin-block: 10px; }
  .facts div { display: flex; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
  .mini-motion :global(.plot .caption) { display: flex; }
  .mini-motion { overflow-wrap: anywhere; }
  .mini-motion :global(.actions) { flex-wrap: wrap; }
  .mini-motion :global(.plot) { min-height: 186px; }
  .mini-motion :global(.plot svg) { height: 150px; }
  .settings :global(.ac-places) { justify-content: start; gap: 5px; }
  .settings :global(.ac-places button) { padding-inline: 5px; flex: 1; }
  .settings :global(.ac-places span) { width: 100%; }
  .settings :global(.ac-control) { flex-basis: 100%; }
</style>
