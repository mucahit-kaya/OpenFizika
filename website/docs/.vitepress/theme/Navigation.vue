<script setup lang="ts">
import { inject } from 'vue'
import { withBase } from 'vitepress'
import { ArrowDownToLine, BookText, CodeXml, GraduationCap, House, Monitor, Orbit, Sigma } from '@lucide/vue'
import { activeLevel, experiments, guides, resources, useWiki } from './wiki'

const { t, path, link } = useWiki()
const level = inject(activeLevel)!
const icons = { 'free-fall': ArrowDownToLine, 'simple-pendulum': Orbit, app: Monitor,
  technical: CodeXml, formulas: Sigma, glossary: BookText, teachers: GraduationCap }
defineEmits(['choose'])
</script>

<template>
  <nav class="guide" :aria-label="t.menu" @click="e => { if ((e.target as Element).closest('a')) $emit('choose') }">
    <a :href="link()" :aria-current="!path ? 'page' : undefined"><House />{{ t.home }}</a>
    <h2>{{ t.experiments }}</h2>
    <a v-for="key in experiments" :key="key" :href="link(key + '/' + level)"
      :aria-current="path.startsWith(key + '/') ? 'page' : undefined">
      <component :is="icons[key]" />{{ t[key] }}
    </a>
    <h2>{{ t.guides }}</h2>
    <a v-for="key in guides" :key="key" :href="link(key)" :aria-current="path === key ? 'page' : undefined">
      <component :is="icons[key]" />{{ t[key] }}
    </a>
    <h2>{{ t.resources }}</h2>
    <a v-for="key in resources" :key="key" :href="link(key)" :aria-current="path === key ? 'page' : undefined">
      <component :is="icons[key]" />{{ t[key] }}
    </a>
  </nav>
  <footer>
    <img :src="withBase('/art/shore.svg')" width="205" height="40" alt="">
    <span lang="en">Made in Istanbul with <b>♥</b></span>
    <a :href="withBase('/NOTICES.txt')" target="_blank" rel="noopener">{{ t.licenses }}</a>
  </footer>
</template>
