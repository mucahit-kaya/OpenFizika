<script lang="ts">
  import { onMount } from 'svelte'
  import { isTauri } from '@tauri-apps/api/core'
  import { Info, Languages, Monitor, Moon, Presentation, X } from '@lucide/svelte'
  import { names, locales, type Locale } from '../locale'
  import { messages } from '../text'
  import ShortcutList from '../ShortcutList.svelte'
  import { keys } from '../shortcuts'
  import { containTab } from '../dialog'
  import { ui } from './copy'
  import About from './About.svelte'

  let { locale, choose, board, dark, remember, toggle, error, close }: {
    locale: Locale
    choose: (value: Locale) => void
    board: boolean
    dark: boolean
    remember: boolean
    toggle: (key: 'dark' | 'board' | 'remember') => void
    error: boolean
    close: () => void
  } = $props()
  const t = $derived(ui[locale])
  const text = $derived(messages[locale].text)
  const tabs = ['settings', 'privacy', 'about'] as const
  let tab = $state<typeof tabs[number]>('settings')
  const native = typeof window !== 'undefined' && isTauri()
  let dialog: HTMLDialogElement
  onMount(() => {
    dialog.showModal()
    dialog.querySelector('button')?.focus()
  })
</script>

<dialog bind:this={dialog} aria-labelledby="prefs-title" onkeydown={containTab} onclose={close}>
  <div class="top">
    <h2 id="prefs-title">{t[tab]}</h2>
    <button class="icon" aria-label={text.close} onclick={() => dialog.close()}><X /></button>
  </div>
  <div class="tabs">
    {#each tabs as key}
      <button aria-pressed={tab === key} onclick={() => { tab = key; dialog.scrollTop = 0 }}>{t[key]}</button>
    {/each}
  </div>
  {#if tab === 'settings'}
    <label class="row"><Languages /> {t.language}
      <select value={locale} onchange={event => choose(event.currentTarget.value as Locale)}>
        {#each locales as code}<option lang={code} value={code}>{names[code]}</option>{/each}
      </select>
    </label>
    {#each [
      { key: 'dark', title: t.dark, icon: Moon, active: dark, help: '' },
      { key: 'board', title: text.board, icon: Presentation, active: board, help: t.boardInfo },
      { key: 'remember', title: t.remember, icon: Monitor, active: remember, help: t.saved },
    ] as const as item}
      <button class="row option" role="switch" aria-checked={item.active} onclick={() => toggle(item.key)}>
        <item.icon /><b>{item.title}{#if item.help}<small>{item.help}</small>{/if}</b><span aria-hidden="true"></span>
      </button>
    {/each}
    <details><summary>{keys[locale].title} · F1</summary><ShortcutList {locale} /></details>
    <p class="note"><Info size={20} />{t.note}</p>
    {#if error}<p role="alert">{t.error}</p>{/if}
  {:else if tab === 'privacy'}
    <h3>{t.local}</h3>
    <p>{t.private}</p><p>{t.remember} · {t.saved}</p>
    {#if native && navigator.platform.startsWith('Linux')}<p>{t.graphics}</p>{/if}
    <h3>{t.network}</h3><p>{t.offline}</p>
    {#if !native}<p>{t.web}</p>{/if}
  {:else}
    <About {locale} {native} />
  {/if}
</dialog>

<style>
  dialog {
    color: var(--of-text); background: var(--of-panel); border: 1px solid var(--of-divider);
    border-radius: 22px; width: min(35em, 100% - 24px); max-width: none; max-height: 89dvh;
    padding: clamp(14px, 3vw, 26px); overscroll-behavior: contain; overflow-wrap: anywhere;
  }
  dialog::backdrop { background: #0a1d3670; backdrop-filter: blur(3px); }
  .top, .row, .tabs, .note { display: flex; align-items: center; gap: 12px; }
  .top { justify-content: space-between; }
  h2 { font-size: 1.48em; }
  .tabs { background: var(--of-control); border-radius: 13px; padding: 4px; gap: 3px; margin: 15px 0 6px; flex-wrap: wrap; }
  .tabs button { flex: 1 1 auto; padding-inline: 5px; font-size: .88em; overflow-wrap: anywhere; }
  .tabs [aria-pressed=true] { background: var(--of-panel); box-shadow: var(--of-shadow); text-decoration: underline; text-underline-offset: .26em; }
  .row { padding: 14px 0; min-height: calc(var(--of-hit) + 10px); border-bottom: 1px solid var(--of-divider); font-weight: 650; line-height: 1.36; }
  b { flex: 1; }
  .row :global(svg), .note :global(svg) { color: var(--of-accent); flex: none; width: 22px; }
  small { display: block; font-size: .89em; color: var(--of-secondary); font-weight: 400; margin-top: 5px; }
  select { font: inherit; margin-left: auto; min-height: var(--of-hit); padding-inline: 12px; border-radius: 10px; background: var(--of-panel); color: inherit; border: 1px solid var(--of-divider); }
  p { margin-top: .85em; line-height: 1.52; color: var(--of-secondary); }
  .note { border-radius: 12px; padding: 14px; color: var(--of-accent); background: var(--of-selected); font-size: .91em; }
  h3 { margin: 1.2em 0 0; }
  summary { display: list-item; min-height: var(--of-hit); padding-block: 12px; color: var(--of-accent); font-weight: 650; margin-top: 10px; cursor: pointer; }
  @media(max-width: 425px) {
    .row { gap: 7px; }
    .row :global(svg) { display: none; }
    .tabs button { font-size: .81em; }
    select { padding-inline: 6px; }
  }
</style>
