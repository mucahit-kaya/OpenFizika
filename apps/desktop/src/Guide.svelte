<script lang="ts" generics="Id extends string">
  import { BookOpen, ChevronDown, ChevronUp, X } from '@lucide/svelte'
  import { onMount, tick, type Snippet } from 'svelte'
  import { containTab } from './dialog'

  let { labels, items, activity = $bindable(), itemTitle, introduction, task, answer, close }: {
    labels: { title: string; close: string; show: string; hide: string; back: string }
    items: readonly Id[]
    activity: Id
    itemTitle: (id: Id) => string
    introduction: Snippet
    task: Snippet
    answer: Snippet
    close: () => void
  } = $props()

  let expanded = $state(false)
  let dialog: HTMLDialogElement
  let disclosure: HTMLButtonElement

  onMount(() => {
    const element = dialog
    element.showModal()
    return () => {
      if (element.open) element.close()
    }
  })

  function select(id: Id) {
    if (activity === id) return
    expanded = false
    activity = id
  }

  async function toggleAnswer() {
    expanded = !expanded
    await tick()
    if (expanded && disclosure?.isConnected) disclosure.scrollIntoView({ block: 'start' })
  }
</script>

<dialog class="guide" bind:this={dialog} aria-labelledby="guide-title" onkeydown={containTab} onclose={close}>
  <div class="top">
    <h2 id="guide-title"><BookOpen />{labels.title}</h2>
    <button class="icon" aria-label={labels.close} title={labels.close} onclick={() => dialog.close()}><X /></button>
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users can scroll the instructions before reaching the first activity.) -->
  <div class="body" role="region" aria-labelledby="guide-title" tabindex="0">
    {@render introduction()}

    <div class="activities" role="group" aria-labelledby="guide-title">
      {#each items as id}
        <button aria-pressed={id === activity} onclick={() => select(id)}>{itemTitle(id)}</button>
      {/each}
    </div>

    {@render task()}

    <button class="disclosure" bind:this={disclosure} aria-controls="explanation"
      aria-expanded={expanded} onclick={toggleAnswer}>
      {#if expanded}<ChevronUp />{labels.hide}{:else}<ChevronDown />{labels.show}{/if}
    </button>
    <div id="explanation" hidden={!expanded}>
      {#if expanded}
        {@render answer()}
      {/if}
    </div>
  </div>

  <div class="bottom">
    <button class="back" onclick={() => dialog.close()}>{labels.back}</button>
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
  @media (max-width: 390px) {
    h2 { font-size: 1em; }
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
  .disclosure { margin-top: var(--of-gap); }
  #explanation { margin-top: var(--of-stack); }
  .bottom { justify-content: end; border-top: 1px solid var(--of-divider); }
  .back { color: var(--of-on-action); background: var(--of-action); padding-inline: 20px; }
</style>
