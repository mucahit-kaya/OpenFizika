import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

const local = path => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [svelte()],
  publicDir: false,
  build: { license: { fileName: 'THIRD-PARTY-NOTICES.md' } },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    fs: {
      strict: true,
      allow: ['index.html', 'src', 'node_modules', '../../LICENSE', '../../docs/design/openfizika-tokens.css'].map(local),
    },
    watch: { ignored: ['**/src-tauri/**'] },
  },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
