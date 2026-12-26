<script lang="ts">
  import Guide from './Guide.svelte'
  import { activities, explanation, guide, type Activity } from './guide'
  import type { Locale } from './locale'
  import { messages } from './text'

  let { locale, activity = $bindable(), preview, paused, close }: {
    locale: Locale
    activity: Activity
    preview: boolean
    paused: boolean
    close: () => void
  } = $props()

  const text = $derived(guide[locale])
  const exercise = $derived(text[activity])
  const shared = $derived(messages[locale].text)
</script>

<Guide labels={{ ...text, close: shared.close }} items={activities} bind:activity
  itemTitle={id => text[id].title} {close}>
  {#snippet introduction()}
    {#if paused}<p class="pause-note">{text.paused}</p>{/if}
    <p>{text.intro}</p>
    {#if preview}<p class="note">{shared.previewDescription}</p>{/if}
  {/snippet}

  {#snippet task()}
    <h3>{text.predict}</h3>
    <p>{exercise.predict}</p>
    <h3>{text.try}</h3>
    <p>{exercise.try}</p>
    {#if activity === 'where'}<p class="note">{text.clockTip}</p>{/if}
    <h3>{text.observe}</h3>
    <p>{exercise.observe}</p>
  {/snippet}

  {#snippet answer()}
    <p>{explanation(locale, activity)}</p>
    {#if activity === 'scale'}
      <p>{text.direction}</p>
      <div class="formulas" role="math" aria-label={text.formulas}>
        <span>T = √(2H/g)</span>
        <span>|vᵧ(T)| = √(2gH)</span>
      </div>
      <p>{text.symbols}</p>
      <p>{text.scaling}</p>
    {/if}
    <h3>{text.next}</h3>
    <p>{exercise.transfer}</p>
  {/snippet}
</Guide>

<style>
  h3 { font-size: 1em; margin: var(--of-gap) 0 3px; color: var(--of-accent); }
  .note { font-size: .92em; color: var(--of-secondary); }
  .pause-note { font-weight: 600; }
  p + p { margin-top: 6px; }
  .formulas {
    display: flex;
    flex-wrap: wrap;
    column-gap: 1.5em;
    font-weight: 600;
    margin-block: var(--of-stack);
  }
</style>
