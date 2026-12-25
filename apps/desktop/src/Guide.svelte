<script lang="ts">
  import { BookOpen, ChevronDown, ChevronUp, X } from '@lucide/svelte'
  import { onMount, tick } from 'svelte'
  import { containTab } from './dialog'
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
  let expanded = $state(false)
  let dialog: HTMLDialogElement
  let disclosure: HTMLButtonElement

  onMount(() => {
    dialog.showModal()
    return () => dialog.close()
  })

  function select(id: Activity) {
    if (activity === id) return
    expanded = false
    activity = id
  }

  async function toggleAnswer() {
    expanded = !expanded
    await tick()
    if (expanded) disclosure.scrollIntoView({ block: 'start' })
  }
</script>

<dialog class="guide" bind:this={dialog} aria-labelledby="guide-title" onkeydown={containTab} onclose={close}>
  <div class="top">
    <h2 id="guide-title"><BookOpen />{text.title}</h2>
    <button class="icon" aria-label={shared.close} title={shared.close} onclick={() => dialog.close()}><X /></button>
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users can scroll the instructions before reaching the first activity.) -->
  <div class="body" role="region" aria-labelledby="guide-title" tabindex="0">
    {#if paused}<p class="pause-note">{text.paused}</p>{/if}
    <p>{text.intro}</p>
    {#if preview}<p class="note">{shared.previewDescription}</p>{/if}

    <div class="activities" role="group" aria-labelledby="guide-title">
      {#each activities as id}
        <button aria-pressed={id === activity} onclick={() => select(id)}>{text[id].title}</button>
      {/each}
    </div>

    <h3>{text.predict}</h3>
    <p>{exercise.predict}</p>
    <h3>{text.try}</h3>
    <p>{exercise.try}</p>
    {#if activity === 'where'}<p class="note">{text.clockTip}</p>{/if}
    <h3>{text.observe}</h3>
    <p>{exercise.observe}</p>

    <button class="disclosure" bind:this={disclosure} aria-controls="explanation"
      aria-expanded={expanded} onclick={toggleAnswer}>
      {#if expanded}<ChevronUp />{text.hide}{:else}<ChevronDown />{text.show}{/if}
    </button>
    <div id="explanation" hidden={!expanded}>
      {#if expanded}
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
      {/if}
    </div>
  </div>

  <div class="bottom">
    <button class="back" onclick={() => dialog.close()}>{text.back}</button>
  </div>
</dialog>

<style>
  .guide {
    --pad: clamp(14px, 3vw, 24px);
    width: min(44rem, 100% - 24px);
    max-width: none;
    max-height: calc(100dvh - 24px);
    padding: 0;
    border: 1px solid var(--of-divider);
    border-radius: var(--of-radius);
    background: var(--of-panel);
    color: var(--of-text);
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .guide[open] { display: flex; flex-direction: column; }
  .guide::backdrop { background: color-mix(in srgb, var(--of-window) 44%, #07142d 56%); opacity: .56; }
  .top, .bottom { display: flex; align-items: center; padding: 10px var(--pad); gap: var(--of-stack); }
  .top { justify-content: space-between; border-bottom: 1px solid var(--of-divider); }
  .top button { flex: none; }
  h2 { font-size: 1.18em; }
  h2 :global(svg) { color: var(--of-accent); }
  @media (max-width: 480px) {
    h2 :global(svg) { display: none; }
  }
  .body {
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px var(--pad);
    scroll-padding-block: 10px;
    line-height: 1.45;
    container-type: inline-size;
  }
  .body:focus-visible { outline: 3px solid var(--of-focus); outline-offset: -3px; }
  .activities { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-block: 16px; }
  @container (max-width: 27em) {
    .activities { grid-template-columns: 1fr; }
  }
  h3 { font-size: 1em; margin: var(--of-gap) 0 3px; color: var(--of-accent); }
  .note { font-size: .92em; color: var(--of-secondary); }
  .pause-note { font-weight: 600; }
  p + p { margin-top: 6px; }
  .disclosure { margin-top: var(--of-gap); }
  #explanation { margin-top: var(--of-stack); }
  .formulas {
    display: flex;
    flex-wrap: wrap;
    column-gap: 1.5em;
    font-weight: 600;
    margin-block: var(--of-stack);
  }
  .bottom { justify-content: end; border-top: 1px solid var(--of-divider); }
  .back { color: var(--of-on-action); background: var(--of-action); padding-inline: 20px; }
</style>
