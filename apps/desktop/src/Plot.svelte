<script lang="ts">
  import type { Sample } from './playback'
  import type { Locale } from './locale'
  import { messages, ticks } from './text'

  let { locale = 'en', samples, duration, quantity, sample, maximum, unit }: {
    locale?: Locale
    samples: Sample[]
    duration: number
    quantity: 'height' | 'speed'
    sample: Sample
    maximum: number
    unit: string
  } = $props()

  const { text, format, formatHeight, spokenHeight, formatTime, tickLabel } = $derived(messages[locale])
  let width = $state(300)
  let height = $state(160)
  const left = 62
  const top = 19
  const right = $derived(width - 26)
  const bottom = $derived(height - 54)
  const value = (s: Sample) => quantity === 'height' ? s.height_m : Math.abs(s.velocity_m_s)
  const x = (t: number) => left + (t / duration) * (right - left)
  const y = (v: number) => bottom - (v / maximum) * (bottom - top)
  const vertical = $derived(ticks(maximum, bottom - top < 100 ? 2 : 4))
  const horizontal = $derived(ticks(duration, right - left < 190 ? 2 : 4))
  const curve = $derived(samples.map(s => x(s.time_s) + ',' + y(value(s))).join(' '))
  const cursor = $derived(x(sample.time_s))
  const current = $derived(value(sample))
  const reading = $derived(quantity === 'height' ? formatHeight(current) : format(current))
  const spoken = $derived(quantity === 'height' ? spokenHeight(current) : reading + ' ' + unit)
</script>

<div class="plot {quantity}">
  <div class="caption">
    <h3>{text[quantity]}</h3>
    <strong aria-hidden={quantity === 'height'}>{reading} <small>{unit}</small></strong>
  </div>
  <svg bind:clientWidth={width} bind:clientHeight={height}
    role="img" aria-label={text[quantity] + ' ' + spoken + ', ' + formatTime(sample.time_s) + ' s'}>
    <defs>
      <clipPath id="{quantity}-past"><rect width={cursor} height={height} /></clipPath>
      <clipPath id="{quantity}-future"><rect x={cursor} width={width} height={height} /></clipPath>
    </defs>
    {#each vertical as tick}
      <line class="grid" x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
      <text x={left - 8} y={y(tick) + 4} text-anchor="end">
        {tickLabel(tick)}
      </text>
    {/each}
    {#each horizontal as t}
      <line class="grid" x1={x(t)} x2={x(t)} y1={top} y2={bottom} />
      <text x={x(t)} y={bottom + 22}>{tickLabel(t)}</text>
    {/each}
    <text x={(left + right) / 2} y={height - 7}>{text.time} (s)</text>
    <path d="M {left} {top} V {bottom} H {right}" stroke="var(--of-secondary)" opacity="0.65" fill="none" />
    <g stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round">
      <polyline points={curve} clip-path="url(#{quantity}-future)" stroke-dasharray="6 4" />
      <polyline points={curve} clip-path="url(#{quantity}-past)" />
    </g>
    <line class="cursor" x1={cursor} x2={cursor} y1={top} y2={bottom} stroke="currentColor" stroke-width="1.5" />
    <circle cx={cursor} cy={y(current)} r="5.5" fill="currentColor" stroke="var(--of-panel)" stroke-width="2" />
  </svg>
</div>

<style>
  .plot {
    display: flex;
    flex-direction: column;
    padding-top: 12px;
    border-top: 1px solid var(--of-divider);
    flex: 1 0 auto;
    gap: 6px;
  }
  .caption {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px;
    flex-wrap: wrap;
  }
  h3 { font-weight: 650; font-size: 1em; margin: 0; }
  svg { display: block; width: 100%; flex: 1 0 145px; min-height: 145px; }
  .grid { stroke: var(--of-divider); }
  text { font-size: min(0.78em, 16px); fill: var(--of-secondary); }
  text:not([text-anchor]) { text-anchor: middle; }
</style>
