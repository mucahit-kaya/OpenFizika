<script lang="ts">
  import type { Sample } from './playback'
  import type { Locale } from './locale'
  import { messages } from './text'
  import ScientificPlot from './ScientificPlot.svelte'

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
  const isHeight = $derived(quantity === 'height')
  const point = (s: Sample) => ({
    time_s: s.time_s,
    value: isHeight ? s.height_m : Math.abs(s.velocity_m_s),
  })
  const series = $derived(samples.map(point))
  const timeDomain = $derived([0, duration] as const)
  const valueDomain = $derived([0, maximum] as const)
</script>

<ScientificPlot {series} current={point(sample)} {timeDomain} {valueDomain}
  label={text[quantity]} timeLabel={text.time} {unit} tone={quantity}
  formatValue={isHeight ? formatHeight : format} spokenValue={isHeight ? spokenHeight : undefined}
  {formatTime} {tickLabel} />
