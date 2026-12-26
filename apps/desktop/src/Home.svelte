<script lang="ts">
  import { ArrowRight, Rows3, LayoutGrid } from '@lucide/svelte'
  import { on } from 'svelte/events'
  import { experiments } from './experiments'
  import { homeText, graphKeys, modes, type HomeMode, type EntryId } from './home'
  import type { Locale } from './locale'
  import HomeCover from './HomeCover.svelte'
  import IstanbulSignature from './IstanbulSignature.svelte'

  let { locale, mode, change, open }: {
    locale: Locale
    mode: HomeMode
    change: (view: HomeMode) => void
    open: (id: EntryId) => void
  } = $props()
  const labels = $derived(homeText[locale])
  const graphs = $derived(graphKeys(locale))
  const catalog = experiments.filter(entry => entry.status === 'runnable')

  function rowClick(id: EntryId) {
    return (row: HTMLTableRowElement) => on(row, 'click', event => {
      const target = event.target
      if (event.defaultPrevented || event.button !== 0 || !(target instanceof Element)) return
      if (target.closest('tr') !== row || target.closest('button, a, input, select, textarea, [contenteditable]')) return
      if (window.getSelection()?.isCollapsed === false) return
      open(id)
    })
  }
</script>

<main class="of-home" data-mode={mode}>
  <div class="of-hero">
    <h1>{labels.title}</h1>
    <div class="of-designs" role="group" aria-label={labels.layouts}>
      {#each modes as view}
        <button class="of-variant" data-mode={view} aria-pressed={view === mode} onclick={() => change(view)}>
          {#if view === 'table'}<Rows3 />{:else}<LayoutGrid />{/if}
          <span>{labels.modes[view]}</span>
        </button>
      {/each}
    </div>
  </div>
  {#if mode === 'table'}
    <div class="of-table">
      <table aria-label={labels.title}>
        <thead>
          <tr>
            <th scope="col">{labels.titleCol}</th>
            <th scope="col">{labels.graph}</th>
            <th scope="col"><span class="of-sr">{labels.enter}</span></th>
          </tr>
        </thead>
        <tbody>
          {#each catalog as entry (entry.id)}
            <tr {@attach rowClick(entry.id)}>
              <th scope="row">
                <div class="of-identity">
                  <div class="of-thumb"><HomeCover kind={entry.id} compact /></div>
                  <div class="of-intro"><h2>{entry.title(locale)}</h2><p>{labels.question[entry.id]}</p></div>
                </div>
              </th>
              <td>
                <span class="of-curves">
                  {#each graphs[entry.id] as graph}
                    <span>
                      <svg aria-hidden="true" viewBox="0 0 60 24" fill="none">
                        <path d={graph.path} stroke="currentColor" stroke-width="2.45" stroke-linecap="round" />
                      </svg>
                      <span>{graph.label}</span>
                    </span>
                  {/each}
                </span>
              </td>
              <td class="of-go">
                <button class="of-row" data-open={entry.id} aria-label={labels.start + ' · ' + entry.title(locale)}
                  onclick={() => open(entry.id)}>
                  <span>{labels.start}</span><ArrowRight />
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <div class="of-gallery">
      {#each catalog as entry (entry.id)}
        <button data-open={entry.id} class="of-card" onclick={() => open(entry.id)}>
          <span class="of-cover"><HomeCover kind={entry.id} /></span>
          <span class="of-card-text">
            <span class="of-card-heading">{entry.title(locale)}</span>
            <span class="of-question">{labels.question[entry.id]}</span>
            <span class="of-card-action">{labels.enter} <ArrowRight /></span>
          </span>
        </button>
      {/each}
    </div>
  {/if}
</main>
<IstanbulSignature />
