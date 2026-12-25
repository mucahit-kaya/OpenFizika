<script lang="ts">
  import { runnable } from './experiments'
  import FreeFall from './FreeFall.svelte'
  import LabShell from './LabShell.svelte'

  let { experimentId = 'free-fall' }: { experimentId?: string } = $props()
  const active = $derived(runnable(experimentId))
  const views = { 'free-fall': FreeFall }
</script>

{#if active}
  <LabShell title={active.title} View={views[active.id]} />
{/if}
