import { BACK, Film, PARTS } from './Film'
import { EFFECTS, MUSIC, VOICE } from './sound'
import { FPS, H, TOTAL, W } from './timeline'
import { CARDS, parse, SUB_LOOK, SubCard } from './ui/Subs'
import { FIELD, WORDS } from './words'

/**
 * The film as an editable timeline: every scene, title, subtitle, effect and the two long sound tracks as a piece of its own.
 * Everything is taken from the same tables that the film is made of, so an unchanged import is the film.
 */
type Any = React.ComponentType<Record<string, unknown>>
const words = (id: keyof typeof WORDS) => Object.entries(WORDS[id]).map(([key, value]) => ({ type: value.includes('\n') || value.length > 40 ? 'textarea' : 'text', key, label: FIELD[id][key], default: value }))
const titled = PARTS.filter((p) => p.titles)

export const WORKBENCH = {
  name: 'Bắc Ninh Market Research, phim giới thiệu',
  fps: FPS, width: W, height: H, total: TOTAL, background: BACK,
  shots: PARTS.map((p, i) => ({
    id: p.id, label: `${i + 1}. ${p.name}`, from: p.from, duration: p.duration, component: p.picture as Any, cardId: p.id, cardName: `Cảnh ${i + 1}: ${p.name}`,
    ...(p.titles ? {} : { props: { ...WORDS[p.id] }, schema: words(p.id) }),
  })),
  overlays: titled.map((p) => ({ id: `chu-${p.id}`, label: `Chữ: ${p.name}`, from: p.from, duration: p.duration, component: p.titles as Any, props: { ...WORDS[p.id] }, schema: words(p.id), cardId: `chu-${p.id}`, cardName: `Chữ trên hình: ${p.name}` })),
  captions: CARDS.map((c) => ({
    id: c.id, label: parse(c.text).map((l) => l.map((q) => q.w).join(' ')).join(' / '), from: c.from, duration: c.duration, component: SubCard as unknown as Any, cardId: 'phu-de', cardName: 'Phụ đề', durationProp: 'duration',
    props: { text: c.text, times: c.times, ...SUB_LOOK },
    schema: [
      { type: 'textarea', key: 'text', label: 'Lời (đặt *từ khoá* giữa hai dấu sao)', default: '' },
      { type: 'slider', key: 'size', label: 'Cỡ chữ', default: SUB_LOOK.size, min: 36, max: 84, step: 1, unit: 'px' },
      { type: 'color', key: 'color', label: 'Màu chữ', default: SUB_LOOK.color },
      { type: 'color', key: 'accent', label: 'Màu từ khoá', default: SUB_LOOK.accent },
      { type: 'color', key: 'plate', label: 'Màu nền', default: SUB_LOOK.plate },
      { type: 'slider', key: 'strength', label: 'Độ đậm của nền', default: SUB_LOOK.strength, min: 0, max: 1, step: 0.02 },
      { type: 'slider', key: 'bottom', label: 'Cách đáy', default: SUB_LOOK.bottom, min: 40, max: 400, step: 2, unit: 'px' },
    ],
  })),
  bgm: [{ from: 0, duration: TOTAL, src: VOICE, volume: 1, label: 'Giọng đọc' }, { from: 0, duration: TOTAL, src: MUSIC, volume: 1, label: 'Nhạc' }],
  sfx: EFFECTS.map((e) => ({ from: e.from, duration: e.duration, src: e.src, volume: e.volume, label: e.what })),
  order: ['captions', 'overlays'],
  original: Film as Any,
}
