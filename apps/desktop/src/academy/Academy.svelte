<script lang="ts">
  import { tick } from 'svelte'
  import { ArrowLeft, ArrowRight, ChevronRight, CircleDot, EyeOff, GraduationCap,
    LayoutGrid, Layers, Lightbulb, PencilRuler, Rows3, Shapes, Sprout } from '@lucide/svelte'
  import type { Locale } from '../locale'
  import { experiments } from '../experiments'
  import { homeText } from '../home'
  import HomeCover from '../HomeCover.svelte'
  import IstanbulSignature from '../IstanbulSignature.svelte'
  import { guide } from '../guide'
  import { lessons, levels, ui, type Level } from './copy'
  import Motion from '../motion/Motion.svelte'
  import DropLab from './DropLab.svelte'
  import SwingLab from './SwingLab.svelte'
  import library from './academy-library.webp?no-inline'
  import './academy.css'

  let { locale, suspended, rows, changeLayout }: {
    locale: Locale
    suspended: boolean
    rows: boolean
    changeLayout: (value: boolean) => void
  } = $props()
  type Entry = typeof experiments[number]
  const icons = [Sprout, Shapes, PencilRuler, GraduationCap]
  const options = levels.map((id, i) => ({ id, Icon: icons[i] }))
  const t = $derived(ui[locale])
  const labels = $derived(homeText[locale])
  let subject = $state<Entry>()
  let level = $state<Level>()
  let step = $state(0)
  let answer = $state<number>()
  let solution = $state(false)
  let page: HTMLElement
  const entry = $derived(subject!)
  const course = $derived(subject && lessons[locale][subject.id])
  const lesson = $derived(course && level && course[level])
  const prediction = $derived(answer === undefined ? undefined : lesson?.choices[answer])

  async function visit(entry?: Entry, next?: Level) {
    const back = level ? level : subject?.id
    const returning = level !== undefined || !entry
    subject = entry
    level = next
    step = 0
    answer = undefined
    solution = false
    await tick()
    const previous = returning && page?.querySelector<HTMLElement>('[data-topic="' + back + '"]')
    if (previous) {
      previous.focus({ preventScroll: true })
      previous.scrollIntoView({ block: 'nearest' })
    } else {
      window.scrollTo(0, 0)
      page?.querySelector('h1')?.focus({ preventScroll: true })
    }
  }

  async function advance(index: number) {
    step = index
    await tick()
    page?.querySelector<HTMLButtonElement>('.ac-steps [aria-pressed=true]')?.focus({ preventScroll: true })
    if (page?.getBoundingClientRect().top < 0) page.scrollIntoView()
  }
</script>

<main class="ac" bind:this={page}>
  {#if !subject || !course}
    <section class="ac-banner">
      <img src={library} width="1600" height="500" alt="" />
      <div><h1 tabindex="-1">{t.heading}</h1><p>{t.lead}</p></div>
    </section>
    <div class="ac-line">
      <h2>{t.topics}</h2>
      <div role="group" aria-label={labels.layouts} class="of-designs">
        <button class="icon of-variant" title={labels.modes.gallery} aria-label={labels.modes.gallery} aria-pressed={!rows} onclick={() => changeLayout(false)}><LayoutGrid /></button>
        <button class="icon of-variant" title={labels.modes.table} aria-label={labels.modes.table} aria-pressed={rows} onclick={() => changeLayout(true)}><Rows3 /></button>
      </div>
    </div>
    <div class={['ac-tiles', { rows }]}>
      {#each experiments as item}
        <button class="panel ac-card" aria-label={item.title(locale) + ' · ' + t.topicsText[item.id]} data-topic={item.id} onclick={() => visit(item)}>
          <span class="ac-art"><HomeCover kind={item.id} /></span>
          <span class="ac-caption"><span><b>{item.title(locale)}</b><span>{t.topicsText[item.id]}</span></span><i><ArrowRight /></i></span>
        </button>
      {/each}
    </div>
  {:else}
    <div class="ac-crumb">
      <button onclick={() => visit()}><ArrowLeft />{t.academy}</button>
      <ChevronRight size={16} />
      {#if lesson}
        <button onclick={() => visit(entry)}>{entry.title(locale)}</button><ChevronRight size={16} />
        <b>{lesson.title}</b>
        <button class="ac-change" onclick={() => visit(entry)}><Layers />{t.change}</button>
      {:else}
        <b>{entry.title(locale)}</b>
      {/if}
    </div>
    {#if !lesson}
      <section class="panel ac-subject">
        <div class="ac-art"><HomeCover kind={entry.id} /></div>
        <div><b>{t.categories[entry.id]}</b><h1 tabindex="-1">{entry.title(locale)}</h1><p>{t.topicsText[entry.id]}</p></div>
      </section>
      <h2 class="ac-question">{t.choose}</h2>
      <div class="ac-tiles">
        {#each options as { id, Icon }}
          <button class="panel ac-level" data-topic={id} onclick={() => visit(entry, id)}>
            <i><Icon /></i><span><b>{course[id].title}</b><span>{course[id].question}</span></span><ChevronRight />
          </button>
        {/each}
      </div>
    {:else}
      <div class="ac-lesson">
        <article>
          <h1 tabindex="-1">{lesson.question}</h1>
          <div class="ac-steps">
            {#each t.steps as label, i}
              <button aria-pressed={step === i} onclick={() => step = i}><i>{i+1}</i>{label}</button>
            {/each}
          </div>
          {#if step === 0}
            {#each lesson.intro as line}<p>{line}</p>{/each}
            <h2>{t.guess}</h2>
            {#each lesson.choices as option, i}
              <button class="ac-answer" aria-pressed={answer === i} onclick={() => { answer = i; solution = false }}>
                <i>{'ABC'[i]}</i>{option.label}{#if answer === i}<CircleDot aria-hidden="true" />{/if}
              </button>
            {/each}
          {:else if step === 1}
            <ol class="ac-task">
              {#each lesson.task as action}<li>{action}</li>{/each}
            </ol>
          {:else}
            <p>{lesson.observe}</p>
            {#if prediction}
              <p>{t.prediction} · <b>{prediction.label}</b></p>
            {/if}
            <button class="ac-reveal" aria-expanded={solution} onclick={() => solution = !solution}>
              {#if solution}<EyeOff />{guide[locale].hide}{:else}<Lightbulb />{guide[locale].show}{/if}
            </button>
            {#if solution}
              <div class="ac-solution">
                <b>{t.result} · {lesson.choices[lesson.correct].label}</b>
                {#if prediction}<p>{prediction.feedback}</p>{/if}
                {#each lesson.solution as line}<p>{line}</p>{/each}
                {#each lesson.equations as expression}<p class="ac-equation">{expression}</p>{/each}
              </div>
              <h2>{t.extra}</h2><p>{lesson.extra}</p>
              <details class="ac-transfer">
                <summary>{t.checkAnswer}</summary>
                <p>{lesson.extraAnswer}</p>
              </details>
            {/if}
          {/if}
          <div class="ac-flow">
            {#if step > 0}
              <button class="icon" aria-label={t.steps[step-1]} onclick={() => advance(step-1)}><ArrowLeft /></button>
            {/if}
            {#if step < 2}
              <button class="ac-go" onclick={() => advance(step+1)}>{step ? t.explain : t.next}<ArrowRight /></button>
            {:else}
              <button onclick={() => visit(entry)}><Layers />{t.more}</button>
            {/if}
          </div>
        </article>
        <div class="ac-lab panel">
          {#if entry.id === 'free-fall'}
            <DropLab {locale} {suspended} />
          {:else if entry.id === 'simple-pendulum'}
            <SwingLab {locale} {suspended} />
          {:else}
            <Motion kind={entry.id} {locale} {suspended} />
          {/if}
        </div>
      </div>
    {/if}
  {/if}
</main>
<IstanbulSignature />
