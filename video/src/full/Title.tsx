import { AbsoluteFill, Img, staticFile } from 'remotion'
import { clamp, glide, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp, soft } from '../lib/ease'
import { type Cam } from '../gl/camera'
import type { World } from '../gl/world'
import { At, Digits, DISPLAY, INK, Logo, Rise, Slide, TEXT } from '../ui/type'
import { Browser } from './Browser'
import { Night } from './Night'
import { pileCam, setPile } from './stack'
import { at, end, say, scene, STAGES } from './timeline'

const S = scene('title')
/** The sheets land on the music, faster and faster, and the name stands up with the last one. */
const HIT = at('b1') - 0.16, LAND = [2.4, 1.65, 1.05, 0.6, 0.3, 0].map((d) => HIT - d)
const Q = { hit: HIT, leave: at('b2') - 0.75, window: at('b2') - 0.45, six: say('b3', 'sáu') - 0.08, four: say('b3', 'bốn') - 0.08, one: say('b3', 'và') - 0.05, road: at('b4') - 0.55, out: S.to }
export const TITLE = { ...Q, land: LAND }
const cam = (T: number): Cam => pileCam(T, S.from, Q.leave + 0.6, [1410, 528])
function set(w: World, T: number): Cam { const c = cam(T); setPile(w, T, c.turn, { land: LAND, wave: HIT }); return c }
const ground = { background: 'radial-gradient(ellipse 70% 75% at 50% 42%, #17514f 0%, #0d3234 48%, #071d1f 100%)' }

const Name: React.FC<{ T: number }> = ({ T }) => {
  const rise = (d: number) => outExpo(ramp(T, HIT + d, HIT + d + 0.7)), go = inCubic(ramp(T, Q.leave - 0.05, Q.leave + 0.5))
  const row = (words: string[], d: number) => words.map((q, i) => <span key={i} style={{ display: 'inline-block', marginRight: i < words.length - 1 ? '0.24em' : 0, transform: `translateY(${(1 - rise(d + i * 0.07)) * 130 - go * 135}%)` }}>{q}</span>)
  const slit = { overflow: 'hidden', padding: '0.26em 0.04em 0.16em', margin: '-0.26em -0.04em -0.16em', fontFamily: DISPLAY, lineHeight: 1, textTransform: 'uppercase', whiteSpace: 'nowrap' } as const
  return (
    <>
      <At x={138} y={182} style={{ opacity: 1 - go }}><Logo size={156} k={ramp(T, HIT - 0.05, HIT + 0.75)} /></At>
      <At x={132} y={396}><div style={{ ...slit, fontWeight: 800, fontSize: 198, color: INK.white }}>{row(['Bắc', 'Ninh'], 0.08)}</div></At>
      <At x={135} y={608}><div style={{ ...slit, fontWeight: 700, fontSize: 104, color: INK.mint }}>{row(['Market', 'Research'], 0.24)}</div></At>
    </>
  )
}
/** The real first page, in a window. */
const Window: React.FC<{ T: number }> = ({ T }) => {
  const a = glide(ramp(T, Q.window - 0.35, Q.window + 0.95)), b = glide(ramp(T, Q.six - 0.55, Q.six + 0.2)), t = ramp(T, Q.window, Q.six)
  if (T < Q.window - 0.4 || b >= 1) return null
  return (
    <AbsoluteFill style={{ perspective: 2400, perspectiveOrigin: '40% 45%' }}>
      <div style={{ position: 'absolute', left: 770, top: 158, transform: `translate3d(${(1 - a) * 1300 + b * 1500}px, ${(1 - a) * 90}px, ${lerp(-120, 0, a)}px) rotateY(${lerp(-34, -13 + 5 * t, a)}deg) rotateX(${lerp(8, 3.5 - 1.5 * t, a)}deg)`, transformOrigin: '50% 50%' }}>
        <Browser w={1120} h={523}><Img src={staticFile('cap/full/still-home.jpg')} style={{ width: '100%', height: '100%', transform: `scale(${1 + 0.035 * t})`, transformOrigin: '60% 40%' }} /></Browser>
      </div>
      <At x={118} y={300}><Rise text={'Chạy ngay\ntrên\ntrình duyệt'} t={T} from={say('b2', 'chạy') - 0.1} to={Q.six - 0.3} size={116} lead={1.02} /></At>
      <Slide t={T} from={say('b2', 'dành') + 0.1} to={Q.six - 0.25} dy={18} style={{ position: 'absolute', left: 118, top: 736, fontFamily: TEXT, fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: INK.mint, letterSpacing: '-0.01em' }}>Để chọn nơi khảo sát<br />mặt bằng bán lẻ</Slide>
    </AbsoluteFill>
  )
}
const SHEET = ['prov', 'ward', 'pop', 'road', 'poi', 'site'], SCREEN = ['home', 'review', 'chance', 'work']
const Card: React.FC<{ T: number; from: number; i: number; n: string; label: string; children: React.ReactNode }> = ({ T, from, i, n, label, children }) => {
  const a = soft(ramp(T, from - 0.12, from + 0.55)), out = inCubic(ramp(T, Q.road - 0.35 + i * 0.05, Q.road + 0.15 + i * 0.05)), w = 536
  return a <= 0 ? null : (
    <div style={{ position: 'absolute', left: 118 + i * 574, top: 120, width: w, height: 736, borderRadius: 40, background: 'rgba(255,255,255,.07)', boxShadow: 'inset 0 0 0 2px rgba(158,223,201,.2)', transform: `translateY(${(1 - a) * 760 - out * 1000}px) rotate(${(1 - a) * (i - 1) * 5}deg)`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 40, height: 372 }}>{children}</div>
      <div style={{ position: 'absolute', left: 44, bottom: 34, display: 'flex', alignItems: 'flex-end', gap: 26 }}>
        <div style={{ transform: `scale(${pop(ramp(T, from, from + 0.5))})`, transformOrigin: '0 100%' }}><Digits value={n} size={264} color={i === 2 ? INK.gold : INK.white} wide={0.56} /></div>
        <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: INK.mint, paddingBottom: 26, letterSpacing: '-0.01em' }}>{label.split(' ').map((q, k) => <span key={k}>{k > 0 && <br />}{q}</span>)}</div>
      </div>
    </div>
  )
}
const Three: React.FC<{ T: number }> = ({ T }) => (
  <>
    <Card T={T} from={Q.six} i={0} n="6" label="lớp dữ&nbsp;liệu">
      {SHEET.map((k, i) => { const a = soft(ramp(T, Q.six + 0.1 + i * 0.09, Q.six + 0.6 + i * 0.09)); return <Img key={k} src={staticFile(`tex/${k}.png`)} style={{ position: 'absolute', left: 58, top: 118 - i * 34 - (1 - a) * 120, width: 420, opacity: a, transform: 'perspective(1400px) rotateX(58deg) rotateZ(-18deg)', filter: 'drop-shadow(0 12px 12px rgba(2,14,15,.45))' }} /> })}
    </Card>
    <Card T={T} from={Q.four} i={1} n="4" label="màn hình">
      {SCREEN.map((k, i) => { const a = pop(ramp(T, Q.four + 0.08 + i * 0.1, Q.four + 0.5 + i * 0.1)); return a > 0 && <div key={k} style={{ position: 'absolute', left: 34 + (i % 2) * 242, top: 26 + Math.floor(i / 2) * 178, transform: `scale(${a})` }}><Browser w={226} h={106} bar={20} tab="" radius={12} shadow={0.35}><Img src={staticFile(`cap/full/still-${k}.jpg`)} style={{ width: '100%', height: '100%' }} /></Browser></div> })}
    </Card>
    <Card T={T} from={Q.one} i={2} n="1" label="câu hỏi">
      <div style={{ position: 'absolute', left: 44, right: 30, top: 22 }}><Rise text={'Nên\nkhảo sát\nở đâu\ntrước?'} t={T} from={say('b3', 'nên') - 0.08} size={86} lead={1.0} gap={0.14} accent={{ 5: INK.gold }} /></div>
    </Card>
  </>
)
/** Seven stations on one winding road; each lights up in turn. */
const PT: [number, number][] = [[250, 640], [500, 356], [760, 620], [1010, 330], [1262, 606], [1492, 340], [1690, 600]]
const ROAD = 'M60 520 C140 660 210 680 250 640 S410 330 500 356 S680 650 760 620 S920 300 1010 330 S1180 640 1262 606 S1400 310 1492 340 S1630 640 1690 600 S1830 480 1960 520'
const Road: React.FC<{ T: number }> = ({ T }) => {
  const a = outCubic(ramp(T, Q.road, Q.road + 0.7)), go = inOut(ramp(T, Q.road + 0.2, end('b4') + 0.1)), out = inOut(ramp(T, S.to - 0.35, S.to + 0.1))
  return a <= 0 ? null : (
    <AbsoluteFill style={{ opacity: a * (1 - out), transform: `translateX(${lerp(90, -30, ramp(T, Q.road, S.to))}px)` }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path d={ROAD} fill="none" stroke="rgba(158,223,201,.24)" strokeWidth={26} strokeLinecap="round" />
        <path d={ROAD} fill="none" stroke={INK.gold} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - go} />
      </svg>
      {PT.map(([x, y], i) => {
        const t = lerp(Q.road + 0.35, end('b4') - 0.3, i / 6.4), k = pop(ramp(T, t, t + 0.45)), up = y > 480, two = STAGES[i].name.replace(' và ', ' và\n').replace('Sau tấm ', 'Sau tấm\n')
        return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: clamp((T - t) / 0.08) }}>
          <span style={{ position: 'absolute', left: -48, top: -48, width: 96, height: 96, borderRadius: 48, background: INK.sun, color: INK.ink, display: 'grid', placeItems: 'center', fontFamily: TEXT, fontWeight: 800, fontSize: 54, transform: `scale(${k})`, boxShadow: '0 14px 34px rgba(2,14,15,.5)' }}>{i + 1}</span>
          <div style={{ position: 'absolute', left: -200, width: 400, top: up ? 66 : undefined, bottom: up ? undefined : 66, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 54, lineHeight: 1.05, color: INK.white, textTransform: 'uppercase', whiteSpace: 'pre', transform: `translateY(${(1 - outExpo(ramp(T, t + 0.05, t + 0.6))) * (up ? 24 : -24)}px)` }}>{two}</div>
        </div>
      })}
    </AbsoluteFill>
  )
}
export const Title: React.FC<{ T: number; from: number }> = ({ T, from }) => {
  const push = glide(ramp(T, Q.leave, Q.leave + 0.8))
  return (
    <AbsoluteFill style={ground}>
      {push < 1 && <AbsoluteFill style={{ transform: `translateX(${push * -760}px) scale(${1 - 0.1 * push})`, opacity: 1 - inCubic(push) }}>
        <Night from={from} set={set} samples={(x) => (x < HIT + 0.5 ? 22 : 14)} look={() => ({ bloom: 0.42, from: 1.35, vignette: 0.12, contrast: 1, sat: 1, shoulder: 0.96, grain: 0.012 })} />
      </AbsoluteFill>}
      {T < Q.leave + 0.6 && <Name T={T} />}
      <Window T={T} />
      {T > Q.six - 0.2 && T < Q.road + 0.5 && <Three T={T} />}
      <Road T={T} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 70% at 71% 49%, #d9fff2, transparent 70%)', opacity: T >= HIT ? 0.34 * (1 - outExpo(ramp(T, HIT, HIT + 0.6))) : 0, mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ background: '#071b1d', opacity: 1 - outCubic(ramp(T, S.from, S.from + 0.5)) }} />
    </AbsoluteFill>
  )
}
