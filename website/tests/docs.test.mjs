import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { parse } from 'parse5'

const dist = 'docs/.vitepress/dist'
const root = new URL('http://localhost/OpenFizika/')
const read = file => readFileSync(dist + '/' + file, 'utf8')
const files = new Set(readdirSync(dist, { recursive: true }).map(name => name.replaceAll('\\', '/')))
const languages = ['en', 'tr', 'de']
const experiments = ['free-fall', 'simple-pendulum', 'projectile', 'spring', 'ramp', 'circle']
const slugs = ['index', 'install', 'usage', 'academy', 'linux', ...experiments, 'architecture', 'development', 'contributing']
const illustrations = {
  index: ['gallery'], usage: ['table', 'settings'], academy: ['topics', 'academy', 'lesson'],
  'free-fall': ['free-fall', 'comparison'],
}
const prefix = lang => lang === 'en' ? '' : lang + '/'
const file = (lang, slug) => prefix(lang) + slug + '.html'

function* elements(node) {
  if (node.tagName) yield node
  for (const child of node.childNodes ?? []) yield* elements(child)
}
const attr = (node, key) => node.attrs.find(a => a.name === key)?.value
const textContent = node => node.value ?? (node.childNodes ?? []).map(textContent).join('')
const pages = new Map([...files].filter(f => f.endsWith('.html')).map(f => [f, [...elements(parse(read(f)))]]))
const headings = nodes => nodes.filter(n => /^h[12]$/.test(n.tagName) && attr(n, 'id')).map(n => attr(n, 'id'))

test('fourteen static reference pages per language with matching section links', () => {
  const expected = languages.flatMap(lang => slugs.map(slug => file(lang, slug)))
  assert.deepEqual([...pages.keys()].filter(f => f !== '404.html').sort(), expected.sort())
  for (const lang of languages) {
    for (const slug of slugs) {
      const name = file(lang, slug)
      const nodes = pages.get(name)
      assert.equal(attr(nodes[0], 'lang'), lang, name)
      const ids = headings(nodes)
      assert.ok(ids.includes(slug) && ids.length >= 3, name)
      assert.deepEqual(ids, headings(pages.get(file('en', slug))), name)
      assert.match(read(name), /OpenFizika Docs/)
      const sidebar = nodes.find(n => attr(n, 'class')?.split(' ').includes('VPSidebar'))
      assert.ok(sidebar, name)
      for (const target of ['academy', ...experiments]) {
        const path = root.pathname + file(lang, target)
        assert.ok([...elements(sidebar)].some(n => attr(n, 'href') === path), name + ' → ' + path)
      }
    }
  }
})

test('each illustrated page uses the matching localized screenshots and alt text', () => {
  for (const lang of languages) {
    for (const slug of slugs) {
      const name = file(lang, slug)
      const article = pages.get(name).find(n => attr(n, 'class')?.split(' ').includes('vp-doc'))
      const images = [...elements(article)].filter(n => n.tagName === 'img')
      const expected = illustrations[slug] ?? (experiments.includes(slug) ? [slug] : [])
      assert.deepEqual(images.map(n => attr(n, 'src')), expected.map(id =>
        root.pathname + 'project/' + prefix(lang) + id + '.png'), name)
      for (const img of images) {
        assert.ok(attr(img, 'alt')?.trim(), name)
        const asset = attr(img, 'src').slice(root.pathname.length)
        const source = '../docs/screenshots/' + asset.slice('project/'.length)
        assert.ok(readFileSync(source).equals(readFileSync(dist + '/' + asset)), name)
      }
    }
  }
})

test('installation links and Linux help stay in the selected language', () => {
  const linksTo = (node, from, to) => node.tagName === 'a' &&
    new URL(attr(node, 'href'), new URL(from, root)).href === new URL(to, root).href
  const readme = readFileSync('../README.md', 'utf8')
  const releases = 'https://github.com/mucahit-kaya/OpenFizika/releases'
  assert.ok(readme.includes(releases) && readme.includes('.sha256'))
  for (const lang of languages) {
    const home = file(lang, 'index')
    const name = file(lang, 'install')
    const linux = file(lang, 'linux')
    const nodes = pages.get(name)
    assert.ok(readme.includes('https://mucahit-kaya.github.io/OpenFizika/' + name))
    for (const section of ['VPSidebar', 'VPNavBarMenu', 'vp-doc']) {
      const container = pages.get(home).find(n => attr(n, 'class')?.split(' ').includes(section))
      assert.ok(container && [...elements(container)].some(n => linksTo(n, home, name)), name + ' ' + section)
    }
    assert.ok(nodes.some(n => linksTo(n, name, releases)), name)
    for (const id of ['install', 'graphics']) {
      assert.ok(nodes.some(n => linksTo(n, name, linux + '#' + id)), name + ' ' + id)
    }
    assert.ok(pages.get(linux).some(n => linksTo(n, linux, name + '#linux')), linux)
  }
})

test('all seven package suffixes and the three verification commands are available in each language', () => {
  const commands = nodes => nodes.filter(n => n.tagName === 'pre').map(n => textContent(n).trim())
  const expected = commands(pages.get('install.html'))
  assert.equal(expected.length, 3)
  assert.ok(expected.includes('sha256sum --check OpenFizika*.sha256'))
  assert.ok(expected.includes('shasum -a 256 -c OpenFizika*.dmg.sha256'))
  assert.ok(expected.some(t => t.includes('Get-FileHash') && t.includes('SHA256') && t.includes('SHA-256 mismatch')))
  for (const lang of languages) {
    const name = file(lang, 'install')
    const nodes = pages.get(name)
    assert.deepEqual(headings(nodes), ['install', 'choose', 'verify', 'windows', 'macos', 'linux'], name)
    assert.deepEqual(commands(nodes), expected, name)
    const code = nodes.filter(n => n.tagName === 'code').map(textContent)
    for (const suffix of ['_amd64.deb', '_arm64.deb', '.x86_64.rpm', '.aarch64.rpm',
      '_x64-setup.exe', '_arm64-setup.exe', '_universal.dmg', '.sha256', 'OK']) {
      assert.ok(code.includes(suffix), name + ' ' + suffix)
    }
  }
})

test('links, fragments, stylesheets and assets resolve under the project prefix', () => {
  const ids = new Map([...pages].map(([name, nodes]) => [name, new Set(nodes.map(n => attr(n, 'id')).filter(Boolean))]))
  function check(name, ref, link = false) {
    if (ref.startsWith('data:')) return
    const url = new URL(ref, new URL(name, root))
    if (link && url.protocol === 'https:') return
    const context = name + ' → ' + ref.slice(0, 100)
    assert.equal(url.origin, root.origin, context)
    assert.ok(url.pathname.startsWith(root.pathname), context)
    let target = decodeURIComponent(url.pathname.slice(root.pathname.length))
    if (!target || target.endsWith('/')) target += 'index.html'
    assert.ok(files.has(target), context)
    if (url.hash) assert.ok(ids.get(target)?.has(decodeURIComponent(url.hash.slice(1))), context)
  }
  for (const [name, nodes] of pages) {
    for (const n of nodes) {
      for (const key of ['src', 'href', 'poster']) {
        const value = attr(n, key)
        if (value) check(name, value, n.tagName === 'a')
      }
    }
  }
  for (const name of files) {
    if (!name.endsWith('.css')) continue
    for (const [, ref] of read(name).matchAll(/url\(["']?([^"')]+)["']?\)/g)) check(name, ref)
  }
})

test('only local documentation assets ship, without simulation inputs or player controls', () => {
  assert.ok(readFileSync('../apps/desktop/src-tauri/icons/icon.png').equals(readFileSync(dist + '/project/icon.png')))
  for (const entry of ['config.mts', 'theme/index.ts']) {
    assert.doesNotMatch(readFileSync('docs/.vitepress/' + entry, 'utf8'), /@desktop|apps\/desktop|preview\.ts|@tauri-apps/)
  }
  const notices = read('project/notices.txt')
  for (const credit of ['Lucide', 'Khan Academy', 'vitepress', 'Simple Icons']) assert.ok(notices.includes(credit))
  for (const name of files) {
    assert.doesNotMatch(name, /earth-40m|pendulum\.json|\.csv$|\/(primary|middle|high-school|university)\.html/)
    if (/\.(html|js)$/.test(name)) {
      const output = read(name)
      // A documented validation command names the CSV. Detect embedded data by its fields.
      assert.ok(!/__TAURI_INTERNALS__|time_s,height_m,velocity_m_s|period_s.{0,50}samples/.test(output), name)
    }
  }
  for (const [name, nodes] of pages) {
    assert.ok(!nodes.some(n => n.tagName === 'iframe' || attr(n, 'type') === 'range'), name)
  }
})

test('accessible equations and independently rounded SI checks in all languages', () => {
  const g = 9.81
  const halfTime = Math.sqrt(2 * 40 / g) / 2
  // Finite-amplitude period benchmark for 1 m and +30° from the independent reference.
  const period = 2.04098988951913
  const crossingVelocity = -2 * Math.sqrt(g) * Math.sin(Math.PI / 12)
  for (const lang of languages) {
    function check(slug, count, readings) {
      const name = file(lang, slug)
      const nodes = pages.get(name)
      assert.equal(nodes.filter(n => n.tagName === 'math').length, count, name)
      assert.equal(nodes.filter(n => attr(n, 'encoding') === 'application/x-tex').length, count, name)
      for (const [value, digits, unit] of readings) {
        const displayed = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value
        const number = displayed.toFixed(digits).replace('-', '−').replace('.', lang === 'en' ? '.' : ',')
        const expected = number + ' ' + unit
        assert.ok(read(name).includes('>' + expected + '<'), name + ' expected ' + expected)
      }
    }
    const flight = 2 * halfTime
    check('free-fall', 2, [
      [halfTime, 3, 's'], [40 - g * halfTime ** 2 / 2, 2, 'm'], [-g * halfTime, 2, 'm/s'],
      [flight, 3, 's'], [40 - 1.62 * flight ** 2 / 2, 2, 'm'], [Math.sqrt(80 / 1.62), 3, 's'],
    ])
    check('simple-pendulum', 3, [[period / 4, 3, 's'], [crossingVelocity, 4, 'rad/s']])
    const component = 20 / Math.sqrt(2)
    const apex = component / g
    check('projectile', 2, [
      [apex, 3, 's'], [component ** 2 / (2 * g), 2, 'm'], [component - g * apex, 3, 'm/s'],
      [component, 2, 'm/s'], [400 * Math.sin(Math.PI / 3) / g, 2, 'm'],
    ])
    const omega = Math.sqrt(10 / 1)
    check('spring', 2, [
      [Math.PI / (2 * omega), 3, 's'], [0, 3, 'm'], [-0.2 * omega, 3, 'm/s'], [2 * Math.PI / omega, 3, 's'],
    ])
    const slope = g * Math.sin(Math.PI / 6)
    const midway = Math.sqrt(2 * 8 / slope) / 2
    check('ramp', 2, [[slope, 3, 'm/s²'], [midway, 3, 's'], [slope * midway ** 2 / 2, 3, 'm']])
    const speed = 2 * Math.PI * 2 / 4
    check('circle', 2, [
      [4 / 4, 3, 's'], [0, 3, 'm'], [2, 3, 'm'], [-2, 3, 'm'], [speed, 3, 'm/s'], [speed ** 2 / 2, 3, 'm/s²'],
    ])
  }
})
