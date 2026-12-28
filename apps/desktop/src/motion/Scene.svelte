<script lang="ts">
  import type { Spec, Sample } from './model'
  import Earth from '../landscapes/Earth.svelte'
  import Moon from '../landscapes/Moon.svelte'
  import Mars from '../landscapes/Mars.svelte'
  import Incline from './Incline.svelte'
  import Orbit from './Orbit.svelte'
  import Track from './Track.svelte'

  let { spec, points, sample, label, caption, decimal, path, marks, landscape, arrows }: {
    spec: Spec; points: Sample[]; sample: Sample; label: string; caption: string; decimal: string
    path: boolean; marks: boolean; landscape: boolean; arrows: boolean
  } = $props()
  let width = $state(400)
  let height = $state(360)
  const id = $props.id()
  const Landscape = $derived(spec.kind === 'projectile' ? {earth:Earth,moon:Moon,mars:Mars}[spec.location] : Earth)
  const range = $derived(points.at(-1)!.x_m)
  const top = $derived(points[(points.length-1)/2].y_m)
  const unit = $derived(spec.kind === 'projectile' ?
    Math.max(.001,Math.min((width-54)/range,(height-78)/top)) : 1)
  const start = $derived((width-range*unit)/2)
  const floor = $derived(height-44)
  const cx = $derived(start+sample.x_m*unit)
  const cy = $derived(floor-sample.y_m*unit)
  const curve = $derived(points.map(p => (start+p.x_m*unit)+','+(floor-p.y_m*unit)).join(' '))
  const marksAt = $derived(points.filter((_,i) => i % ((points.length-1)/8) === 0))
</script>

<div class="motion-scene" bind:clientWidth={width} bind:clientHeight={height}>
  {#if spec.kind === 'projectile'}
    <svg {width} {height} role="img" aria-label={label}>
      <defs>
        <radialGradient id={id+'-ball'} cx=".29" cy=".2" r=".82">
          <stop stop-color="#fff5c3"/><stop offset=".45" stop-color="#ffaf36"/><stop offset="1" stop-color="#bd4122"/>
        </radialGradient>
        <clipPath id={id+'-flown'}><rect width={cx} {height}/></clipPath>
      </defs>
      {#if landscape}<Landscape {width} height={floor+10} />{:else}<rect {width} {height} fill="#d5e8f4"/>{/if}
      <rect y={floor+10} {width} height="35" fill="#163448" />
      {#if marks}
        {#each marksAt as point}
          <path d="M{start+point.x_m*unit} {floor+10}v7" stroke="#d6e5f1" stroke-width="2"/>
        {/each}
        <text x={width/2} y={height-6} text-anchor="middle" fill="#fff" font-weight="600" font-size="14">{caption}</text>
      {/if}
      {#if path}
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polyline points={curve} stroke="#fff" stroke-width="5" opacity=".7"/>
          <polyline points={curve} stroke="#184777" stroke-width="2" stroke-dasharray="5 6"/>
          <polyline points={curve} stroke="#094fb3" stroke-width="3" clip-path={'url(#'+id+'-flown)'}/>
        </g>
        {#each marksAt as point}
          <circle cx={start+point.x_m*unit} cy={floor-point.y_m*unit} r="3.6" fill="#14396a" stroke="white"/>
        {/each}
      {/if}
      <circle {cx} {cy} r="10" fill={'url(#'+id+'-ball)'} stroke="white" stroke-width="2"/>
    </svg>
  {:else if spec.kind === 'ramp'}
    <svg {width} {height} role="img" aria-label={label}>
      <Incline {width} {height} {marks} metres={spec.length} angle={spec.angle} progress={sample.x_m/spec.length} />
    </svg>
  {:else if spec.kind === 'circle'}
    <svg {width} {height} role="img" aria-label={label}>
      <Orbit {width} {height} {marks} {arrows} radius={spec.radius_cm/100}
        x={sample.x_m} y={sample.y_m} vx={sample.vx_m_s} vy={sample.vy_m_s} />
    </svg>
  {:else}
    <svg {width} {height} viewBox="0 0 640 324" role="img" aria-label={label}>
      <Track x={sample.x_m} {marks} {caption} {decimal}/>
    </svg>
  {/if}
</div>

<style>
  .motion-scene { position: relative; flex: 1 1 0; min-height: var(--scene-min,240px); overflow: hidden; background: #d3ebe4; }
  .motion-scene > svg { position: absolute; inset: 0; display: block; }
  :global(.ac-lab) .motion-scene { height: clamp(205px,27vh,290px); min-height: 0; border-radius: 12px; }
</style>
