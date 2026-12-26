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
  import { onMount } from 'svelte'
  import { invoke, isTauri } from '@tauri-apps/api/core'
  import { ArrowLeft, Atom, Moon, Presentation, Sun } from '@lucide/svelte'
  import GraphicsPrompt, { type GraphicsChoice } from './GraphicsPrompt.svelte'
  import { initialLanguage, saveLanguage } from './locale'
  import { homeText, readMode, saveMode, type EntryId, type HomeMode } from './home'
  import Home from './Home.svelte'
  import LanguagePicker from './LanguagePicker.svelte'
  import { messages } from './text'
  import './home.css'

  let { View, title, navigate }: {
    View?: Component<ViewProps>
    title?: (locale: Locale) => string
    navigate?: (id: EntryId | null) => void
  } = $props()
  const browser = typeof window === 'undefined' ? undefined : window
  const initial = initialLanguage(browser)
  let locale = $state<Locale>(initial.locale)
  let mode = $state<HomeMode>(readMode(browser))
  let dark = $state(false)
  let board = $state(false)
  const text = $derived(messages[locale].text)
  const labels = $derived(homeText[locale])

  // The first-launch prompt belongs to the window, across all views.
  let promptPending = initial.prompt
  let choosingLanguage = $state(initial.prompt)
  let graphics = $state<GraphicsChoice | null>(null)

  // Only the first Home can offer the startup choice, even if IPC is delayed.
  let firstHome = true
  onMount(() => {
    if (View || !isTauri() || !navigator.platform.startsWith('Linux')) return
    void invoke<GraphicsChoice | null>('graphics_prompt').then(choice => {
      if (firstHome && (choice === 'remember' || choice === 'restore')) graphics = choice
    }).catch(() => { /* An unavailable preference must not block Home. */ })
    return () => { firstHome = false }
  })

  function takePrompt() {
    const pending = promptPending
    promptPending = false
    return pending
  }

  function chooseLanguage(choice: Locale) {
    locale = choice
    saveLanguage(window, choice)
  }

  function change(choice: HomeMode) {
    mode = choice
    saveMode(window, choice)
  }

  $effect.pre(() => { document.documentElement.lang = locale })
  $effect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.board = String(board)
  })
</script>

<svelte:head><title>{title?.(locale) ?? labels.title} · OpenFizika</title></svelte:head>

{#snippet header(preview?: Preview, tools?: Snippet)}
  <header class={['of-bar', { inside: !!View }]}>
    <div class="of-nav">
      <div class="of-brand"><span class="logo"><Atom size={25} /></span><span>OpenFizika</span></div>
      {#if View && title}
        <div class="of-heading">
          <h1 id="experiment-heading" tabindex="-1">{title(locale)}</h1>
          {#if preview}
            <span class="of-note" role="note" aria-describedby="preview-description">{preview.label}</span>
            <span id="preview-description" hidden>{preview.description}</span>
          {/if}
        </div>
        {@render tools?.()}
      {/if}
      <div class="of-preferences">
        <button class="of-board" aria-label={text.board} aria-pressed={board}
          title={text.board} onclick={() => board = !board}>
          <Presentation /><span>{text.board}</span>
        </button>
        <LanguagePicker {locale} prompt={takePrompt} choose={chooseLanguage}
          visibility={open => choosingLanguage = open} />
        <button class="icon of-theme" aria-label={dark ? text.light : text.dark}
          title={dark ? text.light : text.dark} onclick={() => dark = !dark}>
          {#if dark}<Sun />{:else}<Moon />{/if}
        </button>
      </div>
      {#if View && navigate}
        <button class="of-back" aria-label={labels.menu} title={labels.menu} onclick={() => navigate?.(null)}>
          <ArrowLeft /><span class="full">{labels.menu}</span><span class="mini">{labels.shortMenu}</span>
        </button>
      {/if}
    </div>
  </header>
{/snippet}

{#snippet layout(content: Snippet, preview?: Preview, tools?: Snippet)}
  {@render header(preview, tools)}
  <main class="shell">
    {@render content()}
  </main>
{/snippet}

{#if View}
  <View {locale} {layout} />
{:else if navigate}
  <div class="of-start">
    {@render header()}
    <Home {locale} {mode} {change} open={id => {
      firstHome = false
      navigate?.(id)
    }} />
    {#if graphics && !choosingLanguage}
      <GraphicsPrompt {locale} choice={graphics} done={() => graphics = null} />
    {/if}
  </div>
{/if}
