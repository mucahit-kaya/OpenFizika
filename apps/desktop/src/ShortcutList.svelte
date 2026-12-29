<script lang="ts">
  import type { Locale } from './locale'
  import { keys } from './shortcuts'
  import { messages } from './text'

  let { locale }: { locale: Locale } = $props()
  const t = $derived(keys[locale])
  const text = $derived(messages[locale].text)
</script>

<dl>
  {#each [[t.space, t.play], ['R', text.reset], ['→', text.step], ['F11', t.toggle], ['Esc', t.escape], ['F1', t.title]] as [key, label]}
    <div><dt><kbd>{key}</kbd></dt><dd>{label}</dd></div>
  {/each}
</dl>
<p>{t.hint}</p>

<style>
  dl { margin-top: 12px; }
  div { display: grid; align-items: baseline; grid-template-columns: 6em 1fr; gap: .5em; padding-block: .52em; }
  div + div { border-top: 1px solid var(--of-divider); }
  kbd {
    display: inline-block; font: 650 .9em var(--of-font); padding: 4px 8px; border-radius: 7px;
    min-width: 2.5em; text-align: center; border: 1px solid var(--of-divider); background: var(--of-control);
  }
  p { color: var(--of-secondary); margin-top: .75em; line-height: 1.5; font-size: .92em; }
</style>
