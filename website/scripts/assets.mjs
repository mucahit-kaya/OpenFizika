import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

// Keep the canonical screenshots and app icon in their original locations.
const target = 'docs/public/project'
await mkdir(target, { recursive: true })
for (const name of ['table', 'free-fall', 'simple-pendulum']) {
  await copyFile('../docs/screenshots/' + name + '.png', target + '/' + name + '.png')
}
await copyFile('../apps/desktop/src-tauri/icons/icon.png', target + '/icon.png')

const notices = [
  await readFile('../LICENSE', 'utf8'),
  await readFile('licenses/lucide.txt', 'utf8'),
  'GitHub icon · Simple Icons · CC0 1.0 · https://simpleicons.org/',
]
for (const name of ['vitepress', 'vue', '@vueuse/core', 'focus-trap', 'tabbable', 'mark.js', 'minisearch', 'katex']) {
  const license = name === 'minisearch' ? 'LICENSE.txt' : 'LICENSE'
  notices.push(name + '\n' + await readFile('node_modules/' + name + '/' + license, 'utf8'))
}
await writeFile(target + '/notices.txt', notices.join('\n\n'))
