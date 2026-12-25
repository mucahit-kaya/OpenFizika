<script lang="ts">
  import type { Sample } from './playback'
  import { formatHeight, text, tickLabel, ticks } from './text'

  let { trace, startHeight, sample, vector, trail, guide }: {
    trace: Sample[]
    startHeight: number
    sample: Sample
    vector: boolean
    trail: boolean
    guide: boolean
  } = $props()

  let width = $state(400)
  let height = $state(380)
  const top = 38
  const bottom = $derived(height - 58)
  const x = $derived(Math.round(width * 0.51))
  const y = (h: number) => bottom - (h / startHeight) * (bottom - top)
  const ballY = $derived(y(sample.height_m))
  const radius = $derived(width < 400 ? 14 : 18)
  const intervals = $derived(startHeight % 8 === 0 && bottom - top >= 270 ? 8 : 4)
  const scale = $derived(ticks(startHeight, intervals))
  const marks = $derived(ticks(startHeight, intervals * 5))
  // The ruler rescales with height. The arrow always uses 26% of its span per 28 m/s.
  const length = $derived(Math.abs(sample.velocity_m_s) / 28 * (bottom - top) * 0.26)
  const head = $derived(Math.min(6, length))
</script>

<svg class="scene" role="img" bind:clientWidth={width} bind:clientHeight={height}
  aria-label={text.height + ' ' + formatHeight(sample.height_m, true) + ' m, ' + text.velocity + ' ' + sample.velocity_m_s.toFixed(2) + ' m/s'}>
  <defs>
    <radialGradient id="sphere" cx="32%" cy="25%" r="80%">
      <stop stop-color="var(--of-focus)" />
      <stop offset="0.62" stop-color="var(--of-action)" />
      <stop offset="1" stop-color="color-mix(in srgb, var(--of-action), black 32%)" />
    </radialGradient>
    <pattern id="soil" width="10" height="10" patternUnits="userSpaceOnUse">
      <path d="M0 10 10 0" stroke="var(--of-secondary)" opacity=".16" />
    </pattern>
  </defs>

  {#each scale as h, i}
    <line x1="84" x2={width - 16} y1={y(h)} y2={y(h)}
      stroke="var(--of-secondary)" stroke-opacity={i % 2 ? 0.12 : 0.23} stroke-dasharray="3 5" />
    <text x="76" y={y(h) + 5} text-anchor="end">{tickLabel(h)} m</text>
  {/each}
  <line x1="84" x2="84" y1={top} y2={bottom} stroke="var(--of-secondary)" />
  {#each marks as h, i}
    <line x1="84" x2={i % 5 === 0 ? 97 : 90} y1={y(h)} y2={y(h)} stroke="var(--of-secondary)" />
  {/each}

  <g transform="translate(0 {bottom + radius})">
    <rect width={width} height="60" fill="var(--of-divider)" />
    <rect width={width} height="60" fill="url(#soil)" />
    <line x2={width} stroke="var(--of-secondary)" stroke-width="2" />
    <text x={width - 18} y="25" text-anchor="end">{text.ground}</text>
  </g>

  {#if guide}
    <line x1="84" x2={x} y1={ballY} y2={ballY} stroke="var(--of-position)" stroke-dasharray="6 4" stroke-width="1.8" />
    <text class="altitude" x={x + radius + 16} y={ballY + 5}>{formatHeight(sample.height_m)} m</text>
  {/if}
  {#if trail}
    {#each trace as point}
      {#if point.time_s < sample.time_s}
        <circle cx={x} cy={y(point.height_m)} r="3.5" fill="var(--of-position)" opacity=".42" />
      {/if}
    {/each}
  {/if}
  {#if vector && sample.velocity_m_s < 0}
    <g class="arrow" transform="translate({x - radius - 19} {ballY})" stroke="var(--of-speed)"
      stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line y1={-length} y2="0" />
      <path d="M {-head} {-head} L 0 0 L {head} {-head}" />
    </g>
  {/if}
  <circle class="ball" cx={x} cy={ballY} r={radius} fill="url(#sphere)" stroke="var(--of-action)" />
  <ellipse cx={x - radius * .3} cy={ballY - radius * .4}
    rx={radius * .26} ry={radius * .16} fill="white" opacity=".42" />
</svg>

<style>
  .scene {
    display: block;
    width: 100%;
    flex: 1 0 310px;
    min-height: 310px;
    background: color-mix(in srgb, var(--of-position) 4%, var(--of-panel));
  }
  text { font-size: 0.85em; fill: var(--of-secondary); }
  .altitude { fill: var(--of-position); font-size: 1em; font-weight: 650; }
</style>
