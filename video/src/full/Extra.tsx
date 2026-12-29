import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile } from 'remotion'
import { clamp, glide, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp, settle } from '../lib/ease'
import { At, Digits, INK, Rise, Slide, TEXT } from '../ui/type'
import { Browser } from './Browser'
import type { P } from './Shots'
import { Show } from './Show'
import { stops, Take, VIEW } from './Take'
import { TAKES } from './takes'
import { at, end, f, say, scene } from './timeline'

/** Twelve dishes and crafts, cut to the voice by the product's own film; then all of them on one wall; then the window they are drawn in. */
export const TASTE = { wall: at('e9') - 0.35, frame: at('e10') - 0.55 }
export const Taste: React.FC<P> = ({ T, from }) => {
  const S = scene('taste'), on = inOut(ramp(T, S.from - 0.3, S.from)), wall = T > TASTE.wall && T < TASTE.frame + 0.9, k = glide(ramp(T, TASTE.frame, TASTE.frame + 1.0)), out = inCubic(ramp(T, S.to - 0.45, S.to + 0.1))
  const hits = TAKES.taste.notes.hits ?? [], zoom = 1 + 0.035 * hits.slice(0, 12).reduce((s, t) => s + (T >= t ? Math.exp(-(T - t) * 3.2) : 0), 0)
  return (
    <AbsoluteFill style={{ opacity: on }}>
      {T < TASTE.wall + 0.6 && <div style={{ position: 'absolute', left: 0, top: 0, width: VIEW.w, height: VIEW.h, overflow: 'hidden', borderRadius: '0 0 34px 34px' }}><div style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})` }}><Take name="taste" T={T} from={from} keys={[{ t: S.from }]} pointer={[]} /></div></div>}
      {wall && <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 896, perspective: 2200, background: '#0a2a2c', opacity: ramp(T, TASTE.wall, TASTE.wall + 0.16) * (1 - ramp(k, 0.35, 0.9)) }}>
        <div style={{ position: 'absolute', inset: 0, transform: `rotateX(${lerp(9, 3, ramp(T, TASTE.wall, TASTE.frame))}deg) rotateZ(${lerp(-2.4, -0.6, ramp(T, TASTE.wall, TASTE.frame))}deg) scale(${lerp(1.05, 0.985, ramp(T, TASTE.wall, TASTE.frame)) * (1 - 0.35 * k)})` }}>
          {Array.from({ length: 12 }, (_, i) => { const t = TASTE.wall + 0.12 + i * 0.09, a = settle(ramp(T, t, t + 0.7)), w = 452, h = 211; return T > t && <Img key={i} src={staticFile(`cap/full/dish-${i}.jpg`)} style={{ position: 'absolute', left: 27 + (i % 4) * (w + 19), top: 112 + Math.floor(i / 4) * (h + 19), width: w, height: h, borderRadius: 20, opacity: clamp((T - t) / 0.08), transform: `scale(${0.4 + 0.6 * a}) rotate(${(1 - a) * (i % 2 ? 14 : -14)}deg)`, boxShadow: '0 24px 50px rgba(2,14,15,.5)' }} /> })}
        </div>
      </div>}
      {T > TASTE.frame && <div style={{ opacity: ramp(k, 0.1, 0.6) * (1 - out) }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 896, perspective: 2400 }}><div style={{ position: 'absolute', left: 712, top: 130, transform: `translateX(${(1 - k) * 500}px) translateY(${out * -160}px) scale(${0.72 + 0.28 * k}) rotateY(${lerp(-24, -9 + 4 * ramp(T, TASTE.frame + 1, S.to), k)}deg) rotateX(3deg)` }}>
          {/* The film of the dishes plays again, small, in the window that draws it. */}<Browser w={1230} h={574}><Sequence from={f(TASTE.frame) - f(from)} layout="none"><OffthreadVideo muted startFrom={f(hits[4] - 0.35) - f(TAKES.taste.from)} src={staticFile('cap/full/taste.mp4')} style={{ width: '100%', height: '100%' }} /></Sequence></Browser>
        </div></div>
        <At x={118} y={286}><div style={{ transform: `scale(${pop(ramp(T, say('e10', 'không') + 0.05, say('e10', 'không') + 0.55))})`, transformOrigin: '20% 80%' }}><Digits value="0" size={330} color={INK.gold} /></div></At>
        <Slide t={T} from={say('e10', 'tệp') - 0.1} style={{ position: 'absolute', left: 124, top: 610, fontFamily: TEXT, fontWeight: 800, fontSize: 60, lineHeight: 1.2, color: INK.white, letterSpacing: '-0.012em' }}>tệp phim</Slide>
        <Slide t={T} from={say('e10', 'vẽ') - 0.1} style={{ position: 'absolute', left: 124, top: 698, fontFamily: TEXT, fontWeight: 700, fontSize: 42, color: INK.mint, letterSpacing: '-0.012em' }}>Vẽ ngay khi bạn xem</Slide>
      </div>}
    </AbsoluteFill>
  )
}
const Phone: React.FC<{ name: string; from: number; h: number }> = ({ name, from, h }) => {
  const d = TAKES[name], w = (h * d.w) / d.h
  return <div style={{ width: w + 28, height: h + 28, borderRadius: 66, background: '#06191a', boxShadow: 'inset 0 0 0 3px #3c6563, 0 50px 110px rgba(2,14,15,.6)', padding: 14, boxSizing: 'border-box' }}>
    <div style={{ width: w, height: h, borderRadius: 52, overflow: 'hidden', background: INK.paper, position: 'relative' }}><Sequence from={f(d.from) - f(from)} layout="none"><OffthreadVideo muted src={staticFile(`cap/full/${name}.mp4`)} style={{ width: '100%', height: '100%' }} /></Sequence></div>
  </div>
}
/** Files, the built-in presentation, and the same product in a pocket. */
export const Carry: React.FC<P> = ({ T, from }) => {
  const S = scene('carry'), cut = at('h24') - 0.25, a = outCubic(ramp(T, cut - 0.35, cut + 0.75)), b = outCubic(ramp(T, cut - 0.1, cut + 1.05)), t = ramp(T, cut, S.to), out = inCubic(ramp(T, S.to - 0.45, S.to + 0.1))
  return (
    <AbsoluteFill>
      <Show T={T} from={from} name="export" a={S.from} b={cut} keys={stops(
        { t: S.from }, { t: say('h22', 'ba') + 0.2, on: ['foot'], s: 2.1, at: [0.62, 0.62], go: 1.2, when: at('h22') + 1.2 }, { t: end('h22') + 0.3, on: ['foot'], s: 2.16, at: [0.62, 0.62] }, { t: say('h23', 'Trình') + 0.2, on: ['open'], s: 1.7, at: [0.62, 0.24], go: 1.2 }, { t: say('h23', 'có') + 0.7, on: ['demo'], fit: 0.84, max: 1.95, at: [0.5, 0.5], go: 1.1, when: say('h23', 'có') + 1.0 }, { t: cut + 0.5, on: ['demo'], fit: 0.9, max: 2.05, at: [0.5, 0.5] })}
        marks={[{ from: say('h22', 'ba') - 0.05, to: say('h22', 'một') + 0.1, on: 'file0', pad: 4, r: 40 }, { from: say('h22', 'ba') + 0.1, to: say('h22', 'một') + 0.1, on: 'file1', pad: 4, r: 40 }, { from: say('h22', 'ba') + 0.25, to: say('h22', 'một') + 0.1, on: 'file2', pad: 4, r: 40 }, { from: say('h22', 'một') + 0.05, to: end('h22') + 0.6, on: 'file3', pad: 4, r: 40 }, { from: say('h23', 'bảy') - 0.1, to: say('h23', 'kèm') + 0.05, on: 'demoNav', pad: 4, r: 30 }, { from: say('h23', 'kèm') + 0.1, to: cut - 0.1, on: 'demoText', pad: 8, top: 15 }]} />
      {T > cut - 0.4 && <div style={{ position: 'absolute', inset: 0, opacity: 1 - out }}>
        <At x={118} y={250}><Rise text={'Ra đường,\nmở điện thoại'} t={T} from={cut + 0.15} size={124} lead={1.02} /></At>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, perspective: 2600 }}>
          <div style={{ position: 'absolute', left: 1050, top: 60, transform: `translateY(${(1 - a) * 1100 - 26 * t}px) rotateY(${lerp(-26, -10, a)}deg) rotateZ(${lerp(6, -2.5, a)}deg)` }}><Phone name="phone" from={from} h={760} /></div>
          <div style={{ position: 'absolute', left: 1460, top: 96, transform: `translateY(${(1 - b) * 1200 - 60 * t}px) rotateY(${lerp(24, -8, b)}deg) rotateZ(${lerp(-6, 2.5, b)}deg)` }}><Phone name="phone2" from={from} h={730} /></div>
        </div>
      </div>}
    </AbsoluteFill>
  )
}
void outExpo
