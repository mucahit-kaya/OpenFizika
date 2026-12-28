<script lang="ts">
  import type { Locale } from '../locale'
  import type { LocationId } from '../locations'
  import type { Sample } from '../playback'
  import { messages, ticks } from '../text'
  import Earth from '../landscapes/Earth.svelte'
  import Moon from '../landscapes/Moon.svelte'
  import Mars from '../landscapes/Mars.svelte'

  type Lane = { location: LocationId; point: Sample; dots: Sample[] }
  let { locale, left, right, start, landscape, trail }: {
    locale: Locale
    left: Lane
    right: Lane
    start: number
    landscape: boolean
    trail: boolean
  } = $props()

  const id = $props.id()
  const { text, spokenHeight, tickLabel } = $derived(messages[locale])
  let width = $state(500)
  let height = $state(300)
  const ruler = $derived(width < 420 ? 58 : 70)
  const span = $derived((width - ruler) / 2)
  const radius = $derived(Math.min(16, Math.max(10, span / 13)))
  const bottom = $derived(height - radius - 14)
  const y = (h: number) => bottom - h / start * (bottom - 26)
  const cx = $derived(span / 2)
  const ground = $derived(bottom + radius)
  const lanes = $derived([
    { lane: left, cy: y(left.point.height_m), color: '#135ecd' },
    { lane: right, cy: y(right.point.height_m), color: '#b65308' },
  ])
  const marks = $derived(ticks(start, start % 8 === 0 && height >= 350 ? 8 : 4))
  const description = (lane: Lane) => text[lane.location] + ' ' + spokenHeight(lane.point.height_m)
</script>

<svg class="pair-scene" role="img" aria-label={text.height + ' · ' + description(left) + ', ' + description(right)}
  bind:clientWidth={width} bind:clientHeight={height}>
  {#each lanes as { lane, cy, color }, i}
    <svg data-location={lane.location} x={i ? span + ruler : 0} width={span} {height} overflow="hidden">
      <defs>
        <radialGradient id="{id}-ball-{i}" cx=".32" cy=".23" r=".78">
          <stop stop-color={i ? '#fff1aa' : '#a9e3ff'} />
          <stop offset=".61" stop-color={i ? '#ffae24' : '#2678ec'} />
          <stop offset="1" stop-color={color} />
        </radialGradient>
      </defs>
      {#if landscape}
        <g aria-hidden="true">
          {#if lane.location === 'earth'}<Earth width={span} height={ground} />
          {:else if lane.location === 'moon'}<Moon width={span} height={ground} />
          {:else}<Mars width={span} height={ground} />{/if}
          <rect class="dusk" width={span} height={ground} fill="#07142d" />
        </g>
      {/if}
      {#each marks as mark}
        <line x2={span} y1={y(mark)} y2={y(mark)} stroke="var(--of-secondary)" stroke-opacity=".38" stroke-dasharray="3 5" />
      {/each}
      <rect y={ground} width={span} height="14" fill="var(--of-control)" />
      <line x2={span} y1={ground} y2={ground} stroke="var(--of-secondary)" stroke-width="1.5" />
      <g stroke-dasharray="5 4">
        <line x1={cx} x2={i ? 0 : span} y1={cy} y2={cy} stroke="white" stroke-width="4" />
        <line x1={cx} x2={i ? 0 : span} y1={cy} y2={cy} stroke={color} stroke-width="2" />
      </g>
      {#if trail}
        {#each lane.dots as dot}
          {#if dot.time_s < lane.point.time_s}
            <circle {cx} cy={y(dot.height_m)} r="3" fill={color} stroke="white" stroke-width="1.2" />
          {/if}
        {/each}
      {/if}
      <circle class="ball" {cx} {cy} r={radius} fill="url(#{id}-ball-{i})" stroke="white" stroke-width="2" />
      <ellipse cx={cx - radius * .3} cy={cy - radius * .4} rx={radius * .25} ry={radius * .16} fill="white" opacity=".58" />
    </svg>
  {/each}
  <rect x={span} width={ruler} {height} fill="var(--of-quiet)" />
  {#each marks as mark}
    <text x={width / 2} y={y(mark)} dy=".35em" text-anchor="middle">{tickLabel(mark)}</text>
  {/each}
  <text x={width / 2} y={height - 5} text-anchor="middle">m</text>
</svg>

<style>
  .pair-scene {
    display: block; width: 100%; flex: 1 0 220px; min-height: 220px;
    background: var(--of-control); font-size: clamp(12px, 3.5cqw, 16px);
  }
  text { fill: var(--of-secondary); font-weight: 550; }
  .dusk { opacity: 0; }
  :global([data-theme=dark]) .dusk { opacity: .36; }
  :global([data-theme=dark]) [data-location=moon] .dusk { opacity: .08; }
</style>
