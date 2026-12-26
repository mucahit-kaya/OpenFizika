import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import katex from 'katex'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const desktop = path('../../../apps/desktop/src/')
const shots = path('../../../docs/screenshots/')

export default defineConfig({
  title: 'OpenFizika Wiki',
  base: '/OpenFizika/',
  lang: 'en',
  locales: {
    root: { label: 'English', lang: 'en' },
    tr: { label: 'Türkçe', lang: 'tr' },
    de: { label: 'Deutsch', lang: 'de' },
  },
  router: { prefetchLinks: false },
  head: [['link', { rel: 'icon', href: '/OpenFizika/atom.svg' }]],
  vite: {
    resolve: { alias: { '@desktop': desktop.slice(0, -1), '@shots': shots.slice(0, -1) } },
    server: {
      fs: { allow: [path('../../'), shots, desktop + 'data', desktop + 'pendulum.ts', desktop + 'locations.ts'] },
    },
  },
  markdown: {
    config(md) {
      // Typeset once at build time. Keep both the visual layout and accessible MathML.
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, i, ...args) => {
        if (tokens[i].info.trim() !== 'math') return fence(tokens, i, ...args)
        const formula = katex.renderToString(tokens[i].content, { displayMode: true, throwOnError: true })
        return '<div class="equation">' + formula + '</div>'
      }
    },
  },
})
