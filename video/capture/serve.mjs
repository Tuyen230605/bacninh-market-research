// The user's app, served read-only from its own source with a few hooks for recording. Nothing in the project is written.
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { API, F, S } from './paths.mjs'
const r = createRequire(F + '/package.json')
const load = async (n) => import(pathToFileURL(r.resolve(n)).href)
const { createServer } = await load('vite'); const react = (await load('@vitejs/plugin-react')).default
const film = { name: 'film', enforce: 'pre', transform(code, id) {
  const f = id.split('?')[0]; if (!f.startsWith(F + '/src/')) return
  const n = f.slice(F.length + 5); let c = code
  c = c.replace(/Math\.min\(1\.(?:75|5), devicePixelRatio \|\| 1\)/g, '((window as any).__fxdpr || devicePixelRatio || 1)')
  if (n === 'map/GLMapAdapter.ts') c = c.replace('this.popup = new GL.Popup(', ';(window as any).__map = this.map; this.popup = new GL.Popup(')
  if (n === 'map/TourScene.ts') c = c.replace('this.map = map\n', 'this.map = map; (window as any).__scene = this\n')
  if (n === 'stage/stack.ts') c = c.replace('this.model = model\n', 'this.model = model; (window as any).__stack = this\n')
  if (c !== code) { console.log('hook', n); return { code: c, map: null } }
} }
const s = await createServer({ root: F, configFile: false, cacheDir: S + '/cap/cache', envDir: S + '/cap/env', plugins: [film, react()], logLevel: 'warn',
  server: { port: 5210, strictPort: true, host: '127.0.0.1', proxy: { '/api': API }, hmr: false, watch: null } })
await s.listen(); console.log('ready 5210')
