<script setup lang="ts">
import { inject } from 'vue'
import { withBase } from 'vitepress'
import { ArrowRight, BookText, CodeXml, GraduationCap, Monitor, Sigma } from '@lucide/vue'
import { activeLevel, experiments, guides, levels, resources, useWiki, type Level } from './wiki'

const { t, link } = useWiki()
const level = inject(activeLevel)!
const icons = { app: Monitor, technical: CodeXml, formulas: Sigma, glossary: BookText, teachers: GraduationCap }
function select(next: Level) {
  level.value = next
  const href = new URL(location.href)
  href.searchParams.set('level', next)
  history.replaceState(history.state, '', href)
}
</script>

<template>
  <div class="welcome">
    <img :src="withBase('/art/city.svg')" alt="" width="760" height="300">
    <div><h1>{{ t.title }}</h1><p>{{ t.intro }}</p></div>
  </div>
  <nav class="quick mobile-docs" :aria-label="t.guides">
    <a v-for="key of guides" :key="key" :href="link(key)"><component :is="icons[key]" />{{ t[key] }}</a>
  </nav>
  <div class="section">
    <h2>{{ t.featured }}</h2>
    <div class="picker" role="group" :aria-label="t.level">
      <button v-for="l of levels" :key="l" :aria-pressed="level === l" @click="select(l)">{{ t[l] }}</button>
    </div>
  </div>
  <div class="cards">
    <a v-for="(key, i) of experiments" :key="key" :href="link(key + '/' + level)" class="card">
      <img :src="withBase('/art/card' + i + '.svg')" alt="" width="640" height="324">
      <div class="card-body">
        <div><small>{{ t.topics[i] }}</small><h3>{{ t[key] }}</h3><p>{{ t.questions[i] }}</p></div>
        <span><ArrowRight /></span>
      </div>
    </a>
  </div>
  <h2 class="resource-title">{{ t.resources }}</h2>
  <nav class="quick" :aria-label="t.resources">
    <a v-for="key of resources" :key="key" :href="link(key)">
      <component :is="icons[key]" />{{ t[key] }}<ArrowRight />
    </a>
  </nav>
</template>
