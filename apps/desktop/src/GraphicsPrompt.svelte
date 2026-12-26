<script module lang="ts">
  import type { Locale } from './locale'

  export type GraphicsChoice = 'remember' | 'restore'
  type Copy = { title: string; detail: string; confirm: string; cancel: string }
  const copy = {
    tr: {
      remember: {
        title: 'OpenFizika her açılışta uyumluluk modunu kullansın mı?',
        detail: 'Bu mod boş pencere sorununu giderebilir, ancak görüntü performansını düşürebilir.',
        confirm: 'Her zaman kullan', cancel: 'Yalnız bu kez',
      },
      restore: {
        title: 'Bir sonraki açılışta sistem ayarlarına dönülsün mü?',
        detail: 'OpenFizika bu oturumda uyumluluk modunda çalışmaya devam edecek.',
        confirm: 'Sistem ayarlarına dön', cancel: 'Uyumluluk modunu koru',
      },
      error: 'Tercih kaydedilemedi. Bu oturuma devam edebilirsiniz.',
    },
    en: {
      remember: {
        title: 'Should OpenFizika use compatibility mode every time it starts?',
        detail: 'This can help with a blank window, but may reduce graphics performance.',
        confirm: 'Always use it', cancel: 'Just this once',
      },
      restore: {
        title: 'Return to system defaults on the next launch?',
        detail: 'OpenFizika will keep using compatibility mode for this session.',
        confirm: 'Restore system defaults', cancel: 'Keep compatibility mode',
      },
      error: 'Could not save your choice. You can continue this session.',
    },
    de: {
      remember: {
        title: 'Soll OpenFizika immer im Kompatibilitätsmodus starten?',
        detail: 'Dieser Modus kann bei einem leeren Fenster helfen, aber die Grafikleistung verringern.',
        confirm: 'Immer verwenden', cancel: 'Nur dieses Mal',
      },
      restore: {
        title: 'Beim nächsten Start zu den Systemeinstellungen zurückkehren?',
        detail: 'In dieser Sitzung läuft OpenFizika weiterhin im Kompatibilitätsmodus.',
        confirm: 'Systemeinstellungen wiederherstellen', cancel: 'Kompatibilitätsmodus beibehalten',
      },
      error: 'Die Auswahl konnte nicht gespeichert werden. Sie können diese Sitzung fortsetzen.',
    },
  } satisfies Record<Locale, Record<GraphicsChoice, Copy> & { error: string }>
</script>

<script lang="ts">
  import { onMount } from 'svelte'
  import { invoke } from '@tauri-apps/api/core'
  import { X } from '@lucide/svelte'
  import { containTab } from './dialog'
  import { messages } from './text'

  let { locale, choice, done }: {
    locale: Locale
    choice: GraphicsChoice
    done: () => void
  } = $props()
  const text = $derived(copy[locale][choice])
  let dialog: HTMLDialogElement
  let cancel: HTMLButtonElement
  let busy = $state(false)
  let failed = $state(false)
  let changed = false
  let previous: HTMLElement | null

  onMount(() => {
    previous = document.activeElement instanceof HTMLButtonElement
      ? document.activeElement
      : document.querySelector('.of-variant[aria-pressed=true]')
    dialog.showModal()
    cancel.focus()
  })

  async function confirm() {
    if (busy) return
    busy = true
    failed = false
    try {
      await invoke<void>('answer_graphics', { choice })
      changed = true
      dialog.close()
    } catch {
      failed = true
      busy = false
    }
  }

  function close() {
    if (!changed) void invoke('answer_graphics', { choice: null }).catch(() => {})
    if (previous?.isConnected) previous.focus({ preventScroll: true })
    done()
  }
</script>

<dialog bind:this={dialog} aria-labelledby="graphics-title" aria-describedby="graphics-detail"
  onkeydown={containTab} oncancel={e => { if (busy) e.preventDefault() }} onclose={close}>
  <div class="top">
    <h2 id="graphics-title">{text.title}</h2>
    <button class="icon" aria-label={messages[locale].text.close} aria-disabled={busy}
      onclick={() => { if (!busy) dialog.close() }}><X /></button>
  </div>
  <p id="graphics-detail">{text.detail}</p>
  {#if failed}<p role="alert">{copy[locale].error}</p>{/if}
  <div class="choices" aria-busy={busy}>
    <button aria-disabled={busy} onclick={confirm}>{text.confirm}</button>
    <button bind:this={cancel} aria-disabled={busy} onclick={() => { if (!busy) dialog.close() }}>
      {text.cancel}
    </button>
  </div>
</dialog>

<style>
  dialog {
    color: var(--of-text);
    background: var(--of-panel);
    border: 1px solid var(--of-divider);
    border-radius: var(--of-radius);
    width: min(26em, 100% - 24px);
    max-width: none;
    max-height: calc(100dvh - 24px);
    overflow: auto;
    overflow-wrap: anywhere;
    padding: var(--of-gap);
  }
  dialog::backdrop { background: color-mix(in srgb, var(--of-window) 44%, #07142d 56%); opacity: .56; }
  .top { display: flex; align-items: flex-start; gap: var(--of-stack); }
  .icon { flex: none; }
  p { margin-block: var(--of-gap); line-height: 1.4; }
  .choices { display: grid; gap: var(--of-stack); }
  .choices button { width: 100%; }
</style>
