<script lang="ts">
  import { onMount } from 'svelte'
  import { Atom, Check, Languages, X } from '@lucide/svelte'
  import { locales, names, type Locale } from './locale'
  import { messages } from './text'

  let { locale, prompt, choose }: {
    locale: Locale
    prompt: boolean
    choose: (locale: Locale) => void
  } = $props()
  const text = $derived(messages[locale].text)
  const label = $derived(text.changeLanguage + ' · ' + names[locale])
  let trigger: HTMLButtonElement
  let dialog: HTMLDialogElement

  function open() {
    dialog.showModal()
    dialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
  }

  function containTab(event: KeyboardEvent) {
    if (event.key !== 'Tab') return
    const buttons = dialog.querySelectorAll('button')
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const next = event.shiftKey ? last : first
      next.focus()
    }
  }

  onMount(() => { if (prompt) open() })
</script>

<button class="language" bind:this={trigger} onclick={open} aria-haspopup="dialog"
  aria-label={label} title={label}>
  <Languages /><span>{locale.toUpperCase()}</span>
</button>

<dialog bind:this={dialog} aria-labelledby="language-heading" onkeydown={containTab}
  onclose={() => trigger.focus({ preventScroll: true })}>
  <div class="top">
    <div class="brand"><span class="logo"><Atom size={25} /></span>OpenFizika</div>
    <button class="icon" aria-label={text.close} title={text.close} onclick={() => dialog.close()}><X /></button>
  </div>
  <h2 id="language-heading">{text.chooseLanguage}</h2>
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
  @media (max-width: 720px) {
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
