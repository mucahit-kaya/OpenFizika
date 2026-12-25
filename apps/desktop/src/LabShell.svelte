<script module lang="ts">
  import type { Component, Snippet } from 'svelte'
  import type { Locale } from './locale'

  type Preview = { label: string; description: string }
  export type ViewProps = {
    locale: Locale
    layout: Snippet<[content: Snippet, preview?: Preview, tools?: Snippet]>
  }
</script>

<script lang="ts">
  import { Atom, Moon, Presentation, Sun } from '@lucide/svelte'
  import { initialLanguage, saveLanguage } from './locale'
  import LanguagePicker from './LanguagePicker.svelte'
  import { messages } from './text'

  let { View, title }: { View: Component<ViewProps>; title: (locale: Locale) => string } = $props()
  const initial = initialLanguage(typeof window === 'undefined' ? undefined : window)
  let locale = $state<Locale>(initial.locale)
  let dark = $state(false)
  let board = $state(false)
  const text = $derived(messages[locale].text)

  // A new view renders its own toolbar but the first-launch prompt belongs to the window.
  let promptPending = initial.prompt
  function takePrompt() {
    const pending = promptPending
    promptPending = false
    return pending
  }

  function chooseLanguage(choice: Locale) {
    locale = choice
    saveLanguage(window, choice)
  }

  $effect.pre(() => { document.documentElement.lang = locale })
  $effect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.board = String(board)
  })
</script>

<svelte:head><title>{title(locale)} · OpenFizika</title></svelte:head>

{#snippet layout(content: Snippet, preview?: Preview, tools?: Snippet)}
  <header>
    <div class="shell toolbar">
      <div class="brand"><span class="logo"><Atom size={25} /></span><span>OpenFizika</span></div>
      <div class="title">
        <h1>{title(locale)}</h1>
        {#if preview}
          <span class="preview" role="note" aria-describedby="preview-description">{preview.label}</span>
          <span id="preview-description" hidden>{preview.description}</span>
        {/if}
      </div>
      {@render tools?.()}
      <button class="board" aria-label={text.board} aria-pressed={board}
        title={text.board} onclick={() => board = !board}>
        <Presentation /><span>{text.board}</span>
      </button>
      <LanguagePicker {locale} prompt={takePrompt} choose={chooseLanguage} />
      <button class="icon" aria-label={dark ? text.light : text.dark}
        title={dark ? text.light : text.dark} onclick={() => dark = !dark}>
        {#if dark}<Sun />{:else}<Moon />{/if}
      </button>
    </div>
  </header>
  <main class="shell">
    {@render content()}
  </main>
{/snippet}

<View {locale} {layout} />
