import { AbsoluteFill, Img, staticFile } from 'remotion'
import { clamp, inOut, outCubic, outExpo, ramp } from '../lib/ease'
import { Frame } from '../ui/Page'
import { INK } from '../ui/type'
import { Show } from './Show'
import { stops, type Key } from './Take'
import { at, end, say, scene, word } from './timeline'

/** The scenes that are filmed in the product itself: where the camera stands at each word, and what it points at. */
export interface P { T: number; from: number }
const lin = (x: number) => x
const slow = (t: number, to: number, on: Key['on'], a: Key, b = 1.04): Key[] => [{ ...a, t, on }, { ...a, t: to, on, s: a.s ? a.s * b : undefined, fit: a.s ? undefined : (a.fit ?? 0.82) * b, max: a.max ? a.max * b : undefined, ease: lin }]
void slow

export const Layers: React.FC<P> = (p) => {
  const S = scene('layers'), flag = (k: string, id: string, y = 0.5): Key & { go: number } => ({ t: at(id) + 0.75, on: ['flag-' + k], s: 2.02, at: [0.76, y], go: 1.05, when: at(id) + 1.3 })
  return <Show {...p} name="layers" a={S.from} b={S.to} enter="rise" leave="rise" keys={stops(
    { t: S.from }, { t: at('c1') + 1.4, on: [90, 40, 1240, 632], s: 1.42 }, flag('prov', 'c2', 0.72), flag('ward', 'c3', 0.6), flag('pop', 'c4', 0.55), flag('road', 'c5', 0.5), flag('poi', 'c6', 0.42), flag('site', 'c7', 0.32),
    { t: at('c8') + 0.5, go: 1.2 }, { t: at('c9') + 0.55, on: ['nav'], s: 2.6, at: [0.5, 0.2], go: 1.1 }, { t: end('c10') + 0.1, on: ['nav'], s: 2.7, at: [0.5, 0.2] }, { t: S.to + 0.4, go: 0.9 })}
    marks={[{ from: at('c9') + 0.45, to: at('c10') - 0.1, on: 'nav', pad: 6, r: 40 }]} pointer={[[at('c1') + 0.4, S.to - 0.6]]} nudge={[[at('c2') + 0.3, at('c8') + 0.7, 112, 46]]} />
}
export const Tour: React.FC<P> = (p) => {
  const S = scene('tour'), b = at('d14') - 0.25
  return <Show {...p} name="tour" a={S.from} b={b} enter="rise" leave="cut" keys={stops(
    { t: S.from }, { t: say('d1', 'Bắt') + 0.2, on: ['go'], s: 2.1, at: [0.4, 0.62], go: 1.1, when: S.from + 0.2 }, { t: say('d1', 'Sáu') + 0.4, go: 0.9 }, { t: at('d2') + 0.35, on: ['railAll'], s: 1.62, at: [0.5, 0.86], go: 1.1 },
    { t: say('d2', 'Cứ') + 1.4, go: 1.3 }, { t: at('d3') + 0.6, on: ['card'], fit: 0.9, max: 2.35, at: [0.4, 0.52], go: 1.1 }, { t: at('d4') + 0.3, go: 1.0, on: [250, 60, 1060, 500], s: 1.45 }, { t: end('d4') + 0.4, on: [250, 60, 1060, 500], s: 1.5 },
    { t: at('d5') + 1.1, go: 1.2 }, { t: say('d5', 'hơn') + 0.3, on: ['card'], fit: 0.94, max: 2.2, at: [0.38, 0.52], go: 1.1 }, { t: end('d6') + 0.4, on: ['card'], fit: 0.96, max: 2.28, at: [0.38, 0.52] }, { t: at('d7') + 0.7, go: 1.2 },
    { t: say('d7', 'ngõ') + 1.6, on: [420, 60, 900, 420], s: 1.62, go: 2.2 }, { t: at('d8') + 1.0, on: ['card'], fit: 0.94, max: 2.2, at: [0.38, 0.52], go: 1.2 }, { t: end('d8') + 0.2, on: ['card'], fit: 0.96, max: 2.26, at: [0.38, 0.52] },
    { t: at('d9') + 0.9, go: 1.3 }, { t: say('d9', 'có') + 0.6, on: [520, 60, 760, 473], s: 1.6, go: 1.6 }, { t: say('d10', 'Bấm') + 0.1, on: ['eat'], s: 2.05, at: [0.34, 0.58], go: 1.2 }, { t: end('d10') + 0.3, on: [380, 60, 900, 500], s: 1.5, go: 1.2 }, { t: at('d11') + 0.4, go: 1.1 },
    { t: end('d11'), on: [380, 60, 900, 500], s: 1.52, go: 3 }, { t: at('d12') + 0.6, go: 1.2 }, { t: say('d12', 'Phương') + 0.5, on: [470, 90, 760, 440], s: 1.66, go: 1.4 }, { t: b, on: [470, 90, 760, 440], s: 1.74 })}
    marks={[{ from: say('d3', 'mạnh') - 0.35, to: at('d4') - 1.2, on: 'notes', pad: 8 }, { from: say('d5', 'hơn') + 0.25, to: at('d6') + 0.9, on: 'num', pad: 8, top: 9 }, { from: say('d8', '195') - 0.1, to: end('d8') + 0.35, on: 'notes', pad: 8 }, { from: say('d9', '507') - 0.35, to: end('d9') + 0.5, on: 'notes', pad: 8 }]}
    pointer={[[S.from + 0.4, at('d3')], [say('d10', 'Bấm') - 0.8, at('d13')]]} />
}
export const Free: React.FC<P> = (p) => {
  const S = scene('tour'), a = at('d14') - 0.1, t0 = say('d16', 'gõ')
  return <Show {...p} name="free" a={a} b={S.to} enter="mix" leave="rise" keys={stops(
    { t: a, on: [250, 60, 900, 520], s: 1.56 }, { t: end('d14') + 0.2 }, { t: say('d15', 'Rê') + 0.4, on: [330, 70, 700, 420], s: 1.62, go: 1.0 }, { t: say('d15', 'Bấm') - 0.1, on: [330, 70, 700, 420], s: 1.68 }, { t: say('d15', 'bay') + 0.5, go: 1.0 },
    { t: t0 + 0.2, on: ['search'], s: 2.3, at: [0.62, 0.26], go: 1.0 }, { t: end('d16') + 0.55, on: ['search'], s: 2.36, at: [0.62, 0.26] }, { t: at('d17') + 0.1, go: 0.95 }, { t: say('d17', 'tắt') + 0.1, on: ['dock'], s: 1.75, at: [0.72, 0.45], go: 0.9 }, { t: end('d17') + 0.5, on: ['dock'], s: 1.78, at: [0.72, 0.45] },
    { t: say('d18', 'Tách') + 0.5, on: ['dock'], s: 1.95, at: [0.7, 0.6], go: 0.8 }, { t: say('d18', 'mọi') + 0.4, go: 0.9 }, { t: S.to + 0.5, s: 1.42, on: [120, 20, 1200, 632] })}
    pointer={[[a + 0.6, S.to - 0.5]]} nudge={[[say('d15', 'Bấm') + 1.0, t0 - 0.5, 150, 40]]} />
}
export const Heritage: React.FC<P> = (p) => {
  const S = scene('heritage')
  return <Show {...p} name="heritage" a={S.from} b={S.to} enter="rise" leave="cut" keys={stops(
    { t: S.from }, { t: say('e1', 'Di') + 0.1, on: ['heritage'], s: 2.05, at: [0.62, 0.7], go: 1.1, when: S.from + 0.4 }, { t: at('e2') + 0.2, go: 1.1 }, { t: say('e2', 'Đền') + 0.4, on: ['card'], s: 1.72, at: [0.34, 0.55], go: 1.2 }, { t: say('e2', 'Chùa Dâu'), on: ['card'], s: 1.76, at: [0.34, 0.55] }, { t: at('e3') + 0.6, go: 1.2 },
    { t: end('e3') + 0.2, on: [90, 30, 1240, 600], s: 1.42 }, { t: say('e4', 'nơi') + 0.6, on: ['card'], fit: 0.94, max: 2.25, at: [0.38, 0.52], go: 1.1 }, { t: end('e4') + 0.25, on: ['card'], fit: 0.96, max: 2.3, at: [0.38, 0.52] }, { t: say('e5', 'Đặc') + 0.05, on: ['taste'], s: 2.1, at: [0.62, 0.7], go: 1.2 }, { t: S.to + 0.35, on: ['taste'], s: 1.6, at: [0.62, 0.7], go: 0.5 })}
    marks={[{ from: say('e4', 'mạnh') - 0.15, to: end('e4') + 0.6, on: 'notes', pad: 8 }]} nudge={[[at('e4'), say('e5', 'Đặc'), 40, 44]]}><Lack T={p.T} /></Show>
}
/** A second card of the same route, cut out of the same recording: what a place lacks stands beside what another is strong in. */
const Lack: React.FC<{ T: number }> = ({ T }) => {
  const t0 = say('e4', 'thiếu') - 0.5, t1 = end('e4') + 0.75, a = outCubic(ramp(T, t0, t0 + 0.6)), b = inOut(ramp(T, t1 - 0.35, t1)), W = 836, H = (W * 358) / 744, k = W / 372
  if (T < t0 || T > t1) return null
  return <div style={{ position: 'absolute', left: 1000, top: 286, width: W, height: H, opacity: Math.min(1, a * 1.8) * (1 - b), transform: `translate(${(1 - a) * 220 + b * 90}px, 0) rotate(${(1 - a) * 3}deg)`, borderRadius: 26 * k, boxShadow: '0 30px 80px rgba(3,16,17,.34)' }}>
    <Img src={staticFile('cap/full/card-thoha.jpg')} style={{ width: W, height: H, borderRadius: 26 * k }} />
    <Frame T={T} from={say('e4', 'thiếu') - 0.05} to={t1} box={[20 * k, 133.8 * k, 332 * k, 31.3 * k]} pad={16} r={28} w={5} />
  </div>
}
export const Review: React.FC<P> = (p) => {
  const S = scene('review')
  return <Show {...p} name="review" a={S.from} b={S.to} enter="rise" leave="rise" keys={stops(
    { t: S.from }, { t: at('f2') + 0.4 }, { t: say('f2', '45') + 0.3, on: ['rows', 'ends'], s: 1.95, at: [0.44, 0.55], go: 1.2 }, { t: at('f3') + 0.1, go: 1.0 }, { t: end('f3') + 0.3, on: [80, 40, 1300, 600], s: 1.4 }, { t: say('f4', 'mà') + 0.5, on: ['rows'], s: 2.0, at: [0.44, 0.55], go: 1.2 }, { t: end('f4') + 0.4, on: ['rows'], s: 2.06, at: [0.44, 0.55] },
    { t: at('f5') + 0.9, go: 1.15 }, { t: say('f6', 'Kinh') + 0.2, on: ['up0'], s: 2.25, at: [0.45, 0.6], go: 1.2, when: at('f6') + 0.4 }, { t: end('f6') + 0.1, on: ['up0'], s: 2.32, at: [0.45, 0.6] }, { t: at('f7') + 0.95, on: ['down0'], s: 2.25, at: [0.5, 0.62], go: 1.1 }, { t: end('f7') + 0.05, on: ['down0'], s: 2.32, at: [0.5, 0.62] }, { t: at('f8') + 1.0, on: ['gap0'], s: 2.25, at: [0.55, 0.62], go: 1.1 }, { t: end('f9') + 0.2, on: ['gap0'], s: 2.4, at: [0.55, 0.62] },
    { t: at('f10') + 0.7, go: 1.1 }, { t: say('f10', 'theo') + 0.1, on: ['measures'], s: 1.95, at: [0.62, 0.32], go: 1.1 }, { t: at('f11') + 0.5, on: ['ranks'], s: 1.9, at: [0.56, 0.5], go: 1.1 }, { t: end('f11') + 0.3, on: ['ranks'], s: 1.94, at: [0.56, 0.5] }, { t: at('f12') + 1.0, go: 1.1 },
    { t: say('f13', 'Lớp') + 0.6, on: ['cover'], s: 1.95, at: [0.55, 0.3], go: 1.3 }, { t: say('f13', 'lấy') + 0.6, on: ['source'], s: 1.95, at: [0.5, 0.3], go: 1.0 }, { t: say('f13', 'cần') + 0.6, on: ['mind'], s: 1.95, at: [0.42, 0.3], go: 1.0 }, { t: end('f13') + 0.1, on: ['table'], s: 1.42, go: 1.0 }, { t: S.to + 0.3 })}
    marks={[{ from: say('f4', '83') - 0.2, to: end('f4') + 0.7, on: 'site', pad: 4 }, { from: say('f6', 'hơn') - 0.3, to: at('f7') - 0.05, on: 'up0', pad: 5 }, { from: say('f7', '98') - 0.45, to: at('f8') - 0.05, on: 'down0', pad: 5 }, { from: say('f8', '66') - 0.1, to: at('f9') + 1.6, on: 'gap0', pad: 5 }, { from: say('f10', 'theo') - 0.1, to: at('f11') - 0.2, on: 'measures', pad: 5, r: 40 }]} nudge={[[at('f6') + 0.2, at('f8') + 1.4, 44, 26]]} />
}
export const Chance: React.FC<P> = (p) => {
  const S = scene('chance'), d0 = at('g3')
  return <Show {...p} name="chance" a={S.from} b={S.to} enter="rise" leave="rise" keys={stops(
    { t: S.from }, { t: at('g2') + 0.2, on: [90, 40, 1260, 620], s: 1.4 }, { t: say('g2', 'theo') + 0.6, on: ['factors', 'bar'], s: 2.15, at: [0.45, 0.42], go: 1.2 }, { t: end('g2') + 0.3, on: ['factors', 'bar'], s: 2.22, at: [0.45, 0.42] },
    { t: d0 + 0.8, on: ['bar', 'best'], s: 1.95, at: [0.45, 0.28], go: 1.1 }, { t: end('g4') + 0.4, on: ['bar', 'best'], s: 2.02, at: [0.45, 0.28] }, { t: at('g5') + 1.0, go: 1.1 }, { t: say('g6', 'Cân') + 0.15, on: ['plans'], s: 1.62, at: [0.56, 0.3], go: 1.0 }, { t: end('g6') + 0.3, on: ['plans'], s: 1.66, at: [0.56, 0.3] }, { t: at('g7') + 1.0, go: 1.2 },
    { t: say('g7', 'Phương') + 0.4, on: ['best'], s: 2.3, at: [0.46, 0.45], go: 1.1 }, { t: end('g7') + 0.2, on: ['best'], s: 2.34, at: [0.46, 0.45] }, { t: at('g8') + 0.7, go: 0.9 }, { t: say('g8', 'Dân') + 0.8, on: ['who'], fit: 0.8, max: 2.2, at: [0.5, 0.5], go: 1.2 }, { t: end('g9') + 0.1, on: ['who'], fit: 0.86, max: 2.35, at: [0.5, 0.5] }, { t: at('g10') + 0.8, go: 1.1 },
    { t: say('g11', '22') + 0.2, on: ['duel'], s: 1.48, go: 1.2 }, { t: end('g11') + 0.3, on: ['duel'], s: 1.52 }, { t: say('g12', 'đường') + 0.4, on: ['road'], s: 2.15, at: [0.5, 0.6], go: 1.2 }, { t: end('g12') + 0.3, on: ['road'], s: 2.2, at: [0.5, 0.6] }, { t: say('g13', 'hai') + 0.1, on: ['duel'], s: 1.46, go: 1.1 }, { t: end('g13') + 0.4, on: ['duel'], s: 1.52 },
    { t: at('g14') + 0.9, go: 1.1 }, { t: say('g14', 'hai') + 0.4, on: ['li1', 'li2'], s: 1.95, at: [0.46, 0.5], go: 1.2 }, { t: end('g14') + 0.4, on: ['li1', 'li2'], s: 2.0, at: [0.46, 0.5] }, { t: S.to + 0.3, on: ['field'], s: 1.45, go: 0.8 })}
    marks={[0, 1, 2, 3].map((i) => ({ from: say('g2', ['đông', 'ít', 'nhiều đường', 'nhiều công'][i]) - 0.05, to: end('g2') + 0.5, on: 'factor' + i, pad: 5, r: 14 })).concat([{ from: say('g11', '22') - 0.1, to: at('g12') - 0.1, on: 'rival', pad: 4, r: 14 }, { from: say('g12', '69') - 0.15, to: end('g12') + 0.4, on: 'road', pad: 4, r: 14 }, { from: say('g13', '53') - 0.1, to: end('g13') + 0.4, on: 'rival', pad: 4, r: 14 }])}
    notes={[{ from: say('g9', '400') + 0.1, to: at('g10') - 0.35, x: 880, y: 150, side: 'right', big: '400 / 400', small: 'lần thử vẫn trong năm hạng đầu' }]} nudge={[[say('g2', 'theo') + 0.3, at('g3') - 0.1, 0, 22], [say('g8', 'Dân'), at('g10') + 0.2, 205, 10]]} />
}
export const Work: React.FC<P> = (p) => {
  const S = scene('work')
  return <Show {...p} name="work" a={S.from} b={S.to} enter="rise" leave="side" keys={stops(
    { t: S.from }, { t: at('h2') - 0.3 }, { t: say('h2', 'lớp') + 0.3, on: ['side'], s: 1.75, at: [0.4, 0.5], go: 1.2 }, { t: say('h2', 'Ở') + 0.5, on: ['map'], s: 1.62, go: 1.1 }, { t: say('h2', 'Bên phải') + 0.7, on: ['panel'], s: 1.75, at: [0.62, 0.5], go: 1.1 }, { t: at('h3') + 0.9, go: 1.2 },
    { t: say('h3', 'Dân') + 0.2, on: ['theme0', 'theme2'], s: 1.7, at: [0.5, 0.26], go: 1.0 }, { t: end('h3') + 0.2, on: ['theme0', 'theme2'], s: 1.76, at: [0.5, 0.26] }, { t: at('h4') + 0.9, on: ['side'], s: 1.6, at: [0.36, 0.5], go: 1.2 }, { t: say('h4', 'chọn') + 0.5, on: ['metric'], s: 1.75, at: [0.36, 0.72], go: 1.0 }, { t: end('h4') + 0.3, go: 1.0 },
    { t: say('h5', 'mua') + 0.2, on: ['poi'], s: 1.8, at: [0.36, 0.5], go: 1.1 }, { t: say('h5', 'con') + 0.4, go: 1.1 }, { t: say('h6', 'Gõ') + 0.1, on: ['search'], s: 2.2, at: [0.5, 0.24], go: 1.1 }, { t: say('h6', 'bản') + 0.5, on: ['search'], s: 2.26, at: [0.5, 0.24] }, { t: say('h6', 'bản') + 1.9, go: 1.2 }, { t: end('h7') + 0.2, on: ['search', 'map'], s: 1.44 },
    { t: at('h8') + 1.0, on: ['focus'], s: 1.95, at: [0.62, 0.5], go: 1.2 }, { t: S.to + 0.4, on: ['focus'], s: 2.04, at: [0.62, 0.5] })}
    marks={[{ from: say('h2', 'lớp') - 0.05, to: say('h2', 'Ở') + 0.1, on: 'side', pad: -3 }, { from: say('h2', 'Ở') + 0.35, to: say('h2', 'Bên phải') + 0.1, on: 'map', pad: -4 }, { from: say('h2', 'Bên phải') + 0.4, to: at('h3') - 0.05, on: 'panel', pad: -3 }]}
    notes={[{ from: at('h7') + 0.5, to: end('h7') + 0.45, x: 770, y: 640, big: '314 dòng', small: 'tên cũ, tên mới đã đối chiếu' }]} nudge={[[at('h8') + 1.0, S.to + 3, -84, 0]]} />
}
export const Compare: React.FC<P> = (p) => {
  const S = scene('compare')
  return <Show {...p} name="compare" a={S.from} b={S.to} banner={{ title: 'So sánh', line: 'Hai đến năm nơi\ntrên cùng một bảng', until: say('h9', 'Thẻ') - 0.35 }} keys={stops(
    { t: S.from }, { t: say('h9', 'So') + 0.1, on: ['tab'], s: 1.7, at: [0.6, 0.3], go: 1.0 }, { t: end('h9') + 0.1, on: ['panel'], s: 1.6, at: [0.64, 0.5], go: 1.1 }, { t: at('h10') + 0.5, on: ['shops'], s: 2.3, at: [0.6, 0.5], go: 1.2, when: at('h10') + 0.8 }, { t: end('h10') + 0.3, on: ['shops'], s: 2.36, at: [0.6, 0.5] }, { t: at('h11') + 0.8, on: ['panel'], s: 1.75, at: [0.64, 0.5], go: 1.0 }, { t: S.to + 0.4, on: ['panel'], s: 1.8, at: [0.64, 0.5] })}
    marks={[{ from: at('h10') + 0.5, to: at('h11') - 0.05, on: 'shops', pad: 1, r: 12 }]} nudge={[[at('h10') + 0.7, at('h11') + 0.6, 16, 13]]} />
}
export const Radius: React.FC<P> = (p) => {
  const S = scene('radius')
  return <Show {...p} name="radius" a={S.from} b={S.to} banner={{ title: 'Vòng\nbán kính', line: 'Khảo sát hai điểm\ncùng một lúc', until: say('h12', 'Cắm') - 0.75 }} keys={stops(
    { t: S.from }, { t: end('h12') + 0.2, on: ['map'], s: 1.5, at: [0.5, 0.5], go: 1.2 }, { t: at('h13') + 0.4, go: 1.0 }, { t: say('h13', 'một') + 0.2, on: ['map', 'panel'], s: 1.46, go: 1.2 }, { t: end('h13') + 0.1, on: ['map', 'panel'], s: 1.5 }, { t: at('h14') + 0.8, on: ['versus'], s: 2.0, at: [0.62, 0.55], go: 1.2, when: at('h14') + 1.2 }, { t: S.to + 0.4, on: ['versus'], s: 2.08, at: [0.62, 0.55] })}
    marks={[{ from: at('h13') + 0.3, to: at('h14') - 0.3, on: 'reach', pad: 5, r: 40 }]} />
}
export const Scores: React.FC<P> = (p) => {
  const S = scene('scores')
  return <Show {...p} name="scores" a={S.from} b={S.to} banner={{ title: 'Mổ xẻ\ncơ hội', line: 'Mỗi điểm số\nđều có lời giải', until: say('h15', 'thì') - 0.1 }} keys={stops(
    { t: S.from }, { t: say('h15', 'Điểm') + 0.6, on: ['panel'], s: 1.75, at: [0.62, 0.5], go: 1.1 }, { t: end('h15') + 0.1, on: ['panel'], s: 1.85, at: [0.62, 0.5] }, { t: at('h16') + 0.9, on: ['quad'], fit: 0.9, max: 2.2, at: [0.6, 0.5], go: 1.1, when: at('h16') + 1.1 }, { t: end('h17') + 0.1, on: ['quad'], fit: 0.94, max: 2.3, at: [0.6, 0.5] }, { t: at('h18') + 1.0, on: ['panel'], s: 1.8, at: [0.62, 0.45], go: 1.1 }, { t: S.to + 0.4, on: ['panel'], s: 1.86, at: [0.62, 0.45] })} nudge={[[at('h17') + 0.2, at('h18') + 0.9, -52, -26]]} />
}
export const Dash: React.FC<P> = (p) => {
  const S = scene('dash')
  return <Show {...p} name="dash" a={S.from} b={S.to} keys={stops(
    { t: S.from }, { t: say('h19', 'Dash') + 0.05, on: ['open'], s: 1.9, at: [0.6, 0.24], go: 1.0 }, { t: end('h19') + 0.75, go: 0.95 }, { t: at('h20') + 1.1, on: ['pareto'], s: 1.85, at: [0.46, 0.5], go: 1.1 }, { t: say('h20', 'Lưới') - 0.1, on: ['pareto'], s: 1.92, at: [0.46, 0.5] }, { t: say('h20', 'Lưới') + 0.9, on: ['matrix'], s: 1.85, at: [0.54, 0.5], go: 1.0 }, { t: end('h20') + 0.2, on: ['matrix'], s: 1.92, at: [0.54, 0.5] }, { t: at('h21') + 0.6, go: 1.0 }, { t: S.to + 0.4, on: [60, 30, 1320, 620], s: 1.38 })} />
}
/** Dust of light at the end of a scene: a quick bright breath, used once per chapter at most. */
export const Breath: React.FC<{ T: number; t: number }> = ({ T, t }) => { const k = inOut(ramp(T, t - 0.12, t)) * (1 - outExpo(ramp(T, t, t + 0.5))); return k > 0.002 ? <AbsoluteFill style={{ background: INK.paper, opacity: 0.6 * clamp(k) }} /> : null }
void word
