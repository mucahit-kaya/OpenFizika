import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

// Use a single Svelte runtime for the component and the renderer. No HTTP listener.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
after(() => vite.close())
const { default: Scene } = await vite.ssrLoadModule('/src/Scene.svelte')
const { render } = await vite.ssrLoadModule('svelte/server')

function scene(location, landscape, startHeight, sample) {
  const props = { location, landscape, startHeight, sample, trace: [], vector: true, guide: true, trail: true }
  return render(Scene, { props }).body
}

function reading(svg) {
  const ball = svg.match(/<circle [^>]*class="ball"[^>]*>/)?.[0]
  assert.ok(ball)
  const label = svg.match(/<svg [^>]*aria-label="([^"]+)"/)?.[1]
  assert.ok(label)
  return { ball, label }
}

const drawings = { earth: 'earth-water', moon: 'home-sea', mars: 'mars-air' }
for (const [location, g] of [['earth', 9.81], ['moon', 1.62], ['mars', 3.71]]) {
  test(location + ' selects one local landscape without changing the half-time measurement', () => {
    const t = Math.sqrt(80 / g) / 2
    const sample = { time_s: t, height_m: 30, velocity_m_s: -g * t }
    const on = scene(location, true, 40, sample)
    const off = scene(location, false, 40, sample)
    assert.deepEqual(reading(on), reading(off))
    assert.match(reading(on).label, /^Height 30\.00 m,/)
    assert.match(on, /<g [^>]*aria-hidden="true"[^>]*pointer-events="none"/)
    for (const [body, id] of Object.entries(drawings)) {
      assert.equal(on.includes(`id="${id}"`), body === location)
      assert.ok(!off.includes(`id="${id}"`))
    }
    const ids = [...on.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
    assert.equal(new Set(ids).size, ids.length)
    for (const [, ref] of on.matchAll(/(?:href="|url\()#([^")]+)/g)) assert.ok(ids.includes(ref), ref)
    assert.doesNotMatch(on, /<(?:image|animate|foreignObject)\b|(?:href="|url\()https?:/)
  })
}

test('Mars preserves the positive 19 m drop reading and the terminal zero', () => {
  const airborne = { time_s: 3.2, height_m: 0.0048, velocity_m_s: -11.872 }
  const impact = { time_s: Math.sqrt(38 / 3.71), height_m: 0, velocity_m_s: -Math.sqrt(38 * 3.71) }
  for (const enabled of [true, false]) {
    const before = scene('mars', enabled, 19, airborne)
    assert.match(before, /&lt;0\.01 m/)
    assert.match(reading(before).label, /less than 0\.01 m/)
    assert.match(reading(scene('mars', enabled, 19, impact)).label, /^Height 0\.00 m,/)
  }
})
