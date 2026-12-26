<script setup lang="ts">
import { computed, onMounted, provide, ref, watch } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { Atom, ChevronDown, ChevronRight, Languages, Menu, Moon, Sun, X } from '@lucide/vue'
import { activeLevel, languages, levels, url, useWiki, type Level, type Locale } from './wiki'
import Navigation from './Navigation.vue'
import Home from './Home.vue'
import SearchBox from './Search.vue'

const { locale, t, path, link } = useWiki()
const { page, frontmatter: fm, isDark } = useData()
// VitePress applies the root theme before paint. Hydrate the same icon as the server first.
const mounted = ref(false)
const dark = computed(() => mounted.value && isDark.value)
const router = useRouter()
const drawer = ref<HTMLDialogElement>()
const level = ref<Level>(fm.value.level || 'primary')
provide(activeLevel, level)
const home = computed(() => !path.value && !page.value.isNotFound)
function syncLevel() {
  const value = fm.value.level || new URLSearchParams(location.search).get('level')
  if (levels.includes(value)) level.value = value
}
onMounted(() => {
  mounted.value = true
  syncLevel()
})
watch(path, () => {
  drawer.value?.close()
  syncLevel()
})
function translate(e: Event) {
  const lang = (e.target as HTMLSelectElement).value as Locale
  const target = url(lang, path.value)
  router.go(target + (home.value ? '?level=' + level.value : ''))
}
</script>

<template>
  <a class="skip" href="#main">{{ t.skip }}</a>
  <header class="top">
    <div class="inner">
      <button class="tool nav-open" :aria-label="t.menu" aria-haspopup="dialog" @click="drawer?.showModal()"><Menu /></button>
      <a class="brand" :href="link()"><span><Atom /></span>OpenFizika <b>Wiki</b></a>
      <div class="tools">
        <SearchBox />
        <label class="tool languages">
          <Languages /><span>{{ languages[locale] }}</span><ChevronDown />
          <select :aria-label="t.language" :value="locale" @change="translate">
            <option v-for="(label, code) in languages" :key="code" :lang="code" :value="code">{{ label }}</option>
          </select>
        </label>
        <button class="tool theme" :aria-label="dark ? t.light : t.dark" :title="dark ? t.light : t.dark"
          @click="isDark = !isDark"><Sun v-if="dark" /><Moon v-else /></button>
      </div>
    </div>
  </header>
  <dialog ref="drawer" class="drawer" :aria-label="t.menu">
    <button class="tool" :aria-label="t.close" @click="drawer?.close()"><X /></button>
    <Navigation @choose="drawer?.close()" />
  </dialog>
  <div class="layout">
    <aside><Navigation /></aside>
    <main id="main" tabindex="-1" :key="page.relativePath">
      <template v-if="page.isNotFound">
        <h1>{{ t.missing }}</h1><a :href="link()">{{ t.home }}</a>
      </template>
      <Home v-else-if="home" />
      <template v-else>
        <nav class="crumb" :aria-label="t.menu">
          <a :href="link()">{{ t.home }}</a><ChevronRight />
          <span>{{ fm.experiment ? t.experiments : fm.section === 'guide' ? t.guides : t.resources }}</span>
        </nav>
        <h1>{{ fm.experiment ? t[fm.experiment] : fm.title }}</h1>
        <nav class="levels" v-if="fm.experiment" :aria-label="t.level">
          <a v-for="l in levels" :key="l" :href="link(fm.experiment + '/' + l)"
            :aria-current="fm.level === l ? 'page' : undefined">{{ t[l] }}</a>
        </nav>
        <Content :class="fm.experiment ? 'lesson' : 'article'" />
      </template>
      <footer class="mobile-credit">
        <img :src="withBase('/art/shore.svg')" width="205" height="40" alt="">
        <span lang="en">Made in Istanbul with <b>♥</b></span>
      </footer>
    </main>
  </div>
</template>
