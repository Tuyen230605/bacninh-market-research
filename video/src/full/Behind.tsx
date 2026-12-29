import { AbsoluteFill, Img, staticFile } from 'remotion'
import { clamp, glide, hash, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp } from '../lib/ease'
import { Digits, DISPLAY, INK, Rise, TEXT } from '../ui/type'
import { Browser } from './Browser'
import proof from './data/proof.json'
import { at, end, say, scene } from './timeline'

/** Behind the scenes: one long wall that the camera walks along. Every figure on it comes from the project's own reports (`data/proof.json`). */
const S = scene('behind')
const Q = { flip: say('i1', 'sau') - 0.45, belt: at('i2') - 0.7, gate: at('i3') - 0.75, seal: at('i4') - 0.75, earth: at('i5') - 0.75, clock: at('i6') - 0.75, tests: at('i7') - 0.75, one: at('i8') - 0.75 }
export const BEHIND = Q
const W = 1920, H = 896
/** Places on the wall, in pictures: across, down. */
const SPOT: { t: number; x: number; y: number; s: number }[] = [
  { t: S.from, x: 0, y: 0, s: 1 }, { t: Q.belt, x: 1, y: 0, s: 1 }, { t: Q.gate, x: 1, y: 0, s: 1 }, { t: Q.seal, x: 2.3, y: 0.1, s: 1 }, { t: Q.earth, x: 2.3, y: 1.3, s: 1 }, { t: Q.clock, x: 3.5, y: 1.2, s: 1 }, { t: Q.tests, x: 3.5, y: 0, s: 1 }, { t: Q.one, x: 4.7, y: 0.15, s: 1 },
]
function eye(T: number) {
  let c = { x: SPOT[0].x, y: SPOT[0].y, s: 1 }
  for (let i = 1; i < SPOT.length; i++) {
    const k = glide(ramp(T, SPOT[i].t - 0.1, SPOT[i].t + 0.75)); if (k <= 0) break
    const a = SPOT[i - 1], b = SPOT[i], far = Math.hypot(b.x - a.x, b.y - a.y) ? 1 : 0
    c = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: 1 - 0.2 * Math.sin(k * Math.PI) * far }
  }
  return c
}
const line = 'rgba(158,223,201,.32)'
const Spot: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => <div style={{ position: 'absolute', left: x * W, top: y * H, width: W, height: H }}>{children}</div>
const text = (size: number, color: string = INK.white, weight = 700) => ({ fontFamily: TEXT, fontWeight: weight, fontSize: size, lineHeight: 1.22, color, letterSpacing: '-0.012em' }) as const
const big = (size: number, color: string = INK.white) => ({ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.02, color, textTransform: 'uppercase', letterSpacing: '-0.005em' }) as const

/** The page turns round, and on its back are the lines it hangs on. */
const Flip: React.FC<{ T: number }> = ({ T }) => {
  const come = outCubic(ramp(T, S.from - 0.4, S.from + 0.55)), k = inOut(ramp(T, Q.flip, Q.flip + 1.0)), a = k * 180, front = a < 90
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2600, perspectiveOrigin: '50% 48%' }}>
      <div style={{ position: 'absolute', left: 300, top: 66, transform: `translateY(${(1 - come) * 700}px) rotateY(${front ? a : a - 180}deg) scale(${1 - 0.12 * Math.sin(k * Math.PI)})`, transformOrigin: '50% 50%' }}>
        {front ? <Browser w={1320} h={616}><Img src={staticFile('cap/full/still-work.jpg')} style={{ width: '100%', height: '100%' }} /></Browser> : (
          <div style={{ width: 1320, height: 678, borderRadius: 24, background: '#0c3336', boxShadow: `inset 0 0 0 4px ${line}, 0 50px 120px rgba(2,14,15,.6)`, position: 'relative' }}>
            <svg width={1320} height={678} style={{ position: 'absolute', inset: 0 }} fill="none" stroke={INK.mint} strokeWidth={4} strokeLinecap="round">
              {['M0 62H1320', 'M300 62V678', 'M1000 62V678', 'M40 130H250', 'M40 190H220', 'M40 250H250', 'M40 310H190', 'M1040 130H1270', 'M1040 330H1270', 'M1040 390H1220', 'M1040 450H1270'].map((d, i) => <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - inOut(ramp(T, Q.flip + 0.5 + i * 0.03, Q.flip + 1.1 + i * 0.03))} opacity={0.55} />)}
              {[[650, 370, 210], [650, 370, 130], [650, 370, 60]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - inOut(ramp(T, Q.flip + 0.6 + i * 0.1, Q.flip + 1.4 + i * 0.1))} stroke={i ? INK.mint : INK.gold} />)}
              {[0, 1, 2, 3, 4, 5].map((i) => <path key={'w' + i} d={`M${200 + i * 184} 678 C${200 + i * 184} 760 ${1320 + i * 60} 620 1700 ${560 + i * 14}`} stroke={i % 2 ? INK.gold : INK.mint} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - inOut(ramp(T, Q.flip + 0.8 + i * 0.05, Q.flip + 1.7))} opacity={0.7} />)}
            </svg>
          </div>
        )}
      </div>
    </div>
  )
}
const STEPS = [
  { w: 'lập', name: 'Danh mục', icon: 'M14 12h36v40H14zM22 24h20M22 33h20M22 42h12' }, { w: 'trích', name: 'Trích bản đồ', icon: 'M8 18l16-7 16 7 16-7v35l-16 7-16-7-16 7zM24 11v35M40 18v35' },
  { w: 'biến', name: 'Biến đổi', icon: 'M12 24h34l-9-9M52 40H18l9 9' }, { w: 'phát', name: 'Phát hành', icon: 'M10 22l22-11 22 11v22L32 55 10 44zM10 22l22 11 22-11M32 33v22' }, { w: 'kiểm', name: 'Kiểm tra', icon: 'M12 33l14 14 27-30' },
]
const GX = (i: number) => 196 + i * 382, BELT = 610
/** Rows of data on the belt. One in six does not belong to the province and drops out at the third gate. */
const Belt: React.FC<{ T: number }> = ({ T }) => {
  const speed = 250, gap = 92, zoom = glide(ramp(T, Q.gate - 0.1, Q.gate + 0.8)), first = Math.floor((-((T - S.from) * speed) - 400) / gap)
  const stop = T
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${(600 - GX(2) * 1.32) * zoom}px, ${-138 * zoom}px) scale(${1 + 0.32 * zoom})` }}>
      <div style={{ position: 'absolute', left: -900, width: 3900, top: BELT + 42, height: 16, borderRadius: 8, background: '#1a5053' }} />
      {Array.from({ length: 60 }, (_, i) => <i key={i} style={{ position: 'absolute', left: -900 + ((i * 66 + (stop - S.from) * speed) % 3900), top: BELT + 47, width: 30, height: 6, borderRadius: 3, background: 'rgba(158,223,201,.28)' }} />)}
      {Array.from({ length: 46 }, (_, j) => {
        const n = first + j, x = n * gap + (T - S.from) * speed + 200, bad = ((n % 6) + 6) % 6 === 2, gate = GX(2) + 40, late = (x - gate) / speed
        if (x < -700 || x > 2500 || (bad && late > 1.4)) return null
        const drop = bad && late > 0 ? late : 0, done = x > GX(2) + 40, y = BELT - 14 + drop * drop * 620 - (drop > 0 ? Math.sin(Math.min(1, drop * 2) * Math.PI) * 40 : 0)
        return <span key={n} style={{ position: 'absolute', left: x - 26 + drop * 60, top: y, width: 52, height: 52, borderRadius: 13, background: bad && late > -0.35 ? '#c8502b' : done ? INK.sun : '#3f8f86', transform: `rotate(${drop * 160}deg)`, opacity: drop > 0 ? 1 - ramp(y, 770, 850) : 1, display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(2,14,15,.35)' }}>
          <svg width={30} height={30} viewBox="0 0 30 30" fill="none" stroke={bad && late > -0.35 ? '#fff' : done ? INK.ink : '#d6f3ea'} strokeWidth={4} strokeLinecap="round">{bad && late > -0.35 ? <path d="M7 7l16 16M23 7L7 23" /> : <path d="M5 9h20M5 16h20M5 23h12" />}</svg>
        </span>
      })}
      {STEPS.map((q, i) => {
        const t = say('i2', q.w), k = pop(ramp(T, t - 0.06, t + 0.4)), on = T >= t - 0.06, come = outExpo(ramp(T, Q.belt + 0.05 + i * 0.07, Q.belt + 0.75 + i * 0.07))
        return <div key={i} style={{ position: 'absolute', left: GX(i) - 166, top: 150, width: 332, opacity: i > 2 ? 1 - 0.9 * zoom : 1, transform: `translateY(${(1 - come) * -420}px)` }}>
          <div style={{ height: 300, borderRadius: 34, background: on ? '#eef3f1' : '#12484a', boxShadow: '0 26px 60px rgba(2,14,15,.45)', transform: `scale(${on ? 0.94 + 0.06 * k : 0.94})`, padding: '26px 30px', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ ...big(96, on ? INK.teal : '#5f9d95') }}>{i + 1}</span>
              <svg width={96} height={96} viewBox="0 0 64 64" fill="none" stroke={on ? INK.ink : '#5f9d95'} strokeWidth={4.2} strokeLinejoin="round" strokeLinecap="round"><path d={q.icon} /></svg>
            </div>
            <div style={{ ...text(40, on ? INK.ink : '#8fc3ba', 800), position: 'absolute', left: 30, bottom: 26, whiteSpace: 'nowrap' }}>{q.name}</div>
          </div>
          {[34, 278].map((x) => <i key={x} style={{ position: 'absolute', left: x, top: 292, width: 20, height: BELT - 150 - 236, background: on ? '#d5e2de' : '#12484a' }} />)}
          <i style={{ position: 'absolute', left: 153, top: 306, width: 26, height: 26, borderRadius: 13, background: on ? '#5fd6b4' : '#2a6a69', boxShadow: on ? '0 0 26px #5fd6b4' : undefined }} />
        </div>
      })}
    </div>
  )
}
/** What was thrown out, and why. */
const Reject: React.FC<{ T: number }> = ({ T }) => {
  const t = say('i3', 'dòng') - 0.1, n = Math.round(proof.rejected * outCubic(ramp(T, t, t + 1.3))), a = outExpo(ramp(T, t - 0.1, t + 0.6)), h = say('i3', 'không') - 0.05, b = outExpo(ramp(T, h, h + 0.55)), out = inOut(ramp(T, Q.seal - 0.15, Q.seal + 0.2))
  return a <= 0 ? null : (
    <div style={{ position: 'absolute', left: 1090, top: 96, width: 712, opacity: Math.min(1, a * 1.4) * (1 - out), transform: `translateX(${(1 - a) * 90}px)`, background: 'rgba(8,31,33,.95)', borderRadius: 34, padding: '34px 44px 40px', boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(2,14,15,.55)' }}>
      <Digits value={n.toLocaleString('de-DE')} size={148} color="#ff9a6e" wide={0.56} />
      <div style={{ ...text(42), marginTop: 18 }}>dòng bị loại ở bản dữ liệu này</div>
      <div style={{ ...text(38, INK.mint, 600), marginTop: 8 }}>Lý do: nằm ngoài Bắc Ninh</div>
      <div style={{ ...text(42, INK.gold, 800), marginTop: 24, paddingTop: 22, borderTop: '2px solid rgba(158,223,201,.22)', opacity: b, transform: `translateY(${(1 - b) * 18}px)`, display: 'flex', alignItems: 'center', gap: 18 }}>
        <svg width={48} height={48} viewBox="0 0 48 48" fill="none" stroke={INK.gold} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"><path d="M10 38l3-11L32 8l8 8-19 19zM6 6l36 36" /></svg>Không sửa tay
      </div>
    </div>
  )
}
const Seals: React.FC<{ T: number }> = ({ T }) => {
  const t = Q.seal + 0.45, again = say('i4', 'chạy') - 0.1, hit = say('i4', 'trùng') - 0.05, k = ramp(T, hit, hit + 0.42), all = proof.files
  return (
    <>
      {[0, 1].map((c) => <div key={c} style={{ position: 'absolute', left: 118 + c * 640, top: 70, width: 600 }}>
        <div style={{ ...big(54, c ? INK.gold : INK.mint), opacity: outExpo(ramp(T, c ? again : t, (c ? again : t) + 0.5)) }}>{c ? 'Chạy lại' : 'Lần đầu'}</div>
        {all.map(([name, sum], i) => { const s = (c ? again + 0.1 : t + 0.1) + i * 0.055, a = outExpo(ramp(T, s, s + 0.45)); return <div key={i} style={{ ...text(34, INK.white, 600), marginTop: i ? 8 : 26, height: 46, display: 'flex', alignItems: 'center', justifyContent: c ? 'flex-start' : 'space-between', opacity: a, transform: `translateX(${(1 - a) * (c ? 60 : -60)}px)`, borderBottom: '2px solid rgba(158,223,201,.14)' }}>
          <span style={{ color: INK.soft, fontSize: 32 }}>{c ? '' : name}</span><span style={{ fontFamily: 'ui-monospace, "DejaVu Sans Mono", monospace', color: c ? INK.gold : INK.mint, fontSize: 34, letterSpacing: 0, marginRight: c ? 34 : 0 }}>{sum}</span>
          {c === 1 && <svg width={38} height={38} viewBox="0 0 38 38" fill="none" stroke="#5fd6b4" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"><path d="M7 20l8 8L31 10" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(T, s + 0.4, s + 0.65)} /></svg>}
        </div> })}
      </div>)}
      <div style={{ position: 'absolute', left: 1420, top: 250, width: 396, height: 396, borderRadius: 198, background: '#c8502b', opacity: clamp(k * 6), transform: `scale(${1 + (1 - outCubic(k)) * 1.5}) rotate(-9deg)`, boxShadow: `inset 0 0 0 12px #c8502b, inset 0 0 0 18px rgba(255,255,255,.55), 0 ${20 + 40 * (1 - k)}px 70px rgba(2,14,15,.55)`, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div><div style={big(140)}>12/12</div><div style={{ ...text(44, '#fff', 800), marginTop: 2 }}>trùng khớp</div></div>
      </div>
    </>
  )
}
/** The surface bends; the paper does not. */
const Earth: React.FC<{ T: number }> = ({ T }) => {
  const t = Q.earth, R = 1500, cx = 960, cy = 560 + R, a0 = -0.46, a1 = 0.46, p = (a: number, r = R) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r] as const
  const arc = inOut(ramp(T, say('i5', 'độ') - 0.2, say('i5', 'độ') + 0.8)), flat = inOut(ramp(T, say('i5', 'chứ') - 0.05, say('i5', 'chứ') + 0.6)), cross = outExpo(ramp(T, say('i5', 'giấy') - 0.02, say('i5', 'giấy') + 0.4)), [ax, ay] = p(a0), [bx, by] = p(a1), grow = outExpo(ramp(T, t + 0.1, t + 1))
  const path = (r: number) => { const [x0, y0] = p(a0, r), [x1, y1] = p(a1, r); return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}` }
  return (
    <>
      <svg width={W} height={H + 200} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs><radialGradient id="earth" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={R}><stop offset="0.72" stopColor="#0d3d3f" stopOpacity="0" /><stop offset="0.9" stopColor="#12585a" stopOpacity=".75" /><stop offset="1" stopColor="#1f8d80" /></radialGradient><clipPath id="floor"><rect x={-600} y={-300} width={3200} height={H + 300} /></clipPath></defs>
        <g clipPath="url(#floor)" opacity={grow}>
          <circle cx={cx} cy={cy + (1 - grow) * 200} r={R} fill="url(#earth)" />
          {[-0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7].map((m, i) => <path key={i} d={`M${p(m)[0]} ${p(m)[1]}Q${cx + Math.sin(m) * R * 0.8} ${cy - R * 0.86} ${cx + Math.sin(m) * R * 0.52} ${cy - R * 0.6}`} stroke="rgba(158,223,201,.22)" strokeWidth={3} fill="none" />)}
          {[0.965, 0.9, 0.82].map((m, i) => <path key={'p' + i} d={`M${p(-0.9, R * m)[0]} ${p(-0.9, R * m)[1]}A${R * m} ${R * m} 0 0 1 ${p(0.9, R * m)[0]} ${p(0.9, R * m)[1]}`} stroke="rgba(158,223,201,.22)" strokeWidth={3} fill="none" />)}
        </g>
        <path d={`M${ax} ${ay}L${bx} ${by}`} stroke="#9fb5b2" strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" opacity={flat} />
        <path d={path(R)} fill="none" stroke={INK.gold} strokeWidth={13} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - arc} />
        {[[ax, ay], [bx, by]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(${pop(ramp(T, t + 0.5 + i * 0.12, t + 0.95 + i * 0.12))})`}><circle r={26} fill={INK.gold} /><circle r={11} fill={INK.ink} /></g>)}
        <g transform="translate(960 694)" opacity={cross} stroke="#ff8a5c" strokeWidth={12} strokeLinecap="round"><path d="M-26 -26L26 26M26 -26L-26 26" /></g>
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center' }}><Rise text="Đo theo mặt cong" t={T} from={t + 0.35} size={124} align="center" /></div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 748, textAlign: 'center', ...text(42, '#c9d8d5'), opacity: flat }}>Đo thẳng trên giấy phẳng thì lệch</div>
    </>
  )
}
const Clock: React.FC<{ T: number }> = ({ T }) => {
  const t = say('i6', 'mất') - 0.1, k = ramp(T, t, t + 0.36), n = 36.3 * k, done = pop(ramp(T, t + 0.36, t + 0.8)), R = 268, come = outExpo(ramp(T, Q.clock + 0.2, Q.clock + 1)), a = (k * 36.3 / 1000) * 360 * 5
  const at0 = (deg: number, r: number) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r]
  return (
    <>
      <svg width={760} height={800} viewBox="-380 -420 760 800" style={{ position: 'absolute', left: 96, top: 58, transform: `scale(${0.8 + 0.2 * come}) rotate(${(1 - come) * -30}deg)`, opacity: come, overflow: 'visible' }}>
        <rect x={-34} y={-388} width={68} height={74} rx={16} fill={INK.sun} transform={`translate(0 ${T > t - 0.12 && T < t + 0.02 ? 14 : 0})`} /><circle r={R + 48} fill="#eef3f1" /><circle r={R + 18} fill="#0d3638" />
        {Array.from({ length: 40 }, (_, i) => { const [x, y] = at0(i * 9, R - 4), [u, v] = at0(i * 9, R - (i % 5 ? 26 : 48)); return <path key={i} d={`M${x} ${y}L${u} ${v}`} stroke={INK.mint} strokeWidth={i % 5 ? 4 : 8} strokeLinecap="round" opacity={i % 5 ? 0.45 : 0.9} /> })}
        <path d={`M0 0L${at0(0, R - 60).join(' ')}A${R - 60} ${R - 60} 0 0 1 ${at0(90, R - 60).join(' ')}Z`} fill="rgba(242,182,50,.2)" /><path d={`M0 0L${at0(0, R - 60).join(' ')}A${R - 60} ${R - 60} 0 0 1 ${at0(Math.max(0.1, a), R - 60).join(' ')}Z`} fill={INK.sun} />
        <path d={`M0 0L${at0(a, R - 34).join(' ')}`} stroke="#fff" strokeWidth={12} strokeLinecap="round" /><circle r={22} fill="#fff" />
      </svg>
      <div style={{ position: 'absolute', left: 900, top: 160 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 30, transform: `scale(${1 + 0.06 * Math.sin(clamp(done) * Math.PI)})`, transformOrigin: '0 100%' }}><Digits value={n.toFixed(1).replace('.', ',')} size={320} color={INK.gold} wide={0.56} /><span style={{ ...text(64, INK.gold, 800), paddingBottom: 26 }}>mili giây</span></div>
        <div style={{ ...text(46), marginTop: 56, opacity: come }}>Đếm xong một vòng bán kính 1 km</div>
        <div style={{ ...text(38, INK.mint, 600), marginTop: 14, opacity: outExpo(ramp(T, t + 0.4, t + 1)) }}>95 trong 100 lần đo nhanh hơn mức này,<br />máy chủ và trình duyệt chung một máy</div>
      </div>
    </>
  )
}
const Tests: React.FC<{ T: number }> = ({ T }) => {
  const t = at('i7') - 0.1, d = 1.9, n = Math.round(132 * inOut(ramp(T, t, t + d)))
  return (
    <>
      <div style={{ position: 'absolute', left: 118, top: 90, display: 'flex', alignItems: 'flex-end', gap: 36 }}><Digits value={String(n)} size={300} color="#7fe0b8" wide={0.56} /><div style={{ ...text(58, INK.white, 800), paddingBottom: 26 }}>bài kiểm thử<br />tự động</div></div>
      <div style={{ position: 'absolute', left: 118, top: 476, width: 1684, display: 'grid', gridTemplateColumns: 'repeat(22, 1fr)', gap: 14 }}>
        {Array.from({ length: 132 }, (_, i) => { const on = i < n, s = t + d * (0.5 - Math.sin(Math.asin(1 - (2 * i) / 132) / 3)), k = pop(ramp(T, s, s + 0.35)), come = outExpo(ramp(T, Q.tests + 0.2 + hash(i) * 0.4, Q.tests + 0.9 + hash(i) * 0.4)); return <span key={i} style={{ height: 50, borderRadius: 14, background: on ? '#2f9e78' : 'rgba(158,223,201,.13)', transform: `scale(${come * (on ? 0.8 + 0.2 * k : 0.8)})`, display: 'grid', placeItems: 'center' }}>{on && <svg width={30} height={30} viewBox="0 0 30 30" fill="none" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round"><path d="M6 16l6 6L24 8" /></svg>}</span> })}
      </div>
    </>
  )
}
const CMD = 'scripts/run_demo.sh'
const One: React.FC<{ T: number }> = ({ T }) => {
  const t = at('i8') - 0.1, n = Math.floor(CMD.length * ramp(T, t, t + 1.2)), go = say('i8', 'đúng') + 0.1, k = outExpo(ramp(T, go, go + 0.8)), on = T % 0.9 < 0.55 || n < CMD.length
  return (
    <>
      <div style={{ position: 'absolute', left: 150, top: 120, width: 1180, height: 500, borderRadius: 28, background: '#061718', boxShadow: `inset 0 0 0 3px ${line}, 0 40px 110px rgba(2,14,15,.6)` }}>
        <div style={{ display: 'flex', gap: 14, padding: '26px 30px' }}>{['#e0685a', '#eab54a', '#5fbf86'].map((c) => <i key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}</div>
        <div style={{ padding: '46px 54px', fontFamily: 'ui-monospace, "DejaVu Sans Mono", monospace', fontSize: 66, color: '#fff' }}><span style={{ color: '#5fd6b4' }}>$ </span>{CMD.slice(0, n)}<i style={{ display: 'inline-block', width: 34, height: 66, background: INK.gold, verticalAlign: '-12px', marginLeft: 6, opacity: on ? 1 : 0 }} /></div>
      </div>
      <div style={{ position: 'absolute', left: 760, top: 250, transform: `translateY(${(1 - k) * 130}px) scale(${0.7 + 0.3 * k})`, transformOrigin: '20% 100%', opacity: clamp((T - go) / 0.12) }}><Browser w={1040} h={485}><Img src={staticFile('cap/full/still-home.jpg')} style={{ width: '100%', height: '100%' }} /></Browser></div>
    </>
  )
}
export const Behind: React.FC<{ T: number; from: number }> = ({ T }) => {
  const c = eye(T), n = (i: number) => T > SPOT[i].t - 0.3 && T < (SPOT[i + 1]?.t ?? 1e9) + 1, enter = inOut(ramp(T, S.from - 0.4, S.from + 0.1)), out = inCubic(ramp(T, S.to - 0.4, S.to + 0.1))
  return (
    <AbsoluteFill style={{ background: '#0a2a2c', opacity: enter, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '960px 448px', transform: `scale(${c.s * (1 + 0.25 * out)}) translate(${-c.x * W}px, ${-c.y * H}px)` }}>
        <div style={{ position: 'absolute', left: -W * 0.5, top: -H * 0.6, width: W * 6.8, height: H * 3.6, backgroundImage: `linear-gradient(rgba(158,223,201,.07) 2px, transparent 2px), linear-gradient(90deg, rgba(158,223,201,.07) 2px, transparent 2px)`, backgroundSize: '96px 96px' }} />
        {T < Q.belt + 1 && <Spot x={0} y={0}><Flip T={T} /></Spot>}
        {T > Q.belt - 0.3 && T < Q.seal + 1 && <Spot x={1} y={0}><Belt T={T} /><Reject T={T} /></Spot>}
        {n(3) && <Spot x={2.3} y={0.1}><Seals T={T} /></Spot>}
        {n(4) && <Spot x={2.3} y={1.3}><Earth T={T} /></Spot>}
        {n(5) && <Spot x={3.5} y={1.2}><Clock T={T} /></Spot>}
        {n(6) && <Spot x={3.5} y={0}><Tests T={T} /></Spot>}
        {T > Q.one - 0.3 && <Spot x={4.7} y={0.15}><One T={T} /></Spot>}
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 85% at 50% 42%, transparent 50%, rgba(5,22,24,.6) 100%)' }} />
    </AbsoluteFill>
  )
}
void end
