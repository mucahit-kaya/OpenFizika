<script lang="ts">
  import { onMount } from 'svelte'
  import { Atom, Check, Languages, X } from '@lucide/svelte'
  import { containTab } from './dialog'
  import { locales, names, type Locale } from './locale'
  import { messages } from './text'

  let { locale, prompt, choose, visibility, remember, rememberLabel, toggleRemember }: {
    locale: Locale
    prompt: () => boolean
    choose: (locale: Locale) => void
    visibility?: (open: boolean) => void
    remember?: boolean
    rememberLabel?: string
    toggleRemember?: () => void
  } = $props()
  const text = $derived(messages[locale].text)
  const label = $derived(text.changeLanguage + ' · ' + names[locale])
  let first = $state(false)
  let trigger: HTMLButtonElement
  let dialog: HTMLDialogElement

  function open() {
    if (document.querySelector('dialog[open]')) return
    dialog.showModal()
    visibility?.(true)
    dialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
  }

  onMount(() => {
    const element = dialog
    first = prompt()
    if (first) open()
    return () => {
      if (element.open) element.close()
    }
  })
</script>

<button class="language" bind:this={trigger} onclick={open} aria-haspopup="dialog"
  aria-label={label} title={label}>
  <Languages /><span>{locale.toUpperCase()}</span>
</button>

<dialog bind:this={dialog} aria-labelledby="language-heading" onkeydown={containTab}
  onclose={() => {
    first = false
    if (trigger?.isConnected && document.activeElement !== trigger) trigger.focus({ preventScroll: true })
    visibility?.(false)
  }}>
  <div class="top">
    <div class="brand"><span class="logo"><Atom size={25} /></span>OpenFizika</div>
    <button class="icon" aria-label={text.close} title={text.close} onclick={() => dialog.close()}><X /></button>
  </div>
  <h2 id="language-heading">{text.chooseLanguage}</h2>
  {#if first && toggleRemember}
    <button class="option" role="switch" aria-checked={remember} onclick={toggleRemember}>
      {rememberLabel}<span aria-hidden="true"></span>
    </button>
  {/if}
  <div class="choices">
    {#each locales as code}
      <button lang={code} aria-pressed={code === locale} onclick={() => {
        choose(code)
        dialog.close()
      }}>
        {names[code]}
        {#if code === locale}<Check aria-hidden="true" />{/if}
      </button>
    {/each}
  </div>
  <footer lang="en">Made in Istanbul with <span aria-hidden="true">❤️</span><span class="spoken">love</span></footer>
</dialog>

<style>
  .language { font-variant-numeric: tabular-nums; }
  @container toolbar (max-width: 46em) {
    .language { width: var(--of-hit); padding-inline: 0; }
    .language span { display: none; }
  }
  dialog {
    color: var(--of-text);
    background: var(--of-panel);
    border: 1px solid var(--of-divider);
    border-radius: var(--of-radius);
    padding: 14px 20px 18px;
    width: min(23em, 100% - 24px);
    max-width: none;
    max-height: calc(100dvh - 24px);
    overflow: auto;
  }
  dialog::backdrop { background: color-mix(in srgb, var(--of-window) 44%, #07142d 56%); opacity: .56; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  h2 { margin: 16px 0 12px; }
  .option { width: 100%; margin-bottom: 12px; text-align: start; }
  .choices { display: grid; gap: 10px; }
  .choices button { justify-content: space-between; padding-inline: 16px; }
  footer {
    margin-top: 20px;
    color: var(--of-secondary);
    font-size: var(--of-label);
    text-align: center;
  }
  .spoken { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
</style>
