<script setup lang="ts">
import { useData } from 'vitepress'
import { nextTick, ref } from 'vue'
import { useWiki } from './wiki'

const { frontmatter: fm } = useData()
const { t } = useWiki()
const selection = ref<number>()
const checked = ref(false)
const answers = ref<HTMLFieldSetElement>()
async function retry() {
  checked.value = false
  selection.value = undefined
  await nextTick()
  answers.value?.querySelector('input')?.focus()
}
</script>

<template>
  <form class="prediction" @submit.prevent="checked = true">
    <fieldset ref="answers">
      <legend>{{ t.predict }}</legend>
      <label v-for="(option, i) in fm.choices" :key="option">
        <input type="radio" name="prediction" v-model="selection" :value="i" @change="checked = false">
        {{ option }}
      </label>
    </fieldset>
    <button v-if="!checked" class="action" :disabled="selection === undefined">{{ t.check }}</button>
    <button v-else type="button" class="action" @click="retry">{{ t.retry }}</button>
    <p role="status">{{ checked ? (selection === fm.correct ? t.yes : t.no) : '' }}</p>
  </form>
</template>
