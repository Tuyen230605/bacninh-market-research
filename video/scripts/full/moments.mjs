// Writes the seconds at which the picture does something -> src/full/data/moments.json, for the music and the effects.  node scripts/full/moments.mjs
// The film stays the only place where these times are decided: this script bundles its own modules and reads them.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
const R = join(dirname(fileURLToPath(import.meta.url)), '../..'), dir = mkdtempSync(join(tmpdir(), 'moments-'))
const entry = `
export { OPEN } from './src/full/Open'; export { TITLE } from './src/full/Title'; export { HOP } from './src/full/Chapter'; export { TASTE } from './src/full/Extra'
export { BEHIND } from './src/full/Behind'; export { HONEST } from './src/full/Honest'; export { FINALE } from './src/full/Finale'; export { say } from './src/full/timeline'; export { PARTS } from './src/full/FullFilm'`
// Only the times are wanted: the 3D part of the film is replaced by an object that answers to everything with itself.
const stub = { name: 'stub', setup(b) {
  b.onResolve({ filter: /^three|\/gl\// }, (a) => ({ path: a.path, namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'const p = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === "__esModule" ? true : p, apply: () => p, construct: () => p, getPrototypeOf: () => p }); module.exports = p', loader: 'js' }))
} }
try {
  await build({ stdin: { contents: entry, resolveDir: R, loader: 'ts' }, bundle: true, plugins: [stub], platform: 'node', format: 'cjs', outfile: join(dir, 'm.cjs'), loader: { '.css': 'empty', '.ttf': 'empty', '.woff2': 'empty', '.json': 'json' }, jsx: 'automatic', logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' } })
  const m = (await import(pathToFileURL(join(dir, 'm.cjs')))).default, r = (v) => Array.isArray(v) ? v.map(r) : typeof v === 'object' && v ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, r(q)])) : typeof v === 'number' ? +v.toFixed(3) : v
  const dish = [['e6', 'Quan'], ['e6', 'Tranh'], ['e6', 'Nem'], ['e6', 'Bánh'], ['e7', 'Bánh'], ['e7', 'Rượu'], ['e7', 'Gà'], ['e7', 'Chè'], ['e8', 'Bánh'], ['e8', 'Vải'], ['e8', 'Mỳ'], ['e8', 'gốm']].map(([i, w]) => m.say(i, w))
  writeFileSync(join(R, 'src/full/data/moments.json'), JSON.stringify(r({ open: m.OPEN, title: m.TITLE, hop: m.HOP, taste: m.TASTE, cuts: [...dish, m.TASTE.wall], behind: m.BEHIND, honest: m.HONEST, finale: m.FINALE }), null, 1))
  console.log('mốc:', Object.keys(m.OPEN).length + Object.keys(m.TITLE).length + Object.keys(m.BEHIND).length + Object.keys(m.HONEST).length + Object.keys(m.FINALE).length + dish.length + 3)
} finally { rmSync(dir, { recursive: true, force: true }) }
