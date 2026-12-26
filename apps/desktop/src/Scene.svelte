<script lang="ts">
  import Earth from './landscapes/Earth.svelte'
  import Moon from './landscapes/Moon.svelte'
  import Mars from './landscapes/Mars.svelte'
  import type { Parameters, Sample } from './playback'
  import type { Locale } from './locale'
  import { messages, ticks } from './text'

  let { locale = 'en', landscape, location, trace, startHeight, sample, vector, trail, guide }: {
    locale?: Locale
    location: Parameters['location']
    landscape: boolean
    trace: Sample[]
    startHeight: number
    sample: Sample
    vector: boolean
    trail: boolean
    guide: boolean
  } = $props()

  const { text, format, formatHeight, spokenHeight, tickLabel } = $derived(messages[locale])
  let width = $state(400)
  let height = $state(380)
  const top = 38
  const bottom = $derived(height - 58)
  const x = $derived(Math.round(width * 0.51))
  const y = (h: number) => bottom - (h / startHeight) * (bottom - top)
  const ballY = $derived(y(sample.height_m))
  const radius = $derived(width < 400 ? 14 : 18)
  // Zero maps to the ball centre. The decorative terrain ends at its lower edge.
  const ground = $derived(bottom + radius)
  const label = $derived(formatHeight(sample.height_m) + ' m')
  const labelX = $derived(x + radius + (landscape ? (width < 400 ? 9 : 13) : 16))
  const intervals = $derived(startHeight % 8 === 0 && bottom - top >= 270 ? 8 : 4)
  const scale = $derived(ticks(startHeight, intervals))
  const marks = $derived(ticks(startHeight, intervals * 5))
  // The ruler rescales with height. The arrow always uses 26% of its span per 28 m/s.
  const length = $derived(Math.abs(sample.velocity_m_s) / 28 * (bottom - top) * 0.26)
  const head = $derived(Math.min(6, length))
</script>

<svg class={["scene", {scenic: landscape}]} data-location={location} role="img" bind:clientWidth={width} bind:clientHeight={height}
  aria-label={text.height + ' ' + spokenHeight(sample.height_m) + ', ' + text.velocity + ' ' + format(sample.velocity_m_s) + ' m/s'}>
  <defs>
    <linearGradient id="ruler-wash">
      <stop stop-color="var(--wash)" stop-opacity=".95"/>
      <stop offset=".58" stop-color="var(--wash)" stop-opacity=".82"/>
      <stop offset="1" stop-color="var(--wash)" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="sphere" cx="32%" cy="25%" r="80%">
      <stop stop-color="var(--of-focus)" />
      <stop offset="0.62" stop-color="var(--of-action)" />
      <stop offset="1" stop-color="color-mix(in srgb, var(--of-action), black 32%)" />
    </radialGradient>
    <pattern id="soil" width="10" height="10" patternUnits="userSpaceOnUse">
      <path d="M0 10 10 0" stroke="var(--of-secondary)" opacity=".16" />
    </pattern>
  </defs>

  {#if landscape}
    <g class="landscape" aria-hidden="true" pointer-events="none">
      {#if location === 'earth'}
        <Earth {width} height={ground} />
      {:else if location === 'moon'}
        <Moon {width} height={ground} />
      {:else}
        <Mars {width} height={ground} />
      {/if}
      <rect class="dusk" {width} height={ground} fill="#07142d"/>
      <rect width={width < 400 ? 124 : 158} height={ground} fill="url(#ruler-wash)" />
    </g>
  {/if}

  {#each scale as h, i}
    <line x1="84" x2={width - 16} y1={y(h)} y2={y(h)}
      stroke="var(--of-secondary)" stroke-opacity={landscape ? (i % 2 ? .14 : .23) : (i % 2 ? .12 : .23)} stroke-dasharray="3 5" />
    <text x="76" y={y(h) + 5} text-anchor="end">{tickLabel(h)} m</text>
  {/each}
  <line x1="84" x2="84" y1={top} y2={bottom} stroke="var(--of-secondary)" />
  {#each marks as h, i}
    <line x1="84" x2={i % 5 === 0 ? 97 : 90} y1={y(h)} y2={y(h)} stroke="var(--of-secondary)" />
  {/each}

  <g transform="translate(0 {ground})">
    <rect width={width} height="60" fill={landscape ? "var(--soil)" : "var(--of-divider)"} />
    <rect width={width} height="60" fill="url(#soil)" />
    <line x2={width} stroke="var(--of-secondary)" stroke-width="2" />
    <text x={width - 18} y="25" text-anchor="end">{text.ground}</text>
  </g>

  {#if guide}
    {#if landscape}
      <line x1="84" x2={x} y1={ballY} y2={ballY} stroke="var(--halo)" stroke-width="4" stroke-dasharray="6 4" />
      <rect x={labelX-7} y={ballY-15} width={(label.length*0.57+0.9)+'em'} height="30" fill="var(--label-bg)" rx="8" />
    {/if}
    <line x1="84" x2={x} y1={ballY} y2={ballY} stroke="var(--of-position)" stroke-dasharray="6 4" stroke-width="1.8" />
    <text class="altitude" x={labelX} y={ballY} dy={landscape ? ".34em" : "5"}>{label}</text>
  {/if}
  {#if trail}
    {#each trace as point}
      {#if point.time_s < sample.time_s}
        <circle cx={x} cy={y(point.height_m)} r="3.5" fill="var(--of-position)" stroke={landscape ? "var(--halo)" : "none"} stroke-width="1.4" opacity={landscape ? 0.86 : .42} />
      {/if}
    {/each}
  {/if}
  {#if vector && sample.velocity_m_s < 0}
    <g class="arrow" transform="translate({x - radius - 19} {ballY})" stroke="var(--of-speed)"
      stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
      {#if landscape}
        <path d={'M0 '+(-length)+' V0 M'+(-head)+' '+(-head)+' L0 0 '+head+' '+(-head)} stroke="var(--halo)" stroke-width="6" />
      {/if}
      <line y1={-length} y2="0" />
      <path d="M {-head} {-head} L 0 0 L {head} {-head}" />
    </g>
  {/if}
  {#if landscape}
    <circle cx={x} cy={ballY} r={radius + 2.2} fill="#ffffff" opacity=".96" />
  {/if}
  <circle class="ball" cx={x} cy={ballY} r={radius} fill="url(#sphere)" stroke="var(--of-action)" />
  <ellipse cx={x - radius * .3} cy={ballY - radius * .4}
    rx={radius * .26} ry={radius * .16} fill="white" opacity=".42" />
</svg>

<style>
  .scene {
    display: block;
    width: 100%;
    flex: 1 0 var(--scene-min, 310px);
    min-height: var(--scene-min, 310px);
    font-size: min(1em, 6cqw, 21px);
    background: color-mix(in srgb, var(--of-position) 4%, var(--of-panel));
  }
  text { font-size: 0.85em; fill: var(--of-secondary); }
  .altitude { fill: var(--of-position); font-size: 1em; font-weight: 650; }

  .scenic {
    --of-secondary: #24465b;
    --of-position: #1056b0;
    --of-focus: #7ac1ff;
    --of-speed: #00684f;
    --label-bg: #f8fcff;
    --wash: #e6f5ff;
    --halo: #ffffffed;
    --soil: #d3e6bf;
  }
  .scenic[data-location="mars"] {
    --of-secondary: #663322;
    --wash: #fff1d9;
    --soil: #f0b484;
  }
  .scenic[data-location="moon"], :global([data-theme=dark]) .scenic {
    --of-secondary: #edf4ff;
    --wash: #10223d;
    --label-bg: #11233f;
    --halo: #0e2345ed;
    --of-position: #abd7ff;
    --of-speed: #56efc6;
    --soil: #384663;
  }
  :global([data-theme=dark]) .scenic[data-location="earth"] { --soil: #204444; }
  :global([data-theme=dark]) .scenic[data-location="mars"] { --soil: #643b39; }
  .dusk { opacity: 0; }
  :global([data-theme=dark]) .scenic .dusk { opacity: .43; }
  :global([data-theme=dark]) .scenic[data-location="moon"] .dusk { opacity: .08; }
  :global([data-theme=dark]) .scenic[data-location="mars"] .dusk { opacity: .34; }
  .scenic .altitude { font-weight: 700; }
  @container (max-width: 335px) {
    .scenic .altitude { font-size: .9em; }
  }
</style>
