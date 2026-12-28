<script lang="ts">
  import { locations, type LocationId } from '../locations'
  import type { Locale } from '../locale'
  import { messages } from '../text'
  let { locale, location, gravity, select }: {
    locale: Locale
    location: LocationId
    gravity: number
    select: (location: LocationId) => void
  } = $props()
  const { text, format } = $derived(messages[locale])
</script>

<div class="ac-places" role="group" aria-label={text.location}>
  {#each locations as id}
    <button aria-pressed={id === location} onclick={() => select(id)}>{text[id]}</button>
  {/each}
  <span>g = {format(gravity)} m/s²</span>
</div>
