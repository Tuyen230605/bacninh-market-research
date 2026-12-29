import { AbsoluteFill, Sequence } from 'remotion'
import { clamp, outExpo, ramp } from '../lib/ease'
import { f, FPS, HIT, PHRASES, START, TOTAL } from '../timeline'
import { TEXT, useT } from './type'

/**
 * The subtitles. One row is one card: the phrases it holds, each on its own line, and the words that carry the meaning in yellow.
 * `3b1[0:6]` is a part of a phrase, words 0 to 5: over a page of the product a card has one line only, so that it covers nothing.
 * Times are never written here, they come from the narration.
 */
const PLAN: [string[], string][] = [
  [['1a1'], ''], [['1a2'], 'cửa hàng'], [['1b1'], 'Chín mươi chín'], [['1c1'], 'Hai buổi'], [['1d1'], 'đi đâu trước'],
  [['2a1'], 'đông người'], [['2a2'], 'tiện đường'], [['2a3'], 'kín đối thủ'], [['2b1', '2b2'], 'từng mảnh|chẳng mảnh nào'], [['2c1'], 'xếp tất cả lên nhau'],
  [['3a1'], 'Bắc Ninh Market Research'], [['3b1[0:6]'], ''], [['3b1[6:]'], 'nơi khảo sát đầu tiên'], [['3c1', '3c2[0:2]'], 'Sáu lớp dữ liệu'], [['3c2[2:]'], 'trên trình duyệt'], [['3d1', '3d2'], ''],
  [['4a1'], 'con người'], [['4a2', '4a3'], 'gần một trăm lần'], [['4b1'], 'lối đi'], [['4b2', '4b3'], 'hai mươi chín nghìn cây số|trong ngõ'],
  [['4c1', '4c2', '4c3'], 'Chợ|trường học|ngân hàng|quán ăn'], [['4c4', '4c5'], 'Gần bốn nghìn điểm'], [['4d1', '4d2'], 'khu công nghiệp|tan ca'],
  [['5a1'], 'cầm lái'], [['5b1'], 'đông khách'], [['5b2'], 'ngại cạnh tranh'], [['5b3'], 'đổi ngay'], [['5c1'], 'bốn kịch bản'], [['5c2'], 'Phương Liễu'], [['5d1'], ''], [['5d2'], 'một cây số'],
  [['5e1'], 'hai mươi hai đối thủ'], [['5e2'], 'mới có bảy'],
  [['6a1'], 'không đoán doanh thu'], [['6b1'], ''], [['6b2'], 'nói thẳng là thiếu'], [['6b3'], 'ghi rõ nguồn'], [['6c1[0:4]'], ''], [['6c1[4:]', '6c2'], 'đi đâu|hỏi gì'],
  [['7a1'], ''], [['7a2'], ''], [['7b1'], 'Nem Bùi'], [['7b2'], 'Bánh phu thê'], [['7b3'], 'Vải thiều Lục Ngạn'], [['7b4'], 'Tranh Đông Hồ'], [['7c1'], 'Mười hai đặc sản'], [['7c2'], ''],
  [['8a1'], 'đi đâu trước'], [['8a2'], 'Phương Liễu'], [['8a3'], 'Kinh Bắc'], [['8b1', '8b2'], 'bắt đầu từ đây'],
]
/** Phrases that belong on one line together. */
const JOIN = new Set(['4c1+4c2', '4c2+4c3', '3d1+3d2', '3c1+3c2[0:2]', '6c1[4:]+6c2'])
/** Long phrases get a second line where a speaker would take breath. */
const BREAK: Record<string, number> = { '6a1': 4, '8a3': 4 }
/** Cards that have to be gone before the picture under them is pushed away. */
const UNTIL: Record<string, number> = { '6a1': HIT.gap - 0.16, '6b2': HIT.source - 0.2, '6b3': HIT.field - 0.12 }
/** One card, as the film and the workbench both use it: frames of the film, the text with its *key words*, and the second at which each word is spoken. */
export interface Card { id: string; from: number; duration: number; text: string; times: number[] }

const phrase = new Map(PHRASES.map((p) => [p.id, p]))
/** A phrase, or a part of one, with the second of the film for each word and for its two ends. */
const piece = (token: string) => {
  const [, id, a, b] = /^(\w+)(?:\[(\d*):(\d*)\])?$/.exec(token)!, p = phrase.get(id)!, all = p.text.split(' '), i = +(a || 0), j = b ? +b : all.length
  const when = (n: number) => START[id] + p.words[Math.min(n, p.words.length - 1)][1]
  return { words: all.slice(i, j).map((w, n) => ({ w, t: when(i + n) })), on: i ? when(i) : START[id] + p.on, off: j < all.length ? when(j) - 0.02 : START[id] + p.off }
}
const at = (token: string) => piece(token).on, end = (token: string) => piece(token).off
const bare = (s: string) => s.toLowerCase().replace(/[.,?!…:]/g, '').trim()
let tail = 0
export const CARDS: Card[] = PLAN.map(([ids, keys], n) => {
  const lines: { w: string; t: number; hot: boolean }[][] = [[]]
  ids.forEach((id, i) => {
    if (i && !JOIN.has(ids[i - 1] + '+' + id)) lines.push([])
    piece(id).words.forEach(({ w, t }, j) => {
      if (BREAK[id] === j) lines.push([])
      lines[lines.length - 1].push({ w: w.replace('...', '…'), t, hot: false })
    })
  })
  for (const l of lines) for (const key of keys ? keys.split('|') : []) {
    const k = bare(key).split(' ')
    for (let i = 0; i + k.length <= l.length; i++) if (k.every((x, j) => bare(l[i + j].w) === x)) { for (let j = 0; j < k.length; j++) l[i + j].hot = true; break }
  }
  // On screen from just before the first word until a moment after the last one, two frames clear of the next card.
  // A dense card stays longer, and comes a little earlier, until it can be read at 15 characters a second.
  const next = PLAN[n + 1], last = end(ids[ids.length - 1]), stop = Math.min(next ? f(at(next[0][0]) - 0.1) - 2 : TOTAL, f(UNTIL[ids[0]] ?? 1e6))
  const start = at(ids[0]) - 0.1, need = lines.flat().map((q) => q.w).join(' ').length / 15
  const to = Math.min(stop, f(Math.max(last + 0.45, start + 1.2, Math.min(last + 0.9, start + need))))
  const free = n ? tail + 2 : 0, from = Math.max(Math.min(f(start), free), f(start - Math.max(0, Math.min(0.2, need - (to / FPS - start)))))
  tail = to
  return {
    id: ids.join('+'), from, duration: to - from,
    text: lines.map((l) => l.map((q, i) => (q.hot && !l[i - 1]?.hot ? '*' : '') + q.w + (q.hot && !l[i + 1]?.hot ? '*' : '')).join(' ')).join('\n'),
    times: lines.flat().map((q) => +(q.t - from / FPS).toFixed(3)),
  }
})
/** `*key words*` back into words. */
export const parse = (text: string) => { let hot = false; return text.split('\n').map((l) => l.split(' ').filter(Boolean).map((q) => { if (q.startsWith('*')) hot = true; const out = { w: q.replace(/\*/g, ''), hot }; if (q.length > 1 && q.endsWith('*')) hot = false; return out })) }

export const SUB_LOOK = { size: 56, color: '#ffffff', accent: '#ffcb4d', plate: '#092123', strength: 0.84, bottom: 72 }
export interface SubProps extends Partial<typeof SUB_LOOK> { text?: string; times?: number[]; /** frames on screen */ duration?: number }
export const SubCard: React.FC<SubProps> = ({ text = '', times = [], duration = 60, ...look }) => {
  const { size, color, accent, plate, strength, bottom } = { ...SUB_LOOK, ...look }
  const T = useT(), to = duration / FPS, a = outExpo(ramp(T, 0, 0.28)), b = clamp((T - (to - 0.1)) / 0.1), lines = parse(text), count = lines.flat().length
  // A text that was changed by hand has other words than the voice: they take the times in proportion.
  const when = (n: number) => times.length === 0 ? 0 : times.length === count ? times[n] : times[Math.min(times.length - 1, Math.floor((n / count) * times.length))]
  let n = 0
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottom }}>
      <div style={{ background: `color-mix(in srgb, ${plate} ${Math.round(strength * 100)}%, transparent)`, borderRadius: size * 0.357, padding: `${size * 0.232}px ${size * 0.607}px ${size * 0.304}px`, textAlign: 'center', opacity: Math.min(1, a * 1.6) * (1 - b), transform: `translateY(${(1 - a) * 14}px)`, fontFamily: TEXT, fontWeight: 700, fontSize: size, lineHeight: 1.24, letterSpacing: '-0.012em', color, whiteSpace: 'nowrap', boxShadow: '0 10px 40px rgba(3,16,17,.28)' }}>
        {lines.map((l, i) => (
          <div key={i}>
            {l.map((w, j) => {
              // Words wait at two thirds of their light and take full light when they are spoken.
              const k = clamp((T - when(n++) + 0.06) / 0.14)
              return <span key={j} style={{ color: w.hot ? accent : color, opacity: 0.66 + 0.34 * k }}>{w.w}{j < l.length - 1 ? ' ' : ''}</span>
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  )
}
/** All cards on their frames. */
export const Subs: React.FC = () => <>{CARDS.map((c) => <Sequence key={c.id} name={parse(c.text).map((l) => l.map((w) => w.w).join(' ')).join(' / ')} from={c.from} durationInFrames={c.duration} layout="none"><SubCard {...c} /></Sequence>)}</>
