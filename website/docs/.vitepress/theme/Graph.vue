<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Run, Reading } from './preview'
import { useWiki } from './wiki'

const props = defineProps<{
  run: Run; swing: boolean; time: number; point: Reading
  plots: { name: string; unit: string }[]
  number: (value: number, digits: number) => string
}>()
const channel = defineModel<number>({ required: true })
const { t } = useWiki()
const clip = useId()
const label = computed(() => props.plots[channel.value])
function project(p: Reading) {
  if (channel.value) return p.velocity
  return props.swing ? p.value * 180 / Math.PI : p.value
}
// A fixed display grid, separate from the current snapshot and the data knots.
const curve = computed(() => {
  const values = Array.from({ length: 241 }, (_, i) => project(props.run.sample(props.run.end * i / 240)))
  const limit = Math.max(...values.map(Math.abs)) || 1
  const low = props.swing || channel.value ? -limit : 0
  const high = props.swing || !channel.value ? limit : 0
  const y = (v: number) => 12 + 71 * (high - v) / (high - low)
  const path = values.map((v, i) => (58 + 360 * i / 240) + ',' + y(v)).join(' ')
  return { path, y, low, high, digits: limit < 1 ? 3 : 1 }
})
const x = computed(() => 58 + 360 * props.time / props.run.end)
</script>

<template>
  <div class="chart">
    <div class="chart-bar">
      <select :aria-label="t.choice" v-model="channel">
        <option v-for="(plot, i) of plots" :key="i" :value="i">{{ plot.name }} ({{ plot.unit }})</option>
      </select>
      <span>{{ t.time }} (s)</span>
    </div>
    <svg viewBox="0 0 440 111" role="img" :aria-label="label.name + ' (' + label.unit + ') · ' + t.time + ' (s)'">
      <defs><clipPath :id="clip"><rect width="100%" :x="x-440" height="100%"/></clipPath></defs>
      <g v-for="v of [curve.high, (curve.high + curve.low) / 2, curve.low]" :key="v">
        <line x1="58" x2="418" :y1="curve.y(v)" :y2="curve.y(v)" :stroke="v === 0 ? 'currentColor' : 'var(--line)'"/>
        <text x="50" :y="curve.y(v) + 4" text-anchor="end">{{ v === 0 ? '0' : number(v, curve.digits) }}</text>
      </g>
      <g :stroke="channel ? 'var(--green)' : 'var(--key)'" stroke-width="3" fill="none">
        <polyline :points="curve.path" stroke-dasharray="6 5" />
        <polyline :points="curve.path" :clip-path="'url(#' + clip + ')'" />
      </g>
      <line class="cursor" :x1="x" :x2="x" y1="6" y2="85" stroke="currentColor" stroke-width="1.5" />
      <circle :cx="x" :cy="curve.y(project(point))" r="5" fill="currentColor" stroke="var(--paper)" stroke-width="2" />
      <text v-for="i of [0, 1, 2]" :key="i" :x="58 + 180 * i" y="104" text-anchor="middle">
        {{ i === 0 ? '0' : number(run.end * i / 2, 2) }}
      </text>
    </svg>
    <div class="legend"><span>{{ t.elapsed }}</span><span>{{ t.future }}</span></div>
  </div>
</template>
