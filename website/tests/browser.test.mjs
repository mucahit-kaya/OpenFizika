import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { chromium } from 'playwright'

// Serve real files only. A fallback to index.html would mask broken deep links.
const root = '/OpenFizika/'
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain',
}
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  const file = pathname.endsWith('/') ? pathname + 'index.html' : pathname
  if (file.startsWith(root)) {
    try {
      const data = await readFile('docs/.vitepress/dist/' + file.slice(root.length))
      return res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(data)
    } catch { /* Missing output is a test failure. */ }
  }
  res.writeHead(404).end()
})
let browser, base
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  base = 'http://127.0.0.1:' + server.address().port + root
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  server.close()
})

async function open(t, path, mobile = false) {
  const errors = []
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 850 },
    hasTouch: mobile, reducedMotion: 'reduce', colorScheme: mobile ? 'dark' : 'light',
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)) })
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url.startsWith(base)) return route.continue()
    errors.push('Outside project base: ' + url.slice(0, 120))
    return route.abort()
  })
  await page.goto(base + path)
  await page.waitForFunction(() => Boolean(document.querySelector('#app')?.__vue_app__))
  return page
}

async function layout(page) {
  const issues = await page.evaluate(async () => {
    await document.fonts.ready
    const problems = []
    if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal overflow')
    for (const el of document.querySelectorAll('button, select, input[type=range], .prediction label, .levels a, .quick a')) {
      const r = el.getBoundingClientRect()
      if (r.width && (r.width < 46 || r.height < 46 || r.right > innerWidth || r.left < 0))
        problems.push(el.className || el.textContent.trim().slice(0, 40))
    }
    return problems
  })
  assert.deepEqual(issues, [])
}

const snapshot = page => page.locator('.metrics').evaluate(el => ({
  time: Number(el.dataset.time), position: Number(el.dataset.value),
  velocity: Number(el.dataset.velocity), text: el.innerText,
  cursor: Number(document.querySelector('.cursor').getAttribute('x1')),
}))
async function datasets(page) {
  return page.evaluate(() => {
    const urls = performance.getEntriesByType('resource').map(e => e.name)
    return ['earth-40m', 'pendulum'].filter(name => urls.some(url => url.includes('/chunks/' + name + '.')))
  })
}
function near(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' vs ' + expected + ' ± ' + tolerance)
}
async function setRange(page, id, value) {
  await page.locator('#' + id).evaluate((el, n) => {
    el.value = n
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
  await page.waitForFunction(([id, n]) => document.getElementById(id).valueAsNumber === n, [id, value])
}

test('keyboard search, dark mode and language preserve the selected route and level', async t => {
  const page = await open(t, '')
  await layout(page)
  assert.ok(await page.locator('aside .guide a[href$="technical.html"]').isVisible())
  assert.equal(await page.locator('.workspace').count(), 0)
  assert.deepEqual(await datasets(page), [])
  await page.locator('.picker button').nth(1).focus()
  await page.keyboard.press('Space')
  await page.locator('.languages select').selectOption('tr')
  await page.waitForURL(base + 'tr/?level=middle')
  await page.reload()
  await page.waitForSelector('.picker button:nth-child(2)[aria-pressed=true]')
  await page.locator('.card').first().click()
  await page.waitForSelector('.metrics')
  assert.equal(page.url(), base + 'tr/free-fall/middle.html')
  await page.locator('.languages select').selectOption('de')
  await page.waitForURL(base + 'de/free-fall/middle.html')
  await page.waitForSelector('html[lang=de] .metrics')
  assert.equal(await page.locator('.levels [aria-current]').innerText(), 'Mittelstufe')
  await page.locator('.theme').click()
  await page.waitForSelector('html.dark')
  await page.keyboard.press('Control+k')
  const input = page.locator('.finder input')
  await input.fill('Fadenpendel')
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog.finder', { state: 'hidden' })
  await page.keyboard.press('Meta+k')
  await input.fill('Formelsammlung')
  const results = page.locator('.finder a')
  assert.ok(await results.count())
  assert.ok(await results.evaluateAll(links => links.every(l => l.pathname.startsWith('/OpenFizika/de/'))))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForURL(base + 'de/formulas.html')
  await page.waitForSelector('.katex')
  await page.goBack()
  await page.waitForSelector('.metrics')
  assert.equal(page.url(), base + 'de/free-fall/middle.html')
  await page.goForward()
  await page.waitForURL(base + 'de/formulas.html')
})

test('free fall prediction, retry, independent halfway height and stopped navigation', async t => {
  const page = await open(t, 'free-fall/middle.html')
  await page.waitForSelector('.metrics')
  assert.deepEqual(await datasets(page), ['earth-40m'])
  await layout(page)
  const answers = page.locator('.prediction label')
  const check = page.locator('.prediction button')
  const feedback = page.locator('.prediction [role=status]')
  await answers.first().click()
  await check.click()
  assert.match(await feedback.innerText(), /Not quite/)
  await check.click()
  assert.ok(await answers.first().locator('input').evaluate(input => input === document.activeElement))
  await answers.last().click()
  await check.click()
  assert.match(await feedback.innerText(), /Correct/)
  await page.locator('summary').click()
  assert.equal(await page.locator('details[open] math').count(), 1)
  for (const [world, g] of [['earth', 9.81], ['moon', 1.62], ['mars', 3.71]]) {
    await page.locator('[data-world=' + world + ']').click()
    await page.locator('.jump').click()
    const frame = await snapshot(page)
    const time = Math.sqrt(80 / g) / 2
    near(frame.time, time, 1e-9)
    // The local chord departs from the parabola by at most 0.00016 m.
    near(frame.position, 40 - g * time ** 2 / 2, 0.00016)
    near(frame.velocity, -g * time, 1e-8)
    near(frame.cursor, 238, 1e-7)
    assert.match(frame.text, /30\.00 m/)
    near(Number(await page.locator('.bob').getAttribute('cy')), 292 - 246 * 0.75, 0.002)
  }
  await setRange(page, 'height', 20)
  await page.locator('.jump').click()
  near((await snapshot(page)).position, 15, 0.00016)
  await page.locator('.reset').click()
  assert.equal((await snapshot(page)).time, 0)
  await page.locator('.play').click()
  await page.waitForFunction(() => Number(document.querySelector('.metrics').dataset.time) > 0)
  await page.locator('.play').click()
  const paused = await snapshot(page)
  await page.waitForTimeout(80)
  assert.deepEqual(await snapshot(page), paused)
  await page.locator('.timeline').press('Home')
  assert.equal((await snapshot(page)).time, 0)
  await page.locator('.play').click()
  await page.locator('.levels a').last().click()
  await page.waitForURL(base + 'free-fall/university.html')
  await page.waitForSelector('.levels a:last-child[aria-current=page]')
  await page.waitForSelector('.metrics')
  await page.waitForTimeout(100)
  assert.equal((await snapshot(page)).time, 0)
  assert.equal(await page.locator('.workspace').count(), 1)
})

test('touch pendulum, nonlinear landmarks, reversed velocity, small angles and equilibrium', async t => {
  const page = await open(t, 'tr/simple-pendulum/university.html', true)
  await page.waitForSelector('.metrics')
  assert.deepEqual(await datasets(page), ['pendulum'])
  assert.equal(await page.locator('html.dark .theme').getAttribute('aria-label'), 'Açık tema')
  await layout(page)
  await page.locator('.jump').tap()
  const first = await snapshot(page)
  // Independent finite-amplitude reference at 1 m and 30° on Earth.
  const omega = -2 * Math.sqrt(9.81) * Math.sin(Math.PI / 12)
  near(first.time, 2.04098988951913 / 4, 1e-9)
  near(first.position, 0, 3e-5)
  near(first.velocity, omega, 2e-4)
  near(first.cursor, 103, 1e-7)
  assert.equal(await page.locator('.time').innerText(), '0,510 s')
  assert.match(first.text, /−1,6213 rad\/s/)
  await page.locator('.chart select').selectOption({ index: 1 })
  assert.match(await page.locator('.chart svg').getAttribute('aria-label'), /rad\/s/)
  await setRange(page, 'angle', -30)
  await page.locator('.jump').tap()
  near((await snapshot(page)).velocity, -omega, 2e-4)
  await setRange(page, 'angle', 0)
  assert.ok(await page.locator('.jump').isDisabled())
  await page.locator('.timeline').press('End')
  const still = await snapshot(page)
  assert.match(still.text, /Dengede/)
  assert.equal(still.time, 5)
  assert.equal(still.velocity, 0)
  assert.equal(still.position, 0)
  await setRange(page, 'angle', 30)
  for (const [cm, period] of [[50, 1.44319779121216], [200, 2.88639558242432]]) {
    await setRange(page, 'length', cm)
    await page.locator('.jump').tap()
    near((await snapshot(page)).time * 4, period, 1e-9)
  }
  await setRange(page, 'length', 100)
  for (const [angle, period] of [[10, 2.00989262729860], [60, 2.15287466688052], [-60, 2.15287466688052]]) {
    await setRange(page, 'angle', angle)
    await page.locator('.jump').tap()
    near((await snapshot(page)).time * 4, period, 1e-9)
  }
  await page.locator('[data-world=moon]').tap()
  await setRange(page, 'length', 200)
  await page.locator('.jump').tap()
  near((await snapshot(page)).velocity, 0.9, 2e-4)
  await page.locator('.languages select').selectOption('de')
  await page.waitForURL(base + 'de/simple-pendulum/university.html')
  await page.waitForSelector('html[lang=de] .metrics')
  await page.locator('.theme').tap()
  await page.locator('summary').tap()
  await layout(page)
  await page.locator('.nav-open').tap()
  await page.locator('.drawer a[href$="/de/"]').tap()
  await page.waitForSelector('.picker')
  await layout(page)
  assert.equal(await page.locator('.mobile-docs a').count(), 2)
  await page.locator('.mobile-docs a').first().tap()
  await page.waitForSelector('article img, .article img')
  await layout(page)
})
