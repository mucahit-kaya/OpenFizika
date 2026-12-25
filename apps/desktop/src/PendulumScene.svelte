<script lang="ts">
  import Earth from './landscapes/Earth.svelte'
  import Moon from './landscapes/Moon.svelte'
  import Mars from './landscapes/Mars.svelte'
  import { peakSpeed, type PendulumSample, type PendulumParameters } from './pendulum'
  import { messages } from './text'
  import type { Locale } from './locale'
  import { pendulumText } from './pendulumText'
  import { pendulumTitle } from './experiments'

  let { locale, parameters, sample, history, arc, trail, vector, landscape }: {
    locale: Locale
    parameters: PendulumParameters
    sample: PendulumSample
    history: PendulumSample[]
    arc: boolean
    trail: boolean
    vector: boolean
    landscape: boolean
  } = $props()

  const id = $props.id()
  const labels = $derived(pendulumText[locale])
  const { format, angular, fineTick } = $derived(messages[locale])
  const location = $derived(parameters.location)
  const sky = { earth: Earth, moon: Moon, mars: Mars }
  const Background = $derived(sky[location])
  let width = $state(400)
  let height = $state(400)
  const cx = $derived(width / 2)
  const cy = $derived(Math.min(58, height * .15))
  const radius = $derived(Math.min(24, Math.max(14, Math.min(width, height) * .05)))
  const amplitude = $derived(Math.abs(parameters.initial_angle_rad))
  const length = $derived(parameters.length_m)
  const R = $derived(Math.min(height - cy - radius - 52, (cx - radius - 20) / Math.max(.01, Math.sin(amplitude))))
  const pixelsPerMetre = $derived(R / length)
  const distance = $derived(length / 4)
  const span = $derived(distance * pixelsPerMetre)
  const a = $derived(sample.angle_rad)
  const w = $derived(sample.angular_velocity_rad_s)
  const angleLabel = $derived((a >= Math.PI / 36000 ? '+' : '') + format(a * 180 / Math.PI) + '°')
  const x = (theta: number, r = R) => cx + r * Math.sin(theta)
  const y = (theta: number, r = R) => cy + r * Math.cos(theta)
  const wedge = $derived(Math.min(76, R * .4))
  const direction = $derived(Math.sign(w))
  const tipSpace = $derived(Math.min((cx * 2 - 12 - (direction > 0 ? x(a) : width - x(a))) / Math.cos(a),
    (height - 12 - y(a)) / Math.max(.001, -direction * Math.sin(a))))
  // A fixed velocity scale per release. Keep the arrowhead inside the viewport.
  const speed = $derived(length * Math.abs(w))
  const arrow = $derived(Math.min(tipSpace, radius + Math.min(width * .23, 126) * speed / (length * peakSpeed(parameters) || 1)))
  const head = $derived(Math.min(9, (arrow - radius) * .55))
</script>

<svg class={['scene', { lunar: landscape && location === 'moon' }]} role="img" bind:clientWidth={width} bind:clientHeight={height}
  data-location={location}
  aria-label={pendulumTitle[locale] + ', ' + labels.length + ' ' + format(length) + ' m, ' +
    labels.angle + ' ' + angleLabel + ', ' + labels.velocity + ' ' + angular(w) + ' rad/s'}>
  <defs>
    <pattern id="{id}-grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" stroke="var(--of-divider)" fill="none" />
    </pattern>
    <linearGradient id="{id}-steel" x2="0" y2="1">
      <stop stop-color="#f6fbff" /><stop offset=".45" stop-color="#a6bbce" /><stop offset="1" stop-color="#49627c" />
    </linearGradient>
    <radialGradient id="{id}-bob" cx=".32" cy=".22" r=".82">
      <stop stop-color="#91d8ff" /><stop offset=".55" stop-color="#217aec" /><stop offset="1" stop-color="#103f97" />
    </radialGradient>
  </defs>
  <g aria-hidden="true" pointer-events="none">
    {#if landscape}
      <Background {width} {height} />
      <rect class="dusk" {width} {height} fill="#07142d"/>
    {:else}
      <rect width="100%" height="100%" fill="url(#{id}-grid)" />
    {/if}
  </g>

  {#if arc}
    <g fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="5 5">
      <line x1={cx} x2={cx} y1={cy} y2={cy + R} />
      {#if amplitude > 0}
        <path d="M{x(-amplitude)} {y(amplitude)} A{R} {R} 0 0 0 {x(amplitude)} {y(amplitude)}" />
      {/if}
    </g>
    {#if amplitude > 0}
      {#each [-amplitude, amplitude] as endpoint}
        <circle cx={x(endpoint)} cy={y(endpoint)} r="4" fill="var(--ink)" stroke="var(--halo)" stroke-width="2" />
      {/each}
      <path d="M{cx} {cy} v{wedge} A{wedge} {wedge} 0 0 {a > 0 ? 0 : 1} {x(a, wedge)} {y(a, wedge)}Z"
        stroke="var(--ink)" fill="var(--ink)" fill-opacity=".2" />
    {/if}
    <rect x="10" y="12" width="5.6em" height="1.85em" rx="8" fill="var(--halo)" />
    <text x="20" y="12" dy="1.25em">{angleLabel}</text>
  {/if}
  {#if trail && amplitude > 0}
    {#each history as past, i}
      <circle cx={x(past.angle_rad)} cy={y(past.angle_rad)} r="4.5" fill="var(--ink)" stroke="var(--halo)"
        stroke-width="1.5" opacity={(i + 1) / history.length * .85} />
    {/each}
  {/if}

  <g stroke-linecap="round">
    <line x1={cx} y1={cy} x2={x(a)} y2={y(a)} stroke="white" stroke-width="4.5" />
    <line x1={cx} y1={cy} x2={x(a)} y2={y(a)} stroke="#243449" stroke-width="2.4" />
  </g>
  <g transform="translate({cx} {cy})" fill="url(#{id}-steel)" stroke="#314862" stroke-width="1.6">
    <rect x="-45" y="-19" width="90" height="12" rx="4" />
    <path d="M-14 -7H14L9 4Q0 17 -9 4Z" />
    <circle r="6" /><circle r="2" fill="#314862" />
  </g>
  {#if vector && Math.abs(w) > 1e-10 && arrow > radius}
    <g class="tangent" transform="translate({x(a)} {y(a)}) rotate({-a * 180 / Math.PI}) scale({direction} 1)"
      fill="none" stroke-linecap="round" stroke-linejoin="round">
      {#each ['var(--halo)', 'var(--green)'] as color, i}
        <path d="M0 0H{arrow} M{arrow-head} {-head*.65} L{arrow} 0 {arrow-head} {head*.65}"
          stroke={color} stroke-width={i ? 4 : 7} />
      {/each}
    </g>
  {/if}
  <circle class="bob" cx={x(a)} cy={y(a)} r={radius} fill="url(#{id}-bob)" stroke="white" stroke-width="3" />
  <ellipse cx={x(a) - .29 * radius} cy={y(a) - .4 * radius} rx={radius * .25} ry={radius * .15} fill="white" opacity=".6" />
  <g transform="translate(14 {height - 42})">
    <rect width={Math.max(span + 20, 118)} height="36" rx="7" fill="var(--halo)" />
    <path d="M10 6V14M10 10h{span}M{10+span} 6V14" stroke="var(--ink)" stroke-width="2" />
    <text x="10" y="31" font-size=".84em">{fineTick(distance)} m</text>
  </g>
</svg>

<style>
  .scene {
    display: block;
    width: 100%;
    flex: 1 0 var(--scene-min, 310px);
    min-height: var(--scene-min, 310px);
    font-size: min(1em, 5cqw, 20px);
    --ink: #123e75;
    --green: #00684f;
    --halo: #f7fbffef;
  }
  .lunar, :global([data-theme=dark]) .scene {
    --ink: #bbdeff;
    --green: #56efc6;
    --halo: #10223df2;
  }
  text { fill: var(--ink); font-weight: 650; }
  .dusk { opacity: 0; }
  :global([data-theme=dark]) .dusk { opacity: .43; }
  :global([data-theme=dark]) .lunar .dusk { opacity: .08; }
  :global([data-theme=dark]) .scene[data-location=mars] .dusk { opacity: .34; }
</style>
