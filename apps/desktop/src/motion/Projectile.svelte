<script lang="ts">
  import Motion from './Motion.svelte'
  import type { ViewProps } from '../LabShell.svelte'
  let props: ViewProps = $props()
</script>

<Motion kind="projectile" {...props} />
