<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { Search, X } from '@lucide/vue'
import { useWiki } from './wiki'
import { data } from './pages.data'

const { locale, t } = useWiki()
const query = ref('')
const modal = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const fold = (s: string) => s.toLocaleLowerCase(locale.value).normalize('NFD').replace(/\p{M}/gu, '')
const pages = computed(() => data.filter(p => (p.url.match(/^\/(tr|de)\//)?.[1] || 'en') === locale.value))
const matches = computed(() => {
  const tokens = fold(query.value.trim()).split(/\s+/)
  return pages.value.filter(p => {
    const body = fold([p.title, p.summary, p.terms].join(' '))
    return tokens.every(word => body.includes(word))
  }).sort((a, b) => Number(fold(b.title).includes(tokens[0])) - Number(fold(a.title).includes(tokens[0])))
})
function open() {
  query.value = ''
  modal.value?.showModal()
  input.value?.focus()
}
function shortcut(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (!modal.value?.open) open()
  }
}
function move(e: KeyboardEvent) {
  const links = Array.from(modal.value!.querySelectorAll('a'))
  if (!links.length) return
  const i = links.findIndex(a => a === document.activeElement)
  if (e.key === 'Enter' && document.activeElement === input.value) links[0].click()
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  e.preventDefault()
  const next = i < 0 && e.key === 'ArrowUp' ? links.length - 1 : i + (e.key === 'ArrowDown' ? 1 : -1)
  if (next === -1) input.value?.focus()
  else links[(next + links.length) % links.length]?.focus()
}
onMounted(() => document.addEventListener('keydown', shortcut))
onBeforeUnmount(() => document.removeEventListener('keydown', shortcut))
</script>

<template>
  <button class="tool search" :aria-label="t.search" aria-keyshortcuts="Control+k Meta+k"
    aria-haspopup="dialog" @click="open">
    <Search /><span>{{ t.search }}</span><kbd>Ctrl / ⌘ K</kbd>
  </button>
  <dialog ref="modal" class="finder" :aria-label="t.search" @keydown="move" @keydown.esc.prevent="modal?.close()">
    <div class="bar">
      <Search /><input ref="input" type="search" v-model="query" :aria-label="t.searchHint" :placeholder="t.searchHint">
      <button class="tool" :aria-label="t.close" @click="modal?.close()"><X /></button>
    </div>
    <p v-if="!matches.length" role="status">{{ t.empty }}</p>
    <a v-for="match in matches" :key="match.url" :href="withBase(match.url)" @click="modal?.close()">
      <strong>{{ match.title }}</strong><span>{{ match.summary }}</span>
    </a>
  </dialog>
</template>
