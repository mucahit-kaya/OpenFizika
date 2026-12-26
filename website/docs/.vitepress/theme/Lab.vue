<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { Pause, Play, RotateCcw, Minus, Plus } from '@lucide/vue'
import { locations, gravity } from '@desktop/locations'
import { loadPreview, type Run, type Settings } from './preview'
import { useWiki } from './wiki'
import Graph from './Graph.vue'

const { frontmatter } = useData()
const { t, locale } = useWiki()
const kind = frontmatter.value.experiment
const swing = kind === 'simple-pendulum'
const settings = reactive<Settings>({ location: 'earth', height: 40, length: 1, angle: 30 })
const run = shallowRef<Run>()
let configure: Awaited<ReturnType<typeof loadPreview>>
const time = ref(0)
const playing = ref(false)
const failed = ref(false)
const channel = ref(0)
const state = computed(() => run.value?.sample(time.value))
const fields = computed(() => swing
  ? [{ key: 'length', name: t.value.length, unit: 'm', min: 25, max: 200, step: 5, factor: 100 },
     { key: 'angle', name: t.value.release, unit: '°', min: -60, max: 60, step: 1, factor: 1 }] as const
  : [{ key: 'height', name: t.value.start, unit: 'm', min: 1, max: 50, step: 1, factor: 1 }] as const)
type Field = typeof fields.value[number]
function set(field: Field, n: number) {
  settings[field.key] = n / field.factor
}
function index(field: Field) {
  return Math.round(settings[field.key] * field.factor)
}
const formats = computed(() => [0, 1, 2, 3, 4].map(n =>
  new Intl.NumberFormat(locale.value, { minimumFractionDigits: n, maximumFractionDigits: n, useGrouping: false })))
function number(n: number, precision: number) {
  const clean = Math.abs(n) < 0.5 * 10 ** -precision ? 0 : n
  return formats.value[precision].format(clean).replace('-', '−')
}
function fieldLabel(f: Field) {
  const v = settings[f.key]
  return (f.key === 'angle' && v > 0 ? '+' : '') + number(v, f.key === 'length' ? 2 : 0)
    + (f.unit === '°' ? '' : ' ') + f.unit
}
const plots = computed(() => swing
  ? [{ name: t.value.angle, unit: '°' }, { name: t.value.omega, unit: 'rad/s' }]
  : [{ name: t.value.height, unit: 'm' }, { name: t.value.velocity, unit: 'm/s' }])
const reading = computed(() => {
  const point = state.value!
  if (swing) return number(point.value * 180 / Math.PI, 2) + '°'
  return (point.value > 0 && point.value < .01 ? '<' + number(.01, 2) : number(point.value, 2)) + ' m'
})
const bob = computed(() => {
  const v = state.value!.value
  return swing ? { x: 320 + 242 * Math.sin(v), y: 40 + 242 * Math.cos(v) }
    : { x: 320, y: 292 - 246 * v / settings.height }
})
let frame = 0
let anchor = 0
function stop() {
  cancelAnimationFrame(frame)
  playing.value = false
}
function seek(seconds: number) {
  stop()
  time.value = Math.max(0, Math.min(run.value!.end, seconds))
}
function tick(now: number) {
  if (!playing.value) return
  time.value = Math.min(run.value!.end, Math.max(0, (now - anchor) / 1000))
  if (time.value >= run.value!.end) stop()
  else frame = requestAnimationFrame(tick)
}
function toggle() {
  if (playing.value) return stop()
  if (time.value >= run.value!.end) time.value = 0
  anchor = performance.now() - time.value * 1000
  playing.value = true
  frame = requestAnimationFrame(tick)
}
let version = 0
async function update() {
  stop()
  time.value = 0
  const current = ++version
  try {
    const next = await configure({ ...settings })
    if (version === current) run.value = next
  } catch {
    if (version === current) failed.value = true
  }
}
async function load() {
  failed.value = false
  const current = ++version
  try {
    configure = await loadPreview(kind)
    if (version === current) await update()
  } catch {
    if (version === current) failed.value = true
  }
}
watch(settings, update)
onMounted(() => {
  document.addEventListener('visibilitychange', stop)
  load()
})
onBeforeUnmount(() => {
  version++
  document.removeEventListener('visibilitychange', stop)
  stop()
})
</script>

<template>
  <section class="workspace" :aria-label="t.lab">
    <div v-if="failed" class="wait" role="alert">{{ t.error }} <button @click="load">{{ t.retry }}</button></div>
    <div v-else-if="!run || !state" class="wait">{{ t.loading }}</div>
    <template v-else>
      <div class="lab-head">
        <h2>{{ t.lab }}</h2>
        <span>g = {{ number(gravity[settings.location], 2) }} m/s²</span>
      </div>
      <div class="worlds" role="group" :aria-label="t.world">
        <button v-for="world in locations" :key="world" :data-world="world" :aria-pressed="world === settings.location"
          @click="settings.location = world">{{ t[world] }}</button>
      </div>
      <div class="scene">
        <img :src="withBase('/art/sky' + locations.indexOf(settings.location) + '.svg')" alt="">
        <svg viewBox="0 0 640 340" role="img" :aria-label="plots[0].name + ' ' + reading">
          <g v-if="swing">
            <path d="M320 40V282" stroke="#fff" stroke-dasharray="7 6" stroke-width="2.5" />
            <path v-if="settings.angle" :d="'M320 40v242 A242 242 0 0 ' + (state.value > 0 ? 0 : 1) + ' ' + bob.x + ' ' + bob.y + 'Z'"
              fill="#fcb539" fill-opacity=".18" />
            <path :d="'M320 40L' + bob.x + ' ' + bob.y" stroke="#173053" stroke-width="6" />
            <path :d="'M320 40L' + bob.x + ' ' + bob.y" stroke="#fff" stroke-width="3" />
            <rect x="262" y="21" width="116" height="16" rx="6" fill="#eff5fa" stroke="#375371" stroke-width="3"/>
            <circle cx="320" cy="40" r="8" fill="#345175" stroke="#fff" stroke-width="3"/>
          </g>
          <g v-else>
            <path d="M320 46V292" stroke="#fff" stroke-width="3" stroke-dasharray="7 8"/>
            <path d="M185 315H455" stroke="#173053" stroke-width="5" stroke-linecap="round"/>
            <path d="M185 313H455" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
          </g>
          <circle :cx="bob.x" :cy="bob.y" r="22" :fill="swing ? '#ffb733' : '#216ee9'" stroke="#fff" stroke-width="4" class="bob"/>
          <circle :cx="bob.x-6" :cy="bob.y-7" r="7" fill="#fff" opacity=".52"/>
        </svg>
        <span class="time">{{ number(time, 3) }} s</span>
      </div>
      <div class="metrics" :data-time="time" :data-value="state.value" :data-velocity="state.velocity">
        <div>{{ plots[0].name }}<strong>{{ reading }}</strong></div>
        <div>{{ plots[1].name }}<strong>{{ number(state.velocity, swing ? 4 : 2) }} {{ plots[1].unit }}</strong></div>
        <div v-if="swing">{{ t.period }}<strong>{{ run.period ? number(run.period, 3) + ' s' : t.equilibrium }}</strong></div>
        <div v-else>{{ t.speed }}<strong>{{ number(Math.abs(state.velocity), 2) }} m/s</strong></div>
      </div>
      <div class="playback">
        <button class="tool reset" :title="t.reset" :aria-label="t.reset" @click="seek(0)"><RotateCcw /></button>
        <button class="action play" @click="toggle"><Pause v-if="playing" /><Play v-else />{{ playing ? t.pause : t.play }}</button>
        <button class="jump" :disabled="run.period === null" @click="seek(swing ? run.period! / 4 : run.end / 2)">
          {{ swing ? t.first : t.half }}
        </button>
      </div>
      <input class="timeline" type="range" min="0" :max="run.end" step="any" :value="time"
        :aria-label="t.time" :aria-valuetext="number(time, 3) + ' s'" @pointerdown="stop"
        @input="seek(($event.target as HTMLInputElement).valueAsNumber)">
      <div class="params">
        <div v-for="f in fields" :key="f.key">
          <label :for="f.key">{{ f.name }} <strong>{{ fieldLabel(f) }}</strong></label>
          <div>
            <button :disabled="index(f) <= f.min" :aria-label="f.name + ' −'" @click="set(f, index(f) - f.step)"><Minus /></button>
            <input :id="f.key" type="range" :min="f.min" :max="f.max" :step="f.step" :value="index(f)"
              :aria-valuetext="fieldLabel(f)" @input="set(f, ($event.target as HTMLInputElement).valueAsNumber)">
            <button :disabled="index(f) >= f.max" :aria-label="f.name + ' +'" @click="set(f, index(f) + f.step)"><Plus /></button>
          </div>
        </div>
      </div>
      <Graph :run="run" :swing="swing" :time="time" :point="state" :plots="plots" :number="number" v-model="channel" />
      <p class="notice">{{ t.interpolation }}</p>
    </template>
  </section>
</template>
