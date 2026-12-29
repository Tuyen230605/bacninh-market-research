import { Sequence } from 'remotion'
import { SubCard, type Card } from '../ui/Subs'
import { FPS, f, LINES, START, TOTAL } from './timeline'

/**
 * Subtitles come straight from the script: `|` ends a card, `*…*` is yellow. One card is one line, so over a page of the
 * product it stays inside the dark band under the picture. Very short pieces share a card.
 */
const WIDE = 54, SHORT = 1.2
interface Piece { words: { w: string; hot: boolean; t: number }[]; on: number; off: number }
const pieces = LINES.flatMap((l) => {
  let n = 0, hot = false
  const all = l.raw.split('|').map((part) => {
    const words = (part.match(/[^\s{}]*\{[^}]*\}[^\s]*|[^\s]+/g) ?? []).map((q) => {
      const shown = q.replace(/\{[^}]*\}/, '')
      if (shown.startsWith('*')) hot = true
      const out = { w: shown.replace(/\*/g, ''), hot, t: START[l.id] + l.words[Math.min(n, l.words.length - 1)][1] }
      if (/\*[^*\w]*$/.test(shown) && shown.lastIndexOf('*') > 0) hot = false
      n++
      return out
    })
    const last = l.words[Math.min(n - 1, l.words.length - 1)]
    return { words, on: words[0].t, off: START[l.id] + last[2] }
  })
  const out: Piece[] = []
  for (const p of all) {
    const q = out[out.length - 1], long = q ? q.words.concat(p.words).map((x) => x.w).join(' ').length : 99
    if (q && long <= WIDE && (q.off - q.on < SHORT || p.off - p.on < SHORT)) { q.words.push(...p.words); q.off = p.off } else out.push(p)
  }
  return out.map((p, i) => ({ ...p, id: l.id + (out.length > 1 ? '.' + (i + 1) : '') }))
})
let tail = 0
export const CARDS: Card[] = pieces.map((p, i) => {
  const text = p.words.map((x) => x.w).join(' '), next = pieces[i + 1], stop = next ? f(next.on - 0.1) - 2 : TOTAL - 30, start = p.on - 0.1, need = text.length / 15
  const to = Math.min(stop, f(Math.max(p.off + 0.4, start + 1.2, Math.min(p.off + 0.9, start + need))))
  const from = Math.max(i ? Math.min(f(start), tail + 2) : 0, f(start - Math.max(0, Math.min(0.2, need - (to / FPS - start)))))
  tail = to
  return {
    id: p.id, from, duration: to - from,
    text: p.words.map((x, j) => (x.hot && !p.words[j - 1]?.hot ? '*' : '') + x.w + (x.hot && !p.words[j + 1]?.hot ? '*' : '')).join(' '),
    times: p.words.map((x) => +(x.t - from / FPS).toFixed(3)),
  }
})
export const Subs: React.FC = () => <>{CARDS.map((c) => <Sequence key={c.id} name={c.text.replace(/\*/g, '')} from={c.from} durationInFrames={c.duration} layout="none"><SubCard {...c} /></Sequence>)}</>
