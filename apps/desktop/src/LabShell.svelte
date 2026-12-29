<script module lang="ts">
  import type { Component, Snippet } from 'svelte'
  import type { Locale } from './locale'

  type Preview = { label: string; description: string }
  export type ViewProps = {
    locale: Locale
    suspended?: boolean
    layout: Snippet<[content: Snippet, preview?: Preview, tools?: Snippet]>
  }
</script>

<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { invoke, isTauri } from '@tauri-apps/api/core'
  import { ArrowLeft, Atom, Moon, Presentation, Sun, Settings, FlaskConical, GraduationCap, Maximize, Minimize, X } from '@lucide/svelte'
  import GraphicsPrompt, { type GraphicsChoice } from './GraphicsPrompt.svelte'
  import Academy from './academy/Academy.svelte'
  import Preferences from './academy/Settings.svelte'
  import { readAppearance, persist } from './academy/preferences'
  import { ui } from './academy/copy'
  import { initialLanguage } from './locale'
  import { homeText, readMode, type EntryId, type HomeMode } from './home'
  import Home from './Home.svelte'
  import LanguagePicker from './LanguagePicker.svelte'
  import { messages } from './text'
  import { Study } from './academy/study.svelte'
  import { command, keys } from './shortcuts'
  import ShortcutList from './ShortcutList.svelte'
  import { fullscreenWindow } from './fullscreen.svelte'
  import { containTab } from './dialog'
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
  const appearance = readAppearance(browser)
  let rows = $state(appearance.rows)
  let dark = $state(appearance.dark)
  let board = $state(appearance.board)
  let remember = $state(appearance.remember)
  let storageError = $state(false)
  let academy = $state(false)
  const study = new Study()
  const screen = fullscreenWindow()
  const shortcuts = $derived(keys[locale])
  const fullLabel = $derived(screen.active ? shortcuts.exit : shortcuts.enter)
  let help: HTMLDialogElement
  let helpOpen = $state(false)
  let settings = $state(false)
  let trigger = $state<HTMLButtonElement>()
  const t = $derived(ui[locale])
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

  function keydown(event: KeyboardEvent) {
    const action = command(event)
    if (action === 'help') {
      event.preventDefault()
      if (event.repeat) return
      helpOpen = true
      help.showModal()
    } else if (screen.available && (action === 'fullscreen' || (action === 'exit' && screen.active))) {
      event.preventDefault()
      if (!event.repeat) void screen.toggle(action === 'exit')
    }
  }

  function takePrompt() {
    const pending = promptPending
    promptPending = false
    return pending
  }

  function save() {
    if (remember) storageError = !persist(window, { locale, mode, rows, board, dark })
  }

  function toggle(key: 'dark' | 'board' | 'remember') {
    if (key === 'board') board = !board
    if (key === 'dark') dark = !dark
    if (key === 'remember') {
      remember = !remember
      if (!remember) storageError = !persist(window, null)
    }
    save()
  }

  let lessonScroll = 0
  async function switchPage(next: boolean) {
    if (next === academy) return
    firstHome = false
    if (academy) lessonScroll = window.scrollY
    academy = next
    await tick()
    if (academy !== next || View) return
    window.scrollTo(0, next ? lessonScroll : 0)
  }

  function chooseLanguage(choice: Locale) {
    locale = choice
    save()
  }

  function change(choice: HomeMode) {
    mode = choice
    save()
  }

  $effect.pre(() => { document.documentElement.lang = locale })
  $effect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.board = String(board)
  })
</script>

<svelte:window onkeydown={keydown} />

<svelte:head><title>{title?.(locale) ?? (academy ? t.academy : labels.title)} · OpenFizika</title></svelte:head>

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
      {#if !View}
        <nav class="of-sections">
          <button aria-pressed={!academy} onclick={() => switchPage(false)}><FlaskConical />{labels.title}</button>
          <button aria-pressed={academy} onclick={() => switchPage(true)}><GraduationCap />{t.academy}</button>
        </nav>
      {/if}
      <div class="of-preferences">
        <button class="of-board" aria-label={text.board} aria-pressed={board}
          title={text.board} onclick={() => toggle('board')}>
          <Presentation /><span>{text.board}</span>
        </button>
        {#if screen.available}
          <button class="icon of-fullscreen" aria-label={fullLabel} aria-keyshortcuts="F11"
            title={fullLabel + ' (F11)'} onclick={() => screen.toggle()}>
            {#if screen.active}<Minimize />{:else}<Maximize />{/if}
          </button>
        {/if}
        <LanguagePicker {locale} {remember} rememberLabel={t.remember} toggleRemember={() => toggle('remember')} prompt={takePrompt} choose={chooseLanguage}
          visibility={open => choosingLanguage = open} />
        <button class="icon of-theme" aria-label={dark ? text.light : text.dark}
          title={dark ? text.light : text.dark} onclick={() => toggle('dark')}>
          {#if dark}<Sun />{:else}<Moon />{/if}
        </button>
        {#if !View}
          <button class="icon" bind:this={trigger} title={t.settings} aria-label={t.settings} aria-haspopup="dialog"
            onclick={() => settings = true}><Settings /></button>
        {/if}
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
  <View {locale} {layout} suspended={choosingLanguage || helpOpen} />
{:else if navigate}
  <div class="of-start">
    {@render header()}
    {#if academy}
      <Academy {locale} {rows} {study} changeLayout={value => { rows = value; save() }} suspended={settings || choosingLanguage || helpOpen} />
    {:else}
      <Home {locale} {mode} {change} open={id => {
        firstHome = false
        navigate?.(id)
      }} />
    {/if}
    {#if settings}
      <Preferences {locale} choose={chooseLanguage} {board} {dark} {remember} {toggle} error={storageError}
        close={() => { settings = false; trigger?.focus({ preventScroll: true }) }} />
    {/if}
    {#if graphics && !choosingLanguage && !settings && !helpOpen}
      <GraphicsPrompt {locale} choice={graphics} done={() => graphics = null} />
    {/if}
  </div>
{/if}

<dialog class="shortcuts" bind:this={help} aria-labelledby="shortcuts-title" onkeydown={containTab}
  onclose={() => helpOpen = false}>
  <div class="top">
    <h2 id="shortcuts-title">{shortcuts.title}</h2>
    <button class="icon" aria-label={text.close} onclick={() => help.close()}><X /></button>
  </div>
  <ShortcutList {locale} />
</dialog>
{#if screen.failed}<p role="alert" class="screen-error">{shortcuts.error}</p>{/if}

<style>
  .shortcuts, .screen-error {
    color: var(--of-text); background: var(--of-panel); border: 1px solid var(--of-divider);
    border-radius: var(--of-radius); padding: clamp(14px, 3vw, 24px);
    width: min(30em, 100% - 24px); max-width: none; overflow-wrap: anywhere;
  }
  .shortcuts { max-height: calc(100dvh - 24px); overscroll-behavior: contain; }
  .shortcuts::backdrop { background: #0a1d3670; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .screen-error { position: fixed; bottom: 12px; inset-inline: 0; margin: auto; z-index: 4; box-shadow: var(--of-shadow); }
</style>
