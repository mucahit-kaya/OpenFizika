<script lang="ts">
  import { scale, type Domain, type Point } from './plot'

  let { series, current, peer, timeDomain, valueDomain, label, timeLabel, unit, tone = '',
    formatValue, spokenValue, formatTime, tickLabel }: {
    series: readonly Point[]
    current: Point
    peer?: {
      series: readonly Point[]
      current: Point
      description: string
    }
    timeDomain: Domain
    valueDomain: Domain
    label: string
    timeLabel: string
    unit: string
    tone?: string
    formatValue: (value: number) => string
    spokenValue?: (value: number) => string
    formatTime: (time: number) => string
    tickLabel: (value: number) => string
  } = $props()

  const id = $props.id()
  let width = $state(300)
  let height = $state(160)
  const left = 62
  const top = 19
  const right = $derived(width - 26)
  const bottom = $derived(height - 54)
  const horizontalScale = $derived(scale(timeDomain, left, right))
  const verticalScale = $derived(scale(valueDomain, bottom, top))
  const x = $derived(horizontalScale.position)
  const y = $derived(verticalScale.position)
  const vertical = $derived(verticalScale.ticks(bottom - top < 100 ? 2 : 4))
  const longTimes = $derived(timeDomain[1] >= 1000)
  const horizontal = $derived(horizontalScale.ticks(longTimes ? 1 : right - left < 190 || timeDomain[1] >= 100 ? 2 : 4))
  // Geometry depends on the series, scales and viewport only.
  const points = (rows: readonly Point[]) => rows.map(s => x(s.time_s) + ',' + y(s.value)).join(' ')
  const curve = $derived(points(series))
  const other = $derived(peer?.series)
  const otherCurve = $derived(other && points(other))
  const cursor = $derived(x(current.time_s))
  const reading = $derived(formatValue(current.value))
  const spoken = $derived(spokenValue?.(current.value) ?? reading + ' ' + unit)
</script>

{#snippet line(path: string, color: string)}
  <g stroke={color} stroke-width="2.6" fill="none" stroke-linejoin="round">
    <polyline points={path} clip-path="url(#{id}-future)" stroke-dasharray="6 4" />
    <polyline points={path} clip-path="url(#{id}-past)" />
  </g>
{/snippet}

<div class="plot {tone}">
  <div class="caption">
    {#if peer}
      <h3>{label} ({unit})</h3>
    {:else}
      <h3>{label}</h3>
      <strong aria-hidden={!!spokenValue}>{reading} <small>{unit}</small></strong>
    {/if}
  </div>
  <svg bind:clientWidth={width} bind:clientHeight={height}
    role="img" aria-label={peer?.description ?? label + ' ' + spoken + ', ' + formatTime(current.time_s) + ' s'}>
    <defs>
      <clipPath id="{id}-past"><rect width={cursor} height={height} /></clipPath>
      <clipPath id="{id}-future"><rect x={cursor} width={width} height={height} /></clipPath>
    </defs>
    {#each vertical as tick}
      <line class={['grid', { zero: tick === 0 && valueDomain[0] < 0 }]} x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
      <text x={left - 8} y={y(tick) + 4} text-anchor="end">
        {tickLabel(tick)}
      </text>
    {/each}
    {#each horizontal as t}
      <line class="grid" x1={x(t)} x2={x(t)} y1={top} y2={bottom} />
      <text x={x(t)} y={bottom + 22} text-anchor={longTimes ? (t === timeDomain[0] ? 'start' : 'end') : undefined}>{tickLabel(t)}</text>
    {/each}
    <text x={(left + right) / 2} y={height - 7}>{timeLabel} (s)</text>
    <path d="M {left} {top} V {bottom} H {right}" stroke="var(--of-secondary)" opacity="0.65" fill="none" />
    {@render line(curve, peer ? 'var(--drop-right)' : 'currentColor')}
    {#if otherCurve}{@render line(otherCurve, 'var(--drop-left)')}{/if}
    <line class="cursor" x1={cursor} x2={cursor} y1={top} y2={bottom} stroke="currentColor" stroke-width="1.5" />
    {#if peer}
      <!-- Markers stay at contact, even as the shared clock advances. -->
      <path transform="translate({cursor} {y(current.value)})" d="M0 -7 7 0 0 7 -7 0Z"
        fill="var(--drop-right)" stroke="var(--of-panel)" stroke-width="1.5" />
      <circle cx={x(peer.current.time_s)} cy={y(peer.current.value)} r="5.5"
        fill="var(--drop-left)" stroke="var(--of-panel)" stroke-width="2" />
    {:else}
      <circle cx={cursor} cy={y(current.value)} r="5.5" fill="currentColor" stroke="var(--of-panel)" stroke-width="2" />
    {/if}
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
  .zero { stroke: var(--of-secondary); opacity: .65; }
  text { font-size: min(0.78em, 16px); fill: var(--of-secondary); }
  text:not([text-anchor]) { text-anchor: middle; }
</style>
