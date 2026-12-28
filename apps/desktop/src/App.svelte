<script lang="ts">
  import { tick } from 'svelte'
  import { runnable } from './experiments'
  import type { EntryId } from './home'
  import Projectile from './motion/Projectile.svelte'
  import Ramp from './motion/Ramp.svelte'
  import Circle from './motion/Circle.svelte'
  import Spring from './motion/Spring.svelte'
  import FreeFall from './FreeFall.svelte'
  import Pendulum from './Pendulum.svelte'
  import LabShell from './LabShell.svelte'

  let { experimentId }: { experimentId?: string } = $props()
  // Undefined uses the optional initial view. Null is an explicit return home.
  let selection = $state<EntryId | null>()
  const id = $derived(selection === undefined ? experimentId : selection)
  const active = $derived(id == null ? undefined : runnable(id))
  const views = {
    'free-fall': FreeFall, 'simple-pendulum': Pendulum, projectile: Projectile,
    spring: Spring, ramp: Ramp, circle: Circle,
  }
  let homeY = 0

  async function navigate(next: EntryId | null) {
    const origin = active?.id
    if (next !== null) homeY = window.scrollY
    selection = next
    await tick()
    if (selection !== next) return
    window.scrollTo(0, next === null ? homeY : 0)
    const target = next === null
      ? document.querySelector<HTMLElement>('[data-open="' + origin + '"]')
      : document.querySelector<HTMLElement>('#experiment-heading')
    target?.focus({ preventScroll: true })
    if (target && next === null) {
      const bounds = target.getBoundingClientRect()
      if (bounds.top < 0 || bounds.bottom > window.innerHeight) target.scrollIntoView({ block: 'nearest' })
    }
  }
</script>

{#if id == null || active}
  <LabShell View={active && views[active.id]} title={active?.title} {navigate} />
{/if}
