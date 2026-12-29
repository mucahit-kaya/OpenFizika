<script lang="ts">
  import { tick } from 'svelte'
  import { Atom, BookOpen, Check, CodeXml, Copy, Download, ExternalLink, MessageSquare } from '@lucide/svelte'
  import { version } from '../../package.json'
  import license from '../../../../LICENSE?raw'
  import IstanbulSignature from '../IstanbulSignature.svelte'
  import type { Locale } from '../locale'
  import { ui } from './copy'

  let { locale, native }: { locale: Locale; native: boolean } = $props()
  const t = $derived(ui[locale])
  const repo = 'https://github.com/mucahit-kaya/OpenFizika'
  const docs = 'https://mucahit-kaya.github.io/OpenFizika/'
  const links = $derived([
    { label: t.docs, href: docs + (locale === 'en' ? '' : locale + '/'), Icon: BookOpen },
    { label: t.downloads, href: repo + '/releases', Icon: Download },
    { label: t.source, href: repo, Icon: CodeXml },
    { label: t.propose, href: repo + '/issues/new', Icon: MessageSquare },
  ])

  let copied = $state('')
  let manual = $state('')
  let address = $state<HTMLInputElement>()
  let request = 0

  // Keep the native window offline. Schools may also restrict clipboard access.
  async function copy(href: string) {
    const id = ++request
    copied = manual = ''
    try {
      await navigator.clipboard.writeText(href)
      if (id === request) copied = href
    } catch {
      if (id !== request) return
      manual = href
      await tick()
      if (id === request && address?.isConnected) {
        address.focus()
        address.select()
      }
    }
  }
</script>

<div class="about">
  <div class="identity">
    <div class="brand"><div class="logo"><Atom aria-hidden="true" /></div>OpenFizika</div>
    <span>{t.version} <bdi>{version}</bdi></span>
  </div>
  <p>{t.aboutApp}</p>
  <p class="model">{native ? t.native : t.browser}</p>

  {#if native}<p class="hint" role="status">{copied ? t.copied : t.action}</p>{/if}
  {#each links as { label, href, Icon } (href)}
    {#snippet content()}
      <Icon aria-hidden="true" size={20} /><span>{label}</span>
    {/snippet}
    {#if native}
      <button onclick={() => copy(href)} aria-label={label + ' · ' + t.copy} title={href}>
        {@render content()}
        {#if copied === href}<Check aria-hidden="true" />{:else}<Copy aria-hidden="true" />{/if}
      </button>
      {#if manual === href}
        <label>{t.manual}
          <input bind:this={address} value={href} readonly onfocus={e => e.currentTarget.select()} />
        </label>
      {/if}
    {:else}
      <a {href} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">
        {@render content()}<ExternalLink aria-hidden="true" size={17} />
      </a>
    {/if}
  {/each}

  <details>
    <summary>{t.license} <span>© 2026 Mücahit Kaya</span></summary>
    <pre lang="en">{license}</pre>
  </details>
  <IstanbulSignature />
</div>

<style>
  .identity {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; padding-block: 14px 6px;
  }
  .identity span, summary span, .hint {
    font-size: .88em; font-weight: 500; color: var(--of-secondary);
  }
  bdi { user-select: all; }
  p { line-height: 1.48; margin-top: 8px; }
  .model { font-size: .92em; color: var(--of-secondary); margin-bottom: 14px; }
  .hint { margin-bottom: 8px; }
  a, button {
    display: flex; width: 100%; gap: 12px; align-items: center; text-align: start;
    min-height: var(--of-hit); padding: 8px 4px; background: transparent; color: var(--of-accent);
    border-radius: 0; border-top: 1px solid var(--of-divider);
    text-decoration: none; font-size: .94em; font-weight: 600; line-height: 1.3;
  }
  a span, button span { flex: 1; }
  .about :global(svg) { flex: none; }
  button :global(svg:last-child) { width: 1.1em; }
  a:focus-visible, summary:focus-visible { outline: 3px solid var(--of-focus); }
  @media (hover: hover) {
    a:hover, button:enabled:hover { background: var(--of-selected); box-shadow: none; }
  }
  label { display: block; padding-block: 6px 12px; font-size: .9em; }
  input {
    width: 100%; margin-top: 6px; cursor: text; color: var(--of-text); background: var(--of-control);
    border: 1px solid var(--of-divider); padding: 6px; border-radius: 6px;
  }
  summary {
    cursor: pointer; min-height: var(--of-hit); padding-block: 12px; font-weight: 600;
    line-height: 1.45; color: var(--of-accent); border-top: 1px solid var(--of-divider);
  }
  summary span { display: inline-block; margin-inline-start: .5em; }
  pre { font-size: .83em; white-space: pre-wrap; line-height: 1.48; }
  .about :global(.of-signature) { padding-block: 14px 0; }
  .about :global(.of-signature > svg) { width: min(230px, 100%); }
</style>
