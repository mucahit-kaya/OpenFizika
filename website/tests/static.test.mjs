import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'parse5'

const dist = 'docs/.vitepress/dist'
const base = '/OpenFizika/'
const origin = 'http://localhost'
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => entry.parentPath.slice(dist.length + 1) + '/' + entry.name)
  .map(file => file.replace(/^\//, ''))
const read = file => readFileSync(dist + '/' + file, 'utf8')
function* elements(node) {
  if (node.tagName) yield node
  for (const child of node.childNodes ?? []) yield* elements(child)
}
const attr = (node, name) => node.attrs.find(a => a.name === name)?.value
const pages = new Map(files.filter(f => f.endsWith('.html')).map(f => [f, [...elements(parse(read(f)))]]))
const has = (nodes, tag) => nodes.some(el => el.tagName === tag)
const levels = ['primary', 'middle', 'high-school', 'university']
const experiments = ['free-fall', 'simple-pendulum']

test('all locale routes have static prose, level parity, math and local illustrations', () => {
  for (const lang of ['en', 'tr', 'de']) {
    const prefix = lang === 'en' ? '' : lang + '/'
    for (const name of ['index', 'glossary', 'teachers', 'formulas', 'app', 'technical']) {
      const file = prefix + name + '.html'
      const nodes = pages.get(file)
      assert.ok(nodes, file)
      assert.equal(attr(nodes[0], 'lang'), lang, file)
      assert.equal(nodes.filter(n => n.tagName === 'h1').length, 1, file)
      if (name === 'app') assert.equal(nodes.filter(n => n.tagName === 'img' && attr(n, 'alt')).length, 4)
      if (name === 'formulas') assert.equal(nodes.filter(n => n.tagName === 'math').length, 5)
    }
    for (const experiment of experiments) {
      const questions = new Set()
      for (const level of levels) {
        const file = prefix + experiment + '/' + level + '.html'
        const nodes = pages.get(file)
        assert.ok(nodes, file)
        assert.equal(attr(nodes[0], 'lang'), lang, file)
        const question = attr(nodes.find(n => attr(n, 'name') === 'description'), 'content')
        assert.ok(question, file)
        questions.add(question)
        assert.ok(has(nodes, 'details') && has(nodes, 'summary'), file)
        assert.ok(nodes.filter(n => n.tagName === 'p').length >= 5, file)
        assert.ok(nodes.filter(n => attr(n, 'type') === 'radio').length >= 2, file)
        if (level !== 'primary') assert.ok(has(nodes, 'math'), file)
        for (const tab of levels) {
          const href = base + prefix + experiment + '/' + tab + '.html'
          assert.ok(nodes.some(n => attr(n, 'href') === href), href)
        }
      }
      assert.equal(questions.size, 4)
    }
  }
})

test('links, fragments, asset URLs and fonts resolve within the project base', () => {
  const anchors = new Map()
  for (const [file, nodes] of pages) {
    const ids = nodes.map(n => attr(n, 'id')).filter(Boolean)
    assert.equal(new Set(ids).size, ids.length, file)
    anchors.set(file, new Set(ids))
  }
  function check(file, target, externalLink = false) {
    if (target.startsWith('data:')) return
    const url = new URL(target, origin + base + file)
    const context = file + ' → ' + target.slice(0, 130)
    if (externalLink && url.protocol === 'https:') return
    assert.equal(url.origin, origin, context)
    assert.ok(url.pathname.startsWith(base), context)
    let name = decodeURIComponent(url.pathname.slice(base.length))
    if (!name || name.endsWith('/')) name += 'index.html'
    assert.ok(files.includes(name), context)
    if (url.hash) assert.ok(anchors.get(name)?.has(decodeURIComponent(url.hash.slice(1))), context)
  }
  for (const [file, nodes] of pages) {
    for (const el of nodes) {
      for (const key of ['src', 'href']) {
        const target = attr(el, key)
        if (target) check(file, target, el.tagName === 'a')
      }
    }
  }
  for (const file of files.filter(f => f.endsWith('.css'))) {
    for (const [, target] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g)) check(file, target)
  }
  for (const art of ['card0', 'card1', 'city', 'shore', 'sky0', 'sky1', 'sky2']) {
    const svg = read('art/' + art + '.svg')
    assert.doesNotMatch(svg, /<script|<foreignObject|href="https?:|onload=/i)
  }
  assert.match(read('NOTICES.txt'), /SIL OPEN FONT LICENSE/)
})
