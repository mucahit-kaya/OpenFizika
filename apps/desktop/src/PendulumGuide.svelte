<script lang="ts">
  import Guide from './Guide.svelte'
  import { guide } from './guide'
  import type { Locale } from './locale'
  import { activities, exerciseFor, lessons, type PendulumActivity } from './pendulumGuide'
  import { pendulumText } from './pendulumText'
  import { messages } from './text'

  let { locale, activity = $bindable(), preview, paused, close }: {
    locale: Locale
    activity: PendulumActivity
    preview: boolean
    paused: boolean
    close: () => void
  } = $props()

  const labels = $derived(guide[locale])
  const lesson = $derived(lessons[locale])
  const exercise = $derived(exerciseFor(locale, activity))
</script>

<Guide labels={{ ...labels, close: messages[locale].text.close }} items={activities}
  bind:activity itemTitle={id => lesson[id].title} {close}>
  {#snippet introduction()}
    {#if paused}<p class="pause-note">{labels.paused}</p>{/if}
    <p>{lesson.intro} {lesson.clock}</p>
    {#if preview}<p class="note">{pendulumText[locale].preview}</p>{/if}
  {/snippet}

  {#snippet task()}
    <h3>{labels.predict}</h3>
    <p>{exercise.predict}</p>
    <h3>{labels.try}</h3>
    <ol>
      {#each exercise.steps as step}
        <li>{step}</li>
      {/each}
    </ol>
    <h3>{labels.observe}</h3>
    <p>{exercise.observe}</p>
  {/snippet}

  {#snippet answer()}
    <p>{exercise.answer}</p>
    <p>{exercise.reason}</p>
    {#if activity === 'angle'}
      <p class="formula" role="math" aria-label={lesson.formula}>T ≈ 2π√(L/g)</p>
      <p>{lesson.symbols}</p>
    {/if}
    <h3>{labels.next}</h3>
    <p>{exercise.transfer}</p>
    {#if activity === 'angle'}<p>{lesson.equilibrium}</p>{/if}
  {/snippet}
</Guide>

<style>
  h3 { font-size: 1em; margin: var(--of-gap) 0 3px; color: var(--of-accent); }
  .note { font-size: .92em; color: var(--of-secondary); }
  .pause-note, .formula { font-weight: 600; }
  p + p, li + li { margin-top: 6px; }
  ol { margin: 0; padding-inline-start: 1.5em; }
</style>
