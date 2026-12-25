<script lang="ts">
  import { runnable } from './experiments'
  import FreeFall from './FreeFall.svelte'
  import Pendulum from './Pendulum.svelte'
  import LabShell from './LabShell.svelte'

  let { experimentId = 'free-fall' }: { experimentId?: string } = $props()
  let selected = $state<string>()
  const active = $derived(runnable(selected ?? experimentId))
  const views = { 'free-fall': FreeFall, 'simple-pendulum': Pendulum }
</script>

{#if active}
  <LabShell experiment={active.id} choose={id => selected = id} title={active.title} View={views[active.id]} />
{/if}
