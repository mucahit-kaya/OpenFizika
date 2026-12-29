import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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

function scene(location, landscape, startHeight, sample, locale = 'en') {
  const props = { locale, location, landscape, startHeight, sample, trace: [], vector: true, guide: true, trail: true }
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

test('the app renders in English without a window or saved user state', async () => {
  const { default: App } = await vite.ssrLoadModule('/src/App.svelte')
  const { body } = render(App)
  assert.ok(body.includes('data-mode="table"'))
  assert.match(body, /<table /)
  assert.ok(body.includes('Free fall') && body.includes('Simple pendulum'))
  assert.doesNotMatch(body, /Loading free fall|guide-trigger|id="experiment-heading"/)
  assert.ok(body.includes('Change language · English'))
  assert.ok(body.includes('Choose your language'))
  assert.doesNotMatch(body, /graphics-title/)
})

for (const [locale, always, once, restore, keep, cost] of [
  ['tr', 'Her zaman kullan', 'Yalnız bu kez', 'Sistem ayarlarına dön', 'Uyumluluk modunu koru', 'performansını'],
  ['en', 'Always use it', 'Just this once', 'Restore system defaults', 'Keep compatibility mode', 'performance'],
  ['de', 'Immer verwenden', 'Nur dieses Mal', 'Systemeinstellungen wiederherstellen',
    'Kompatibilitätsmodus beibehalten', 'Grafikleistung'],
]) {
  test(locale + ' distinguishes a one-time graphics choice from restoring the next launch', async () => {
    const { default: Prompt } = await vite.ssrLoadModule('/src/GraphicsPrompt.svelte')
    const show = choice => render(Prompt, { props: { locale, choice, done() {} } }).body
    const remember = show('remember')
    const reset = show('restore')
    for (const body of [remember, reset]) {
      assert.match(body, /<dialog\b/)
      assert.ok(body.includes('aria-labelledby="graphics-title"'))
      assert.ok(body.includes('aria-describedby="graphics-detail"'))
      assert.equal(body.match(/<button\b/g)?.length, 3)
      assert.doesNotMatch(body, /undefined|WEBKIT_|graphics\.json/)
    }
    assert.ok(remember.includes(always) && remember.includes(once) && remember.includes(cost))
    assert.ok(reset.includes(restore) && reset.includes(keep))
    assert.ok(!reset.includes(always) && !remember.includes(restore))
    if (locale === 'tr') {
      assert.ok(remember.includes('OpenFizika her açılışta uyumluluk modunu kullansın mı?'))
    }
  })
}

test('table rows have one matching native Open action each and no stretched overlay', async () => {
  const { default: App } = await vite.ssrLoadModule('/src/App.svelte')
  const { experiments } = await vite.ssrLoadModule('/src/experiments.ts')
  const { default: css } = await vite.ssrLoadModule('/src/home.css?raw')
  const { body } = render(App)
  const tbody = body.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/)?.[1]
  assert.ok(tbody)
  const rows = [...tbody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)]
  const actions = rows.map(([, row]) => {
    const buttons = row.match(/<button\b[^>]*>/g) ?? []
    assert.equal(buttons.length, 1)
    return {
      id: buttons[0].match(/\bdata-open="([^"]+)"/)?.[1],
      label: buttons[0].match(/\baria-label="([^"]+)"/)?.[1],
    }
  })
  assert.deepEqual(actions, experiments.filter(e => e.status === 'runnable').map(e => ({
    id: e.id, label: 'Open · ' + e.title('en'),
  })))
  // WebKitGTK can position a stretched pseudo-element outside its table row.
  assert.doesNotMatch(css, /\.of-row::?after\b/, 'Open must not overlay other rows or the home screen')
})

test('decorative covers leave pointer input to the experiment row or card', async () => {
  const { default: HomeCover } = await vite.ssrLoadModule('/src/HomeCover.svelte')
  const { experiments } = await vite.ssrLoadModule('/src/experiments.ts')
  for (const { id, status } of experiments) {
    if (status !== 'runnable') continue
    for (const compact of [false, true]) {
      const { body } = render(HomeCover, { props: { kind: id, compact } })
      const root = body.match(/<svg\b[^>]*>/)?.[0]
      assert.ok(root, id)
      assert.match(root, /\baria-hidden="true"/, id)
      assert.match(root, /\bpointer-events="none"/, id)
    }
  }
})

test('home remembers only a valid view and tolerates blocked storage', async () => {
  const { readMode, saveMode } = await vite.ssrLoadModule('/src/home.ts')
  const key = 'openfizika.homeView.v1'
  const store = new Map([['openfizika.locale.v1', 'de']])
  const browser = { localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) } }
  assert.equal(readMode(), 'table')
  for (const invalid of ['', 'A', ' Gallery ', 'constructor', null]) {
    store.set(key, invalid)
    assert.equal(readMode(browser), 'table')
  }
  for (const mode of ['gallery', 'table']) {
    saveMode(browser, mode)
    assert.equal(readMode(browser), mode)
    assert.equal(store.get(key), mode)
    assert.equal(store.get('openfizika.locale.v1'), 'de')
  }
  const fail = () => { throw Error('Storage disabled') }
  for (const blocked of [{ get localStorage() { return fail() } }, { localStorage: { getItem: fail, setItem: fail } }]) {
    assert.equal(readMode(blocked), 'table')
    assert.doesNotThrow(() => saveMode(blocked, 'gallery'))
  }
})

test('both home views expose each runnable experiment once in every language', async t => {
  const { default: App } = await vite.ssrLoadModule('/src/App.svelte')
  const { experiments } = await vite.ssrLoadModule('/src/experiments.ts')
  const { homeText, modes } = await vite.ssrLoadModule('/src/home.ts')
  t.after(() => { delete globalThis.window })
  assert.deepEqual(modes, ['table', 'gallery'])
  const runnable = experiments.filter(x => x.status === 'runnable')
  for (const locale of ['tr', 'en', 'de']) {
    for (const mode of modes) {
      globalThis.window = { localStorage: {
        getItem: key => ({ 'openfizika.locale.v1': locale, 'openfizika.homeView.v1': mode })[key],
      } }
      const { body } = render(App)
      assert.equal(body.includes('<table '), mode === 'table')
      assert.equal(body.includes('class="of-gallery"'), mode === 'gallery')
      const switches = [...body.matchAll(/<button [^>]*data-mode="([^"]+)"[^>]*aria-pressed="(true|false)"/g)]
      assert.deepEqual(switches.map(m => [m[1], m[2]]), modes.map(v => [v, String(v === mode)]))
      assert.deepEqual([...body.matchAll(/data-open="([^"]+)"/g)].map(m => m[1]), runnable.map(e => e.id))
      for (const entry of runnable) {
        assert.ok(body.includes(entry.title(locale)))
        assert.ok(body.includes(homeText[locale].question[entry.id]))
      }
      const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
      assert.equal(new Set(ids).size, ids.length)
      assert.match(body, /Made in Istanbul with/)
      assert.doesNotMatch(body, /<select|guide-trigger|role="status"|<animate|<foreignObject/)
    }
  }
})

const { default: Guide } = await vite.ssrLoadModule('/src/FreeFallGuide.svelte')
const { guide, activities } = await vite.ssrLoadModule('/src/guide.ts')
const retiredQuestions = {
  tr: 'Düşüş süresinin yarısında top yerden ne kadar yüksekte?',
  en: 'How high is the ball halfway through the fall?',
  de: 'Wie hoch ist der Ball nach der halben Fallzeit noch über dem Boden?',
}

for (const [locale, preview, halfway, explanation] of [
  ['tr', 'Önizleme', 'Sürenin yarısı', 'düşüş süresinin ortasına'],
  ['en', 'Preview', 'Halfway', 'fall time'],
  ['de', 'Vorschau', 'Halbe Fallzeit', 'Fallzeit'],
]) {
  test(locale + ' identifies only the browser preview and keeps the half-time action', async t => {
    const { default: App } = await vite.ssrLoadModule('/src/App.svelte')
    const { messages } = await vite.ssrLoadModule('/src/text.ts')
    const { text } = messages[locale]
    assert.equal(text.halfway, halfway)
    assert.ok(text.halfwayLabel.includes(explanation))
    assert.match(text.previewDescription, /CSV/)
    assert.match(text.previewDescription, /interpol/i)

    // Render both environments without mounting or starting a playback session.
    t.after(() => {
      delete globalThis.window
      delete globalThis.isTauri
    })
    globalThis.window = { localStorage: { getItem: () => locale } }
    for (const native of [false, true]) {
      globalThis.isTauri = native
      const { body } = render(App, { props: { experimentId: 'free-fall' } })
      assert.doesNotMatch(body, /class="intro"|C\+\+|id="guide-title"/)
      assert.ok(!body.includes(retiredQuestions[locale]))
      assert.ok(body.includes('aria-label="' + guide[locale].title + '"'))
      assert.ok(!body.includes(guide[locale].intro))
      assert.equal(body.includes('role="note"'), !native)
      assert.equal(body.includes('>' + preview + '<'), !native)
      assert.equal(body.includes('aria-describedby="preview-description"'), !native)
      assert.equal(body.includes('id="preview-description"'), !native)
      assert.equal(body.includes(text.previewDescription), !native)
    }
  })

  test(locale + ' guide starts with one prediction and no disclosed solution', async () => {
    const { messages } = await vite.ssrLoadModule('/src/text.ts')
    const copy = guide[locale]
    for (const activity of activities) {
      for (const preview of [true, false]) {
        const props = { locale, activity, preview, paused: false, close() {} }
        const { body } = render(Guide, { props })
        assert.ok(body.includes(copy.intro))
        assert.equal(body.includes(messages[locale].text.previewDescription), preview)
        assert.equal(body.includes(copy.clockTip), activity === 'where')
        assert.ok(!body.includes(copy.paused))
        for (const id of activities) {
          assert.ok(body.includes(copy[id].title))
          for (const key of ['predict', 'try', 'observe']) {
            assert.equal(body.includes(copy[id][key]), id === activity)
          }
          assert.ok(!body.includes(copy[id].transfer))
        }
        assert.ok(body.includes('aria-expanded="false"'))
        assert.doesNotMatch(body, /√|role="math"/)
        assert.ok(!body.includes(copy.next))
      }
    }
  })
}

test('unknown IDs never mount the player or its loading shell', async () => {
  const { default: App } = await vite.ssrLoadModule('/src/App.svelte')
  for (const experimentId of ['missing', 'constructor']) {
    const { body } = render(App, { props: { experimentId } })
    assert.doesNotMatch(body, /<main|role="status"|<header|<dialog/)
  }
})

test('a second view renders signed and stationary plots without a drop timeline', async () => {
  const { default: LabShell } = await vite.ssrLoadModule('/src/LabShell.svelte')
  const { default: View } = await vite.ssrLoadModule('/tests/SecondView.svelte')
  const { body } = render(LabShell, { props: { View, title: () => 'Second view' } })
  assert.match(body, /Test angle -1\.00 rad, 12\.000 s/)
  assert.match(body, /Test angle 0\.00 rad, 12\.000 s/)
  assert.doesNotMatch(body, /NaN|Infinity|type="range"|Replay|Halfway|Landscape/)
  const ids = [...body.matchAll(/<clipPath[^>]*\bid="([^"]+)"/g)].map(m => m[1])
  assert.equal(ids.length, 4)
  assert.equal(new Set(ids).size, 4)
  for (const id of ids) assert.ok(body.includes('url(#' + id + ')'))
  const lines = [...body.matchAll(/<line\b[^>]*>/g)].map(m => m[0])
  const cursors = lines.filter(line => line.includes('cursor'))
  assert.equal(cursors.length, 2)
  for (const cursor of cursors) assert.match(cursor, /x1="168"/)
  assert.ok(lines.some(line => line.includes('zero') && line.includes('y1="62.5"')))
})

const { default: Plot } = await vite.ssrLoadModule('/src/Plot.svelte')
for (const [locale, height, speed, velocity, time, spoken] of [
  ['en', 'Height', 'Speed', 'Vertical velocity', 'Time', 'less than 0.01 metres'],
  ['tr', 'Yükseklik', 'Sürat', 'Düşey hız', 'Zaman', '0,01 metreden az'],
  ['de', 'Höhe', 'Tempo', 'Vertikalgeschwindigkeit', 'Zeit', 'weniger als 0,01 Meter'],
]) {
  test(locale + ' scene and charts distinguish signed velocity from speed and speak one height unit', () => {
    const sample = { time_s: 3.2, height_m: 0.0048, velocity_m_s: -11.872 }
    const duration = Math.sqrt(38 / 3.71)
    const impact = { time_s: duration, height_m: 0, velocity_m_s: -3.71 * duration }
    const samples = [{ time_s: 0, height_m: 19, velocity_m_s: 0 }, sample, impact]
    const decimal = locale === 'en' ? '.' : ','
    const value = '11' + decimal + '87 m/s'
    const clock = '3' + decimal + '200 s'
    const visible = '&lt;0' + decimal + '01'
    const svg = scene('mars', true, 19, sample, locale)
    assert.ok(svg.includes(visible + ' m'))
    assert.equal(reading(svg).label, height + ' ' + spoken + ', ' + velocity + ' -' + value)
    for (const quantity of ['height', 'speed']) {
      const isHeight = quantity === 'height'
      const props = { locale, quantity, samples, sample, duration,
        maximum: isHeight ? 19 : -impact.velocity_m_s, unit: isHeight ? 'm' : 'm/s' }
      const { body } = render(Plot, { props })
      const title = isHeight ? height : speed
      const label = title + ' ' + (isHeight ? spoken : value) + ', ' + clock
      assert.ok(body.includes('aria-label="' + label + '"'))
      assert.ok(body.includes(time + ' (s)'))
      if (isHeight) assert.ok(body.includes(visible))
    }
  })
}

test('the pendulum shows one book, no open guide and only the applicable preview badge', async t => {
  const { default: App } = await vite.ssrLoadModule('/src/App.svelte')
  const { pendulumText } = await vite.ssrLoadModule('/src/pendulumText.ts')
  t.after(() => { delete globalThis.window; delete globalThis.isTauri })
  for (const locale of ['tr', 'en', 'de']) {
    globalThis.window = { localStorage: { getItem: () => locale } }
    for (const native of [true, false]) {
      globalThis.isTauri = native
      const { body } = render(App, { props: { experimentId: 'simple-pendulum' } })
      assert.ok(body.includes(pendulumText[locale].loading))
      assert.equal(body.includes(pendulumText[locale].preview), !native)
      assert.equal(body.includes('role="note"'), !native)
      assert.equal(body.match(/guide-trigger/g)?.length, 1)
      assert.ok(body.includes('aria-label="' + guide[locale].title + '"'))
      assert.doesNotMatch(body, /id="guide-title"|CSV|class="intro"/)
    }
  }
})

test('the pendulum guide shows just the selected prediction, with source and pause notes when applicable', async () => {
  const { default: PendulumGuide } = await vite.ssrLoadModule('/src/PendulumGuide.svelte')
  const { activities, exerciseFor, lessons } = await vite.ssrLoadModule('/src/pendulumGuide.ts')
  const { pendulumText } = await vite.ssrLoadModule('/src/pendulumText.ts')
  for (const locale of ['tr', 'en', 'de']) {
    for (const activity of activities) {
      for (const preview of [true, false]) {
        for (const paused of [true, false]) {
          const props = { locale, activity, preview, paused, close() {} }
          const { body } = render(PendulumGuide, { props })
          assert.ok(body.includes(lessons[locale].intro))
          assert.equal(body.includes(guide[locale].paused), paused)
          assert.equal(body.includes(pendulumText[locale].preview), preview)
          assert.doesNotMatch(body, /CSV|role="math"|undefined/)
          assert.match(body, /aria-expanded="false"/)
          for (const id of activities) {
            const item = exerciseFor(locale, id)
            assert.ok(body.includes(item.title))
            for (const line of [item.predict, ...item.steps, item.observe]) {
              assert.equal(body.includes(line), id === activity)
            }
            for (const hidden of [item.answer, item.reason, item.transfer]) assert.ok(!body.includes(hidden))
          }
        }
      }
    }
  }
})

test('the scene projects signed release, tangents and equilibrium with local references', async () => {
  const { default: PendulumScene } = await vite.ssrLoadModule('/src/PendulumScene.svelte')
  for (const [a, w] of [[Math.PI/6, 0], [0, -1.62], [0, 1.62], [0, 0]]) {
    const props = {
      locale: 'en', arc: true, trail: true, vector: true, landscape: true,
      parameters: { initial_angle_rad: a || w ? Math.PI/6 : 0, length_m: 1, location: 'earth' },
      sample: { time_s: 0, angle_rad: a, angular_velocity_rad_s: w }, history: [],
    }
    const svg = render(PendulumScene, { props }).body
    assert.doesNotMatch(svg, /NaN|Infinity|Ground/)
    assert.equal(svg.includes('class="tangent"'), w !== 0)
    if (w) assert.ok(svg.includes('scale(' + Math.sign(w) + ' 1)'))
    const bob = svg.match(/<circle [^>]*class="bob"[^>]*>/)[0]
    const cx = Number(bob.match(/cx="([^"]+)"/)[1])
    assert.equal(a ? cx > 200 : cx === 200, true)
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
    assert.equal(new Set(ids).size, ids.length)
    for (const [, ref] of svg.matchAll(/(?:href="|url\()#([^")]+)/g)) assert.ok(ids.includes(ref))
  }
})

test('Academy has the same six topics, four levels and answer keys in each locale', async () => {
  const { lessons, levels, ui } = await vite.ssrLoadModule('/src/academy/copy.ts')
  const { default: Academy } = await vite.ssrLoadModule('/src/academy/Academy.svelte')
  assert.deepEqual(levels, ['primary', 'middle', 'high-school', 'university'])
  for (const locale of ['tr', 'en', 'de']) {
    const body = render(Academy, { props: { locale, suspended: false, rows: false, changeLayout() {} } }).body
    assert.ok(body.includes(ui[locale].heading))
    assert.deepEqual(Object.keys(lessons[locale]), ['free-fall', 'simple-pendulum', 'projectile', 'spring', 'ramp', 'circle'])
    for (const [topic, data] of Object.entries(lessons[locale])) {
      assert.ok(body.includes('data-topic="' + topic + '"'))
      assert.deepEqual(Object.keys(data), levels)
      for (const [level, row] of Object.entries(data)) {
        const reference = lessons.en[topic][level]
        assert.equal(row.correct, reference.correct)
        assert.equal(row.choices.length, reference.choices.length)
        assert.ok(row.choices[row.correct] && row.intro.length && row.solution.length)
        assert.equal(row.task.length, 3)
        assert.deepEqual(row.equations, reference.equations)
        assert.equal(new Set(row.choices.map(option => option.label)).size, row.choices.length)
        assert.equal(new Set(row.choices.map(option => option.feedback)).size, row.choices.length)
        const options = row.choices.flatMap(option => [option.label, option.feedback])
        for (const line of [row.title, row.question, ...row.intro, ...options,
          ...row.task, row.observe, ...row.solution, ...row.equations, row.extra, row.extraAnswer]) {
          assert.ok(line.trim(), locale + ' / ' + topic + ' / ' + level)
        }
      }
    }
  }
})

test('Academy instructions quote the actual controls in each language', async () => {
  const { lessons, ui } = await vite.ssrLoadModule('/src/academy/copy.ts')
  const { messages } = await vite.ssrLoadModule('/src/text.ts')
  const { pendulumText } = await vite.ssrLoadModule('/src/pendulumText.ts')
  for (const [locale, topics] of Object.entries(lessons)) {
    const { text } = messages[locale]
    const swing = pendulumText[locale]
    const fall = topics['free-fall']
    const pendulum = topics['simple-pendulum']
    assert.ok(ui[locale].checkAnswer.trim())
    for (const [lesson, ...names] of [
      [fall.primary, text.play], [fall.middle, text.halfway, text.height],
      [fall['high-school'], text.velocity], [fall.university, text.halfway],
      [pendulum.primary, text.play, swing.period], [pendulum.middle, swing.crossing, swing.velocity],
      [pendulum['high-school'], swing.angle, swing.period], [pendulum.university, swing.crossing, swing.velocity],
    ]) {
      const instructions = lesson.task.join(' ')
      for (const name of names) {
        const quoted = locale === 'de' ? '„' + name + '“' : '“' + name + '”'
        assert.ok(instructions.includes(quoted), locale + ' / ' + lesson.title + ' / ' + quoted)
      }
    }
  }
})

function academyNumber(locale) {
  return (x, places) => x.toFixed(places).replace('.', locale === 'en' ? '.' : ',').replace('-', '−')
}

test('Turkish lesson and guide instructions quote labels from the matching experiment', async () => {
  const { lessons } = await vite.ssrLoadModule('/src/academy/copy.ts')
  const { messages } = await vite.ssrLoadModule('/src/text.ts')
  const { pendulumText } = await vite.ssrLoadModule('/src/pendulumText.ts')
  const { motionText } = await vite.ssrLoadModule('/src/motion/text.ts')
  const { comparisonText } = await vite.ssrLoadModule('/src/comparison/copy.ts')
  const { guide } = await vite.ssrLoadModule('/src/guide.ts')
  const { lessons: pendulumGuide } = await vite.ssrLoadModule('/src/pendulumGuide.ts')
  const { text: t, tickLabel } = messages.tr
  const p = pendulumText.tr, m = motionText.tr, c = comparisonText.tr
  const common = [t.play, t.pause, t.reset, t.replay, '+' + tickLabel(0.1) + ' s']
  const labels = {
    'free-fall': [t.halfway, t.height, t.velocity],
    'simple-pendulum': [p.length, p.release, p.angle, p.velocity, p.crossing, p.period],
    projectile: [m.apex, m.range, m.horizontal, t.height, m.vertical],
    spring: [m.crossing, m.period, m.position, m.velocity],
    ramp: [m.half, m.distance, m.acceleration, t.speed],
    circle: [m.cw, m.ccw, m.quarter, m.x, m.y, m.radius, m.period, m.center, t.speed],
  }
  function check(name, copy, allowed) {
    const content = JSON.stringify(copy)
    const refs = [...content.matchAll(/“([^”]+)”/gu)]
    assert.equal(refs.length, content.match(/[“”]/gu).length / 2, name)
    for (const [, ref] of refs) assert.ok(allowed.includes(ref), name + ' / ' + ref)
  }
  for (const [topic, rows] of Object.entries(lessons.tr)) {
    check(topic, rows, [...common, ...labels[topic]])
  }
  const pairs = [[t.earth, t.moon], [t.earth, t.mars], [t.mars, t.moon]]
  check('drop guide', guide.tr, [...common, t.height, t.speed, t.halfway, guide.tr.back,
    c.compare, c.first, c.single, ...pairs.map(pair => pair.join(' – '))])
  check('pendulum guide', pendulumGuide.tr, [...common, ...labels['simple-pendulum'], p.restore])
})

test('Turkish spring examples distinguish signed velocity from speed at equilibrium', async () => {
  const { lessons } = await vite.ssrLoadModule('/src/academy/copy.ts')
  const { middle, university } = lessons.tr.spring
  const number = academyNumber('tr')
  // Energy at equilibrium gives speed. Release from +A fixes the first direction.
  const omega = Math.sqrt(10 / 1)
  for (const amplitude of [0.1, 0.2]) {
    assert.ok(middle.solution.join(' ').includes(number(-amplitude * omega, 3) + ' m/s'))
  }
  assert.ok(university.extraAnswer.includes('+' + number(0.2 * omega, 3) + ' m/s'))
  assert.ok(university.extra.includes(number(3 * Math.PI / (2 * omega), 3) + ' s'))
})

test('Academy answers distinguish remaining height, signed velocity and elapsed time', async () => {
  const { lessons } = await vite.ssrLoadModule('/src/academy/copy.ts')
  // Release from rest. Compare the displayed precision, with upward positive.
  const time = (height, g) => Math.sqrt(2 * height / g)
  for (const [locale, topics] of Object.entries(lessons)) {
    const fall = topics['free-fall']
    const number = academyNumber(locale)
    const halfHeight = height => height * (1 - 0.5 ** 2)
    assert.equal(fall.middle.choices[fall.middle.correct].label, halfHeight(40) + ' m')
    assert.ok(fall.middle.extraAnswer.includes(halfHeight(20) + ' m'))
    const high = fall['high-school'].solution.join(' ')
    for (const h of [10, 40]) {
      assert.ok(high.includes(number(time(h, 9.81), 3) + ' s'))
      assert.ok(high.includes(number(-Math.sqrt(2 * 9.81 * h), 2) + ' m/s'))
    }
    const normalized = fall.university.solution.join(' ')
    for (const g of [9.81, 1.62, 3.71]) {
      assert.ok(normalized.includes(number(time(40, g) / 2, 3) + ' s'))
    }
    assert.ok(fall.university.extraAnswer.includes(number(40 * (1 - 0.25 ** 2), 1) + ' m'))
  }
})

test('Academy crossings use signed angular velocity and finite-amplitude reference periods', async () => {
  const { lessons } = await vite.ssrLoadModule('/src/academy/copy.ts')
  // Independent 1 m reference periods from validation/pendulum_reference.py.
  const period30 = [2.04098988951913, 5.02247576441255]
  const crossing = (g, degrees) => -2 * Math.sqrt(g) * Math.sin(degrees * Math.PI / 360)
  for (const [locale, topics] of Object.entries(lessons)) {
    const swing = topics['simple-pendulum']
    const number = academyNumber(locale)
    const middle = swing.middle.solution.join(' ')
    for (const [index, g] of [9.81, 1.62].entries()) {
      assert.ok(middle.includes(number(period30[index] / 4, 3) + ' s'))
      assert.ok(middle.includes(number(crossing(g, 30), 4) + ' rad/s'))
    }
    const high = swing['high-school'].solution.join(' ')
    const smallAngle = 2 * Math.PI / Math.sqrt(9.81)
    assert.ok(swing['high-school'].observe.includes(number(smallAngle, 3) + ' s'))
    for (const period of [2.00989262729860, 2.15287466688052]) {
      assert.ok(high.includes(number(period - smallAngle, 3) + ' s'))
      assert.ok(high.includes(number(period, 3) + ' s'))
    }
    const signed = swing.university.solution.join(' ')
    const left = signed.indexOf(number(crossing(9.81, 60), 4) + ' rad/s')
    const right = signed.indexOf('+' + number(crossing(9.81, -60), 4) + ' rad/s')
    assert.ok(left >= 0 && right > left, locale)
  }
})

test('appearance storage is optional and excludes answers, measurements and other app keys', async () => {
  const { readAppearance, persist } = await vite.ssrLoadModule('/src/academy/preferences.ts')
  const store = new Map([['unrelated', 'preserve']])
  const browser = { localStorage: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key),
  } }
  assert.equal(readAppearance(browser).remember, false)
  store.set('openfizika.locale.v1', 'de')
  assert.equal(readAppearance(browser).remember, true)
  assert.equal(store.size, 2)
  assert.ok(persist(browser, { locale: 'tr', mode: 'gallery', rows: true, dark: true, board: false, answer: 42, result: 3 }))
  assert.deepEqual(readAppearance(browser), { rows: true, dark: true, board: false, remember: true })
  assert.equal(store.get('openfizika.locale.v1'), 'tr')
  assert.equal(store.get('openfizika.homeView.v1'), 'gallery')
  assert.deepEqual(JSON.parse(store.get('openfizika.appearance.v1')), { rows: true, dark: true, board: false })
  assert.ok(persist(browser, null))
  assert.deepEqual([...store], [['unrelated', 'preserve']])
  const denied = { get localStorage() { throw new Error('denied') } }
  assert.equal(readAppearance(denied).remember, false)
  assert.equal(persist(denied, null), false)
})

const motion = await vite.ssrLoadModule('/src/motion/model.ts')
const tables = JSON.parse((await vite.ssrLoadModule('/src/data/motion.json?raw')).default)

test('motion tables cover the control grid and reject broken openings', () => {
  for (const [kind,count] of [['projectile',234],['spring',384]]) {
    const keys = Object.keys(tables[kind].scales)
    assert.equal(keys.length,count)
    for (const key of keys) {
      const [a,b,c] = key.split('-')
      const spec = kind === 'projectile' ? {kind,speed:+a,angle:+b,location:c}
        : {kind,grams:+a,stiffness:+b,cm:+c}
      const data = motion.checkOpening(motion.fromTable(spec,tables),spec)
      assert.ok(!data.frame.playing && !data.frame.contact)
      assert.equal(data.trajectory.length,kind === 'spring' ? 2561 : 513)
      const mid = data.trajectory[kind === 'projectile' ? 256 : 64]
      if (kind === 'projectile') {
        assert.ok(mid.y_m > 0 && mid.vy_m_s === 0 && mid.vx_m_s > 0)
        assert.ok(data.trajectory.at(-1).vy_m_s < 0)
      } else {
        const period = 2*Math.PI*Math.sqrt(+a/1000/+b)
        assert.ok(Math.abs(data.frame.sample.duration_s - 10*period) < 3e-10)
        assert.ok(Math.abs(mid.time_s - period/4) < 1e-10)
        assert.ok(mid.x_m === 0 && mid.vx_m_s < 0)
        assert.equal(data.trajectory.at(-1).x_m,+c/100)
        const duration = data.frame.sample.duration_s
        assert.equal(data.trajectory.at(-1).time_s,duration)
        const first = motion.previewFrame(data.trajectory,data.frame,{type:'seek',time_s:duration/40},0,kind)
        assert.ok(first.sample.x_m === 0 && first.sample.vx_m_s < 0 && !first.contact)
        for (let cycle=0; cycle<10; cycle++) {
          const crossing = data.trajectory[cycle*256+64]
          assert.ok(Math.abs(crossing.time_s-(cycle+.25)*period)<1e-9)
          assert.ok(crossing.x_m === 0 && crossing.vx_m_s < 0)
        }
      }
    }
    const spec = motion.defaults[kind]
    const bad = motion.fromTable(spec,tables)
    bad.trajectory[50].x_m = NaN
    assert.throws(() => motion.checkOpening(bad,spec))
  }
})

test('crossings, end of playback, stale commands and replay', () => {
  for (const kind of ['projectile','spring']) {
    const spec = motion.defaults[kind]
    const data = motion.fromTable(spec,tables)
    let f = data.frame
    const end = f.sample.duration_s
    const apply = (action,dt=0) => {
      const next = motion.previewFrame(data.trajectory,f,action,dt,kind)
      motion.checkFrame(next,end,kind,f,action)
      assert.throws(() => motion.checkFrame({...next,version:f.version},end,kind,f,action))
      f = next
    }
    apply({type:'seek',time_s:end/(kind === 'projectile' ? 2 : 40)})
    assert.equal(f.playing,false)
    if (kind === 'projectile') assert.equal(f.sample.vy_m_s,0)
    else assert.ok(f.sample.vx_m_s < 0 && f.sample.x_m === 0)
    apply({type:'play'})
    apply({type:'rate',rate:.25},.1)
    const t = f.sample.time_s
    apply({type:'pause'},.4)
    assert.ok(Math.abs(f.sample.time_s-t-.1) < 1e-12)
    apply({type:'seek',time_s:end-.01})
    apply({type:'step'})
    assert.equal(f.sample.time_s,end)
    assert.equal(f.contact,kind === 'projectile')
    apply({type:'tick'})
    assert.ok(!f.contact && !f.playing)
    apply({type:'replay'})
    assert.ok(f.playing && f.sample.time_s === 0)
  }
})

test('spring playback crosses the old endpoint and stops after exactly ten cycles', () => {
  const spec = motion.defaults.spring
  const {frame,trajectory} = motion.fromTable(spec,tables)
  const period = 2*Math.PI/Math.sqrt(10)
  const end = frame.sample.duration_s
  const play = motion.previewFrame(trajectory,frame,{type:'play'},0,'spring')
  const at = time => motion.previewFrame(trajectory,play,{type:'tick'},time,'spring')
  for (let cycle=0; cycle<10; cycle++) {
    const crossing = at((cycle+.25)*period)
    assert.ok(crossing.playing && !crossing.contact)
    assert.ok(Math.abs(crossing.sample.x_m) < .000031)
    assert.ok(Math.abs(crossing.sample.vx_m_s + .2*Math.sqrt(10)) < .00028)
  }
  assert.ok(at(end-.001).playing)
  for (const time of [end, end+.1]) {
    const stopped = at(time)
    assert.ok(!stopped.playing && !stopped.contact)
    assert.equal(stopped.sample.time_s,end)
    assert.equal(stopped.sample.x_m,.2)
    assert.equal(Math.abs(stopped.sample.vx_m_s),0)
  }
})

test('new Academy values match independent SI calculations in each locale', async () => {
  const { lessons } = await vite.ssrLoadModule('/src/academy/copy.ts')
  const { motionText } = await vite.ssrLoadModule('/src/motion/text.ts')
  for (const [locale,{projectile,spring}] of Object.entries(lessons)) {
    const fmt = academyNumber(locale)
    const t = motionText[locale]
    for (const [row,label] of [[projectile.primary,t.apex],[projectile.middle,t.range],
      [spring.middle,t.period],[spring.university,t.crossing]]) assert.ok(row.task.join(' ').includes(label))
    for (const g of [9.81,1.62]) assert.ok(projectile.middle.solution[0].includes(fmt(400/g,2)+' m'))
    for (const a of [Math.PI/6,Math.PI/3]) {
      const solution = projectile['high-school'].solution[0]
      assert.ok(solution.includes(fmt(400*Math.sin(2*a)/9.81,2)+' m'))
      assert.ok(solution.includes(fmt((20*Math.sin(a))**2/19.62,2)+' m'))
    }
    for (const m of [.5,2]) {
      assert.ok(spring['high-school'].solution[0].includes(fmt(2*Math.PI*Math.sqrt(m/10),3)+' s'))
    }
    assert.ok(spring.university.solution[0].includes(fmt(-.2*Math.sqrt(10),3)+' m/s'))
  }
})

function exerciseMotion(spec, timeFraction, shouldArrive) {
  const opening = motion.checkOpening(motion.fromTable(spec,tables),spec)
  let frame = opening.frame
  const end = frame.sample.duration_s
  const run = (action,dt=0) => {
    const next = motion.previewFrame(opening.trajectory,frame,action,dt,spec.kind)
    frame = motion.checkFrame(next,end,spec.kind,frame,action)
    return frame
  }
  const sample = run({type:'seek',time_s:end*timeFraction}).sample
  assert.ok(!frame.playing && !frame.contact)
  run({type:'play'})
  const stop = run({type:'tick'},end+1)
  assert.equal(stop.contact,shouldArrive)
  assert.ok(!stop.playing && stop.sample.time_s === end)
  assert.equal(run({type:'step'}).contact,false)
  assert.equal(run({type:'seek',time_s:end}).contact,false)
  return [sample,stop.sample]
}

test('inclined plane separates static equilibrium from a single finish on all ramps', () => {
  assert.equal(Object.keys(tables.ramp.scales).length,1001)
  for (let length=2;length<=12;length++) {
    for (let angle=0;angle<=60;angle+=5) {
      for (let tenths=0;tenths<=6;tenths++) {
        const moving = Math.tan(angle*Math.PI/180) > tenths/10
        const spec = {kind:'ramp',length,angle,tenths}
        const [half,end] = exerciseMotion(spec,.5,moving)
        assert.ok(Math.abs(half.x_m-(moving ? length/4 : 0)) < 1e-9)
        assert.equal(end.x_m,moving ? length : 0)
        assert.equal(end.acceleration_m_s2 > 0,moving)
        assert.equal(end.vx_m_s > 0,moving)
        if (!moving) assert.equal(end.duration_s,4)
      }
    }
  }
})

test('quarter turns preserve speed and centripetal acceleration in both directions', () => {
  assert.equal(Object.keys(tables.circle.scales).length,132)
  for (let radius_cm=50;radius_cm<=300;radius_cm+=50) {
    for (let period_ms=1000;period_ms<=6000;period_ms+=500) {
      for (const clockwise of [false,true]) {
        const spec = {kind:'circle',radius_cm,period_ms,clockwise}
        const [q,last] = exerciseMotion(spec,.125,false)
        const r = radius_cm/100, w = 2000*Math.PI/period_ms
        assert.equal(q.time_s,period_ms/4000)
        assert.equal(q.x_m,0)
        assert.equal(q.y_m,clockwise ? -r : r)
        assert.ok(Math.abs(q.vx_m_s+r*w)<1e-9)
        assert.ok(Math.abs(q.acceleration_m_s2-r*w*w)<1e-8)
        assert.equal(last.x_m,r)
        assert.ok(last.y_m === 0 && last.time_s === period_ms/500)
        assert.equal(last.vy_m_s < 0,clockwise)
      }
    }
  }
})

test('negative y is valid for circular motion only and an invalid acceleration is rejected', () => {
  for (const spec of Object.values(motion.defaults)) {
    const data = motion.fromTable(spec,tables)
    data.trajectory[50].y_m = -1
    if (spec.kind === 'circle') motion.checkOpening(data,spec)
    else assert.throws(() => motion.checkOpening(data,spec))
    for (const value of [-1,NaN,Infinity]) {
      const bad = motion.fromTable(spec,tables)
      bad.trajectory[50].acceleration_m_s2 = value
      assert.throws(() => motion.checkOpening(bad,spec))
    }
  }
})

test('incline and circular motion lessons use the measured SI values in every language', async () => {
  const { lessons } = await vite.ssrLoadModule('/src/academy/copy.ts')
  for (const [locale,{ramp,circle}] of Object.entries(lessons)) {
    const fmt = academyNumber(locale)
    assert.equal(ramp.middle.choices[ramp.middle.correct].label,'2 m')
    for (const mu of [0,.2]) {
      const a = 9.81*(1-mu*Math.sqrt(3))/2
      const text = ramp['high-school'].solution[0]
      assert.ok(text.includes(fmt(a,3)+' m/s²'))
      assert.ok(text.includes(fmt(Math.sqrt(16*a),3)+' m/s'))
    }
    for (const r of [1,2]) assert.ok(circle.middle.solution[0].includes(fmt(Math.PI*r/2,3)+' m/s'))
    for (const t of [4,2]) {
      assert.ok(circle['high-school'].solution[0].includes(fmt(8*Math.PI**2/t**2,3)+' m/s²'))
    }
  }
})

test('incline pivots on a stationary base at all thirteen angle settings', async () => {
  const { default: Incline } = await vite.ssrLoadModule('/src/motion/Incline.svelte')
  const point = (body,key) => {
    const tag = body.match(new RegExp('<g [^>]*data-ramp-'+key+'[^>]*>'))?.[0]
    assert.ok(tag,key)
    return tag.match(/translate\(([^)]+)\)/)[1].split(' ').map(Number)
  }
  for (const [width,height] of [[594,550],[360,240],[460,205]]) {
    let pivot, length
    for (let angle=0; angle<=60; angle+=5) {
      const props = {width,height,angle,progress:0,metres:8}
      const { body } = render(Incline,{props})
      const [x,y] = point(body,'pivot')
      const [u,v] = point(body,'block')
      pivot ??= [x,y]
      length ??= x-u
      assert.deepEqual([x,y],pivot)
      assert.ok(length>0)
      const radians = angle*Math.PI/180
      assert.ok(Math.abs((x-u)-length*Math.cos(radians))<1e-8)
      assert.ok(Math.abs((y-v)-length*Math.sin(radians))<1e-8)
    }
  }
})

test('two landscapes share a ruler and independent SVG references in each comparison', async () => {
  const { default: Pair } = await vite.ssrLoadModule('/src/comparison/DropPairScene.svelte')
  const { comparisonText } = await vite.ssrLoadModule('/src/comparison/copy.ts')
  const lane = (location, height_m) => ({ location, point: { height_m }, dots: [] })
  for (const [locale, labels] of Object.entries(comparisonText)) {
    assert.ok(guide[locale].where.try.includes(labels.compare))
    assert.ok(guide[locale].where.try.includes(labels.first))
    for (const [a, b] of [['earth', 'moon'], ['earth', 'mars'], ['mars', 'moon']]) {
      function centres(left, right) {
        const { body } = render(Pair, { props: {
          locale, start: 40, landscape: true, trail: false,
          left: lane(a, left), right: lane(b, right),
        } })
        const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
        assert.equal(new Set(ids).size, ids.length)
        for (const [, ref] of body.matchAll(/(?:href="|url\()#([^")]+)/g)) assert.ok(ids.includes(ref), ref)
        assert.ok(ids.includes(drawings[a]) && ids.includes(drawings[b]))
        return [...body.matchAll(/<circle [^>]*class="ball"[^>]* cy="([^"]+)"/g)].map(m => Number(m[1]))
      }
      const top = centres(40, 40)
      const bottom = centres(0, 0)
      assert.equal(top.length, 2)
      assert.equal(top[0], top[1])
      assert.equal(bottom[0], bottom[1])
      assert.ok(bottom[0] > top[0])
      assert.deepEqual(centres(0, 30), [bottom[0], top[1] + (bottom[1] - top[1]) / 4])
    }
  }
})

test('shortcuts leave dialogs, native controls, composition and modified keys alone', async () => {
  const { shortcut } = await vite.ssrLoadModule('/src/shortcuts.ts')
  const actions = { F1: 'help', F11: 'fullscreen', Escape: 'exit', ' ': 'toggle', ArrowRight: 'step', r: 'reset', R: 'reset' }
  for (const [key, action] of Object.entries(actions)) {
    assert.equal(shortcut({ key }, false, false), action)
    assert.equal(shortcut({ key }, true, false), undefined)
    assert.equal(shortcut({ key }, false, true), ['F1', 'F11', 'Escape'].includes(key) ? action : undefined)
    for (const flag of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey', 'defaultPrevented', 'isComposing']) {
      assert.equal(shortcut({ key, [flag]: true }, false, false), undefined)
    }
  }
  for (const key of ['Enter', 'Tab', 'ArrowLeft', 'Backspace', 'Home', 'End']) {
    assert.equal(shortcut({ key }, false, false), undefined)
  }
})

test('fullscreen is limited to querying and setting the main window', () => {
  const config = JSON.parse(readFileSync(new URL('../src-tauri/tauri.conf.json', import.meta.url), 'utf8'))
  const grant = config.app.security.capabilities.find(c => c.identifier === 'main-fullscreen')
  assert.deepEqual(grant.windows, ['main'])
  assert.deepEqual(grant.permissions.toSorted(), ['core:window:allow-is-fullscreen', 'core:window:allow-set-fullscreen'])
  assert.equal(grant.remote, undefined)
})

test('help identifies all six keys and localized playback controls', async () => {
  const { default: List } = await vite.ssrLoadModule('/src/ShortcutList.svelte')
  const { keys } = await vite.ssrLoadModule('/src/shortcuts.ts')
  for (const [locale, space] of Object.entries({ tr: 'Boşluk', en: 'Space', de: 'Leertaste' })) {
    const body = render(List, { props: { locale } }).body
    for (const label of [space, 'R', '→', 'F11', 'Esc', 'F1', keys[locale].hint, keys[locale].play]) {
      assert.ok(body.includes(label), locale + ' ' + label)
    }
    assert.equal(body.match(/<kbd\b/g)?.length, 6)
    assert.doesNotMatch(body, /undefined/)
  }
})

test('a lesson can remount with the same answer and explanation but a new level starts fresh', async () => {
  const { Study } = await vite.ssrLoadModule('/src/academy/study.svelte.ts')
  const { default: Academy } = await vite.ssrLoadModule('/src/academy/Academy.svelte')
  const study = new Study()
  study.visit('free-fall', 'primary')
  study.answer = 0
  study.step = 2
  study.solution = true
  const previous = study.lab
  previous.drop = { parameters: { height_m: 41, location: 'earth' }, time: 0.1 }
  const props = { locale: 'tr', suspended: false, study, rows: false, changeLayout() {} }
  for (const locale of ['tr', 'de']) {
    const body = render(Academy, { props: { ...props, locale } }).body
    assert.match(body, /ac-solution/)
    assert.equal(study.answer, 0)
    assert.equal(study.lab.drop.time, 0.1)
  }
  study.visit('free-fall', 'university')
  previous.second = true // A late teardown must not write into the next lesson.
  assert.deepEqual(study.lab, {})
  assert.equal(study.answer, undefined)
  assert.equal(study.step, 0)
  assert.equal(study.solution, false)
  assert.equal(new Study().topic, undefined)
})

test('About shows the packaged version, offline license and localized resources in both runtimes', async () => {
  const { default: About } = await vite.ssrLoadModule('/src/academy/About.svelte')
  const { ui } = await vite.ssrLoadModule('/src/academy/copy.ts')
  const { version } = JSON.parse(readFileSync(new URL('../src-tauri/tauri.conf.json', import.meta.url), 'utf8'))
  const repo = 'https://github.com/mucahit-kaya/OpenFizika'
  const docs = 'https://mucahit-kaya.github.io/OpenFizika/'
  for (const [locale, prefix] of [['tr', 'tr/'], ['en', ''], ['de', 'de/']]) {
    const t = ui[locale]
    const about = native => render(About, { props: { locale, native } }).body
    const web = about(false)
    const desktop = about(true)
    for (const body of [web, desktop]) {
      for (const label of [version, t.version, t.license, t.docs, t.downloads, t.source, t.propose,
        'Copyright (c) 2026 Mücahit Kaya', 'THE SOFTWARE IS PROVIDED', 'Made in Istanbul']) {
        assert.ok(body.includes(label), locale + ' lacks ' + label)
      }
      assert.doesNotMatch(body, /undefined/)
    }
    assert.ok(web.includes(t.browser) && !web.includes(t.native))
    assert.ok(desktop.includes(t.native) && !desktop.includes(t.browser))
    assert.doesNotMatch(desktop, /<a\b/)
    for (const href of [docs + prefix, repo + '/releases', repo, repo + '/issues/new']) {
      assert.ok(web.includes('href="' + href + '"'), href)
      assert.ok(desktop.includes('title="' + href + '"'), href)
    }
    assert.equal(web.match(/rel="noopener noreferrer"/g)?.length, 4)
    assert.equal(desktop.match(/<button\b/g)?.length, 4)
  }
})
