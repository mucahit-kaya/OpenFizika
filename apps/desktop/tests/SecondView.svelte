<script lang="ts">
  import type { ViewProps } from '../src/LabShell.svelte'
  import PlaybackBar from '../src/PlaybackBar.svelte'
  import ScientificPlot from '../src/ScientificPlot.svelte'
  import { messages } from '../src/text'

  let { locale, layout }: ViewProps = $props()
  const { text, format, formatTime, tickLabel } = $derived(messages[locale])
  const signed = [1, 0, -1, 0, 1].map((value, i) => ({ time_s: 10 + i, value }))
  const zero = signed.map(p => ({ ...p, value: 0 }))
  let playing = $state(false)
</script>

{@render layout(content)}
{#snippet content()}
  {#each [signed, zero] as series}
    <ScientificPlot {series} current={series[2]} timeDomain={[10, 14]}
      valueDomain={series === signed ? [-1, 1] : [0, 0]}
      label="Test angle" timeLabel={text.time} unit="rad" formatValue={format} {formatTime} {tickLabel} />
  {/each}
  <PlaybackBar {locale} mode={playing ? 'pause' : 'play'} toggle={() => playing = !playing} reset={() => playing = false} />
{/snippet}
