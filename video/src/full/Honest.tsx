import { useLayoutEffect, useRef } from 'react'
import { AbsoluteFill } from 'remotion'
import { DATA, C } from '../gl/build'
import { clamp, glide, hash, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp, soft } from '../lib/ease'
import { DISPLAY, INK, Rise, TEXT } from '../ui/type'
import { Callout, Sheet, stops, Take } from './Take'
import { at, end, say, scene } from './timeline'

/** What the guide is not sure of. The night gives way to plain paper: nothing here is meant to impress. */
const S = scene('honest')
const Q = { map: at('i10') - 0.7, two: at('i11') - 0.75, road: at('i12') - 0.7, score: at('i13') - 0.7, count: at('i14') - 0.7 }
export const HONEST = Q
const text = (size: number, color: string = INK.ink, weight = 700) => ({ fontFamily: TEXT, fontWeight: weight, fontSize: size, lineHeight: 1.24, color, letterSpacing: '-0.012em' }) as const

const FROM_X = -260, SC = 1.42
/** Every dot is a recorded place; the light patches are communes with none at all. */
const Dots: React.FC<{ T: number }> = ({ T }) => {
  const ref = useRef<HTMLCanvasElement>(null), t = Q.map + 0.35, k = ramp(T, t, t + 2.6), thin = inOut(ramp(T, say('i10', 'thưa') - 0.3, say('i10', 'thưa') + 0.5))
  useLayoutEffect(() => {
    const c = ref.current?.getContext('2d'); if (!c) return
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1920, 1080); c.setTransform(SC, 0, 0, SC, 330 + FROM_X, 20)
    const poly = (p: number[][][]) => { c.beginPath(); for (const rings of p) for (const r of rings) { for (let i = 0; i < r.length; i += 2) { if (i) c.lineTo(r[i], r[i + 1]); else c.moveTo(r[i], r[i + 1]) } c.closePath() } }
    c.lineWidth = 0.7
    for (const q of DATA.tiles) { poly(q.poly); c.fillStyle = q.poi ? '#dbe7e3' : `rgba(200,80,43,${0.1 + 0.32 * thin})`; c.globalAlpha = clamp((T - Q.map) / 0.5); c.fill('evenodd'); c.strokeStyle = '#fff'; c.stroke() }
    c.globalAlpha = 1; c.fillStyle = C.pin
    const [cx, cy] = DATA.core
    for (const [i, [x, y]] of DATA.pois.entries()) { const d = Math.hypot(x - cx, y - cy) / 760, a = clamp((k - d * 0.75 - hash(i) * 0.12) / 0.1); if (a <= 0) continue; c.globalAlpha = 0.78 * a; c.beginPath(); c.arc(x, y - (1 - a) * 9, 1.75, 0, 7); c.fill() }
    c.globalAlpha = 1
  })
  return <canvas ref={ref} width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} />
}
const ROADS = 'M560 520 C620 470 600 400 690 392 S800 470 870 440 S900 300 990 300 S1060 420 1140 400 S1200 330 1260 344'
const Way: React.FC<{ T: number }> = ({ T }) => {
  const t = Q.road, a = outExpo(ramp(T, t + 0.2, t + 0.9)), fly = inOut(ramp(T, say('i12', 'đường') - 0.15, say('i12', 'đường') + 0.6)), go = inOut(ramp(T, say('i12', 'không') - 0.15, end('i12') + 0.2)), R = 724
  return (
    <>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs><clipPath id="stage"><rect width={1920} height={896} /></clipPath></defs>
        <g clipPath="url(#stage)">
          <circle cx={560} cy={520} r={R * a} fill="rgba(0,110,98,.09)" stroke={INK.teal} strokeWidth={6} strokeDasharray="4 20" strokeLinecap="round" />
          <path d={ROADS} fill="none" stroke="#fff" strokeWidth={34} strokeLinecap="round" opacity={a} /><path d={ROADS} fill="none" stroke="#c9d8d5" strokeWidth={5} strokeDasharray="16 18" opacity={a} />
          <path d={ROADS} fill="none" stroke="#c8502b" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - go} />
          <path d="M560 520L1260 344" stroke={INK.teal} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - fly} />
          {[[560, 520], [1260, 344]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(${pop(ramp(T, t + 0.35 + i * 0.25, t + 0.8 + i * 0.25))})`}><circle r={34} fill={INK.ink} /><circle r={14} fill={i ? INK.sun : '#fff'} /></g>)}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 1360, top: 210, ...text(54, INK.teal, 800), opacity: fly }}>Đường chim bay</div>
      <div style={{ position: 'absolute', left: 1360, top: 390, ...text(54, '#a83a18', 800), opacity: clamp(go * 5) }}>Đường đi thật</div>
      <div style={{ position: 'absolute', left: 1360, top: 462, ...text(38, '#4b6266', 600), opacity: clamp(go * 5) }}>thường dài hơn</div>
    </>
  )
}
/** Bars without names: here only the order counts. */
const BAR = [1, 0.84, 0.77, 0.7, 0.62]
const Order: React.FC<{ T: number }> = ({ T }) => {
  const t = Q.score + 0.15, no = outExpo(ramp(T, say('i13', 'nó') + 0.05, say('i13', 'nó') + 0.6)), cross = inOut(ramp(T, say('i13', 'hứa') - 0.1, say('i13', 'hứa') + 0.35))
  return (
    <>
      <div style={{ position: 'absolute', left: 118, top: 96, ...text(56, INK.teal, 800), opacity: outExpo(ramp(T, t, t + 0.5)) }}>Thứ tự khảo sát</div>
      {BAR.map((w, i) => { const a = outExpo(ramp(T, t + 0.1 + i * 0.09, t + 0.9 + i * 0.09)); return <div key={i} style={{ position: 'absolute', left: 118, top: 200 + i * 126, height: 96, width: 1010 * w * a, minWidth: 96, borderRadius: 26, background: i ? '#cfe0db' : INK.teal, opacity: clamp(a * 3) }}><span style={{ position: 'absolute', left: 14, top: 12, width: 72, height: 72, borderRadius: 36, background: i ? '#fff' : INK.sun, display: 'grid', placeItems: 'center', ...text(42, INK.ink, 800) }}>{i + 1}</span></div> })}
      <div style={{ position: 'absolute', left: 1200, top: 220, width: 640, textAlign: 'center', opacity: no, transform: `translateY(${(1 - no) * 40}px)` }}>
        <div style={{ position: 'relative', width: 330, height: 330, margin: '0 auto' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 165, background: '#f6dfa4', boxShadow: 'inset 0 0 0 14px #e9bf55', display: 'grid', placeItems: 'center', fontFamily: DISPLAY, fontWeight: 800, fontSize: 190, color: '#9a6a00', filter: `grayscale(${cross * 0.7})` }}>₫</div>
          <svg width={330} height={330} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d="M12 318L318 12" stroke="#c8502b" strokeWidth={24} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cross} opacity={cross > 0 ? 1 : 0} /></svg>
        </div>
        <div style={{ ...text(56, INK.ink, 800), marginTop: 44, whiteSpace: 'nowrap' }}>Không hứa doanh thu</div>
      </div>
    </>
  )
}
/** A street that is counted by hand, shop after shop. */
const HUE = ['#c8502b', '#006e62', '#e09a1e', '#3f6fae', '#8a4f7d', '#2f9e78']
const Street: React.FC<{ T: number }> = ({ T }) => {
  const t = say('i14', 'đếm') - 0.25, n = 6, walk = lerp(60, -110, ramp(T, Q.count, S.to))
  return (
    <>
      <div style={{ position: 'absolute', left: 118, top: 84 }}><Rise text="Bản mẫu nghiên cứu" t={T} from={Q.count + 0.35} size={112} color={INK.ink} /></div>
      <div style={{ position: 'absolute', left: 118, top: 214, ...text(48, INK.teal, 800), opacity: outExpo(ramp(T, say('i14', 'bước') - 0.05, say('i14', 'bước') + 0.5)) }}>Bước tiếp theo: ra thực địa</div>
      <svg width={2100} height={620} viewBox="0 0 2100 620" style={{ position: 'absolute', left: walk, top: 276, transform: 'scale(1.1)', transformOrigin: '0 100%' }}>
        <rect y={486} width={2100} height={120} fill="#cfdcd8" /><rect y={486} width={2100} height={10} fill="#b4c7c1" />
        {Array.from({ length: n }, (_, i) => {
          const x = 90 + i * 318, u = soft(ramp(T, Q.count + 0.25 + i * 0.07, Q.count + 0.9 + i * 0.07)), h = 210 + [40, 0, 70, 20, 50, 10][i], c = HUE[i], q = t + i * 0.27, k = pop(ramp(T, q, q + 0.35))
          return <g key={i} transform={`translate(${x} ${486 - h * u})`}>
            <rect width={270} height={h} rx={10} fill="#fff" /><rect x={18} y={h - 118} width={148} height={90} rx={8} fill="#ffe2a6" /><rect x={186} y={h - 134} width={62} height={134} rx={6} fill="#9bb9b2" /><rect x={18} y={18} width={234} height={Math.max(24, h - 214)} rx={8} fill={c} opacity={0.2} />
            {Array.from({ length: 6 }, (_, j) => <path key={j} d={`M${-10 + j * 48.4} ${h - 178}h48.4v34a24.2 24.2 0 0 1-48.4 0z`} fill={j % 2 ? '#fff' : c} stroke={c} strokeWidth={2} />)}
            {T > q && <g transform={`translate(135 ${h - 250}) scale(${k})`}><circle r={52} fill={INK.sun} /><text y={19} textAnchor="middle" fontFamily={TEXT} fontWeight={800} fontSize={54} fill={INK.ink}>{i + 1}</text></g>}
          </g>
        })}
      </svg>
    </>
  )
}
const panel = (T: number, from: number, to: number) => { const a = glide(ramp(T, from, from + 0.7)), b = glide(ramp(T, to, to + 0.7)); return { on: T > from - 0.05 && T < to + 0.75, x: (1 - a) * 1920 - b * 1920 } }
export const Honest: React.FC<{ T: number; from: number }> = ({ T, from }) => {
  const enter = ramp(T, S.from - 0.1, S.from + 0.55), out = inCubic(ramp(T, S.to - 0.5, S.to)), p0 = panel(T, -10, Q.map), p1 = panel(T, Q.map, Q.two), p2 = panel(T, Q.two, Q.road), p3 = panel(T, Q.road, Q.score), p4 = panel(T, Q.score, Q.count), p5 = panel(T, Q.count, 1e9), a = say('i11', 'hai') - 0.1, two = say('i11', 'chênh') - 0.15
  const at0 = (x: number): React.CSSProperties => ({ position: 'absolute', left: 0, top: 0, width: 1920, height: 896, transform: `translateX(${x}px)` })
  return (
    <AbsoluteFill style={{ clipPath: enter < 1 ? `circle(${2300 * inOut(enter) ** 1.4}px at 50% 46%)` : undefined, background: INK.paper }}>
      {p0.on && <div style={at0(p0.x)}>
        <div style={{ position: 'absolute', left: 118, top: 220 }}><Rise text={'Chỗ mình\nchưa chắc'} t={T} from={S.from + 0.35} size={232} color={INK.ink} accent={{ 2: '#c8502b', 3: '#c8502b' }} gap={0.1} /></div>
        <svg width={420} height={620} viewBox="0 0 420 620" style={{ position: 'absolute', right: 130, top: 130, transform: `rotate(${6 * Math.sin((T - S.from) * 1.4)}deg)`, transformOrigin: '50% 100%', opacity: outExpo(ramp(T, S.from + 0.5, S.from + 1.1)) }}><path d="M96 190C96 96 156 44 226 44S352 104 352 180C352 290 226 292 226 410" fill="none" stroke={INK.sun} strokeWidth={78} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - inOut(ramp(T, S.from + 0.4, S.from + 1.5))} /><circle cx={226} cy={536} r={Math.max(0, 46 * pop(ramp(T, S.from + 1.4, S.from + 1.8)))} fill="#c8502b" /></svg>
      </div>}
      {p1.on && <div style={at0(p1.x)}><div style={{ position: 'absolute', inset: 0, transform: 'scale(.9)', transformOrigin: '78px 46%' }}><Dots T={T} /></div>
        <div style={{ position: 'absolute', right: 96, top: 500, textAlign: 'right' }}><Rise text="Dày ở phố" t={T} from={say('i10', 'dày') - 0.1} size={108} color={INK.ink} align="right" /><Rise text="Thưa ở quê" t={T} from={say('i10', 'thưa') - 0.1} size={108} color="#c8502b" align="right" /></div>
        <div style={{ position: 'absolute', right: 100, top: 790, display: 'flex', alignItems: 'center', gap: 20, ...text(38, '#4b6266', 700), opacity: outExpo(ramp(T, say('i10', 'thưa') + 0.2, say('i10', 'thưa') + 0.8)) }}><i style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(200,80,43,.42)' }} />{DATA.tiles.filter((q) => !q.poi).length} nơi chưa có điểm nào</div>
      </div>}
      {p2.on && <div style={at0(p2.x)}><Sheet><Take name="sources" T={T} from={from} keys={stops({ t: Q.two }, { t: a + 0.5, on: ['first', 'second'], fit: 0.72, max: 2.3, at: [0.62, 0.5] }, { t: Q.road + 0.8, on: ['first', 'second'], fit: 0.76, max: 2.4, at: [0.62, 0.5] })} marks={[{ from: say('i11', 'hai'), to: Q.road + 0.9, on: 'first', pad: 6 }, { from: say('i11', 'nguồn') + 0.15, to: Q.road + 0.9, on: 'second', pad: 6 }]} pointer={[]} /></Sheet>
        <Callout T={T} n={{ from: two, to: Q.road + 1, x: 96, y: 610, big: '321.909', small: 'người chênh nhau' }} />
      </div>}
      {p3.on && <div style={at0(p3.x)}><Way T={T} /></div>}
      {p4.on && <div style={at0(p4.x)}><Order T={T} /></div>}
      {p5.on && <div style={at0(p5.x)}><Street T={T} /></div>}
      <AbsoluteFill style={{ background: '#071b1d', opacity: out }} />
    </AbsoluteFill>
  )
}
void outCubic
