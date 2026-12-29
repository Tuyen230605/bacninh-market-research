import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion'
import track from '../data/flight-track.json'
import { clamp, glide, hash, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp } from '../lib/ease'
import { at, end, f, HIT, scene, word } from '../timeline'
import { CATEGORY_ICON, FIGURE } from '../ui/art'
import { At, Digits, DISPLAY, INK, Lines, Rise, Slide, TEXT, useT, vn } from '../ui/type'
import { WORDS, type Words } from '../words'

const S = scene('features')
/** The recorded flight over the real map starts 0.2 s before the scene, under the end of the one before. */
export const LEAD = 0.2
const CARD = { x: 76, y: 76 }
type Say = typeof WORDS.features
const note = { fontFamily: TEXT, fontWeight: 700, fontSize: 36, lineHeight: 1.22, letterSpacing: '-0.012em', color: '#3d5a5e' } as const

/** The product's white card. It comes from the edge that it belongs to and leaves the same way. */
const Panel: React.FC<{ T: number; from: number; to: number; w: number; h: number; children: React.ReactNode; grow?: number }> = ({ T, from, to, w, h, children, grow = 0 }) => {
  if (T < from || (T > to && !grow)) return null
  const a = pop(ramp(T, from, from + 0.62)), o = clamp((T - from) / 0.16), b = grow ? 0 : inCubic(ramp(T, to - 0.3, to))
  return (
    <div style={{ position: 'absolute', left: lerp(CARD.x, -60, grow), top: lerp(CARD.y, -60, grow), width: lerp(w, 2040, grow), height: lerp(h, 1200, grow), borderRadius: 34 * (1 - grow), background: grow ? `color-mix(in srgb, #eef3f1 ${Math.round(grow * 100)}%, #fff)` : '#fff', boxShadow: '0 24px 70px rgba(16,41,46,.2), 0 2px 8px rgba(16,41,46,.08)', transform: `translateX(${(a - 1) * 190 - b * 240}px)`, opacity: o * (1 - b), overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 44, top: 36, width: w - 88, opacity: 1 - clamp(grow * 6) }}>{children}</div>
    </div>
  )
}
const Ask: React.FC<{ T: number; from: number; text: string }> = ({ T, from, text }) => <Rise text={text} t={T} from={from} size={83} color={INK.ink} gap={0.06} />
/** A label that stays on its place while the camera moves. */
const Pin: React.FC<{ T: number; from: number; to: number; p: [number, number]; text: string; rise?: number; tone?: string }> = ({ T, from, to, p, text, rise = 120, tone = INK.ink }) => {
  const a = outExpo(ramp(T, from, from + 0.4)), b = pop(ramp(T, from + 0.14, from + 0.62)), o = 1 - ramp(T, to - 0.2, to)
  if (T < from || T > to) return null
  return (
    <div style={{ position: 'absolute', left: p[0], top: p[1], opacity: o }}>
      <i style={{ position: 'absolute', left: -2.5, top: -rise * a, width: 5, height: rise * a, background: tone, borderRadius: 3 }} />
      <i style={{ position: 'absolute', left: -13, top: -13, width: 26, height: 26, borderRadius: 13, background: INK.sun, border: `5px solid ${tone}`, transform: `scale(${a})`, boxSizing: 'border-box' }} />
      <div style={{ position: 'absolute', left: 0, bottom: rise - 6, transform: `translateX(-50%) scale(${b})`, transformOrigin: '50% 100%', opacity: clamp((T - from - 0.14) / 0.1), background: tone, color: '#fff', fontFamily: TEXT, fontWeight: 700, fontSize: 38, letterSpacing: '-0.012em', padding: '12px 26px 14px', borderRadius: 18, whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(16,41,46,.28)' }}>{text}</div>
    </div>
  )
}
/** One square kilometre with the people who live on it: one figure is a hundred. */
const Square: React.FC<{ T: number; from: number; n: number; size: number; ground: string; figure: string }> = ({ T, from, n, size, ground, figure }) => {
  const cols = 8, h = size / 7.35, w = h / 2, a = pop(ramp(T, from, from + 0.5))
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block', transform: `scale(${a})`, opacity: clamp((T - from) / 0.1), overflow: 'visible' }}>
      <rect width={size} height={size} rx="22" fill={ground} />
      {Array.from({ length: Math.ceil(n) }, (_, i) => {
        const c = i % cols, r = Math.floor(i / cols), k = pop(ramp(T, from + 0.18 + i * 0.013 + hash(i) * 0.05, from + 0.5 + i * 0.013 + hash(i) * 0.05)), part = Math.min(1, n - i)
        const x = n < 2 ? size / 2 : (size / cols) * (c + 0.5), y = n < 2 ? size / 2 + h / 2 : (size - 14) / 7 * (r + 1) + 3
        return k > 0 ? (
          <g key={i} transform={`translate(${x} ${y}) scale(${(h / 30) * k * 0.94}) translate(-7.5 -30)`}>
            {part < 1 && <path d={FIGURE} fill={figure} opacity="0.25" />}
            <path d={FIGURE} fill={figure} style={part < 1 ? { clipPath: `inset(${(1 - part) * 100}% 0 0 0)` } : undefined} />
          </g>
        ) : null
      })}
      <text fontSize="0" x={w}> </text>
    </svg>
  )
}
const People: React.FC<{ T: number; W: Say }> = ({ T, W }) => {
  const t1 = at('4a2') - 0.05, t2 = word('4a3', 5) - 0.1, t3 = word('4a3', 2)
  const count = (from: number, to: number, d: number) => Math.round(to * outCubic(ramp(T, from, from + d)))
  const Col: React.FC<{ t: number; n: number; to: number; who: string; ground: string; figure: string }> = ({ t, n, to, who, ground, figure }) => (
    <div style={{ width: 264 }}>
      <Square T={T} from={t} n={n} size={264} ground={ground} figure={figure} />
      <Slide t={T} from={t + 0.1} dy={16}>
        <div style={{ marginTop: 24, height: 88 }}><Digits value={vn(count(t, to, 0.8))} size={88} color={INK.ink} /></div>
        <div style={{ ...note, fontSize: 33 }}>người/km²<br /><b style={{ color: INK.teal, fontWeight: 800 }}>{who}</b></div>
      </Slide>
    </div>
  )
  return (
    <Panel T={T} from={at('4a1') - 0.3} to={HIT.road - 0.02} w={704} h={lerp(176, 664, glide(ramp(T, t1 - 0.3, t1 + 0.32)))}>
      <Ask T={T} from={at('4a1') - 0.12} text={W.people} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 30, position: 'relative' }}>
        <Col t={t1} n={56.12} to={5612} who={W.crowded} ground="#0d7f77" figure="#ffffff" />
        <Col t={t2} n={0.57} to={57} who={W.empty} ground="#bfead9" figure="#0b5a55" />
        <div style={{ position: 'absolute', left: 308 - 74, top: 132 - 74, width: 148, height: 148, borderRadius: 74, background: INK.sun, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${pop(ramp(T, t3, t3 + 0.5))})`, opacity: clamp((T - t3) / 0.08), boxShadow: '0 12px 30px rgba(16,41,46,.25)', fontFamily: DISPLAY, fontWeight: 800, color: INK.ink, lineHeight: 0.86 }}>
          <span style={{ fontSize: 76 }}>98</span><span style={{ fontSize: 40 }}>LẦN</span>
        </div>
      </div>
    </Panel>
  )
}
const Roads: React.FC<{ T: number; W: Say }> = ({ T, W }) => {
  const t = at('4b2') - 0.1, n = Math.round(29554 * outCubic(ramp(T, t, t + 1.9))), t2 = at('4b3')
  return (
    <Panel T={T} from={HIT.road + 0.02} to={HIT.poi - 0.02} w={704} h={lerp(176, 482, glide(ramp(T, t - 0.25, t + 0.3)))}>
      <Ask T={T} from={HIT.road + 0.16} text={W.roads} />
      <Slide t={T} from={t} dy={26} style={{ marginTop: 40 }}>
        <div style={{ height: 160 }}><Digits value={vn(n)} size={196} color={INK.teal} wide={0.56} /></div>
        <div style={{ ...note, marginTop: 14 }}>{W.roadsNote}</div>
      </Slide>
      <Slide t={T} from={t2} dx={-20} dy={0} style={{ ...note, color: INK.ink, display: 'flex', gap: 14, alignItems: 'center', marginTop: 8 }}>
        <i style={{ width: 46 * outExpo(ramp(T, t2, t2 + 0.6)), height: 8, borderRadius: 4, background: INK.sun }} />{W.alley}
      </Slide>
    </Panel>
  )
}
const KINDS: [string, string, number, number][] = [['retail', 'Mua sắm', 826, word('4c1', 0)], ['education', 'Giáo dục', 619, word('4c1', 1)], ['finance', 'Tài chính', 171, word('4c2', 0)], ['food', 'Ăn uống', 554, word('4c3', 0)]]
const Places: React.FC<{ T: number; W: Say }> = ({ T, W }) => {
  const t = at('4c4') - 0.05, n = Math.round(3976 * outCubic(ramp(T, t, t + 1.5))), k = glide(ramp(T, t - 0.25, t + 0.35))
  return (
    <Panel T={T} from={HIT.poi + 0.02} to={HIT.site - 0.02} w={704} h={KINDS.reduce((h, q) => h + 96 * glide(ramp(T, q[3] - 0.34, q[3] + 0.2)), 176) + 164 * k}>
      <Ask T={T} from={HIT.poi + 0.16} text={W.places} />
      <div style={{ marginTop: 26 }}>
        {KINDS.map(([id, name, count, from], i) => {
          const a = pop(ramp(T, from - 0.08, from + 0.4))
          return (
            <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 24, height: 90, opacity: clamp((T - from + 0.08) / 0.1), transform: `translateX(${(a - 1) * 60}px)` }}>
              <div style={{ width: 68, height: 68, borderRadius: 34, background: '#db8a0a', display: 'grid', placeItems: 'center', transform: `scale(${a})` }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d={CATEGORY_ICON[id]} /></svg>
              </div>
              <span style={{ ...note, fontSize: 42, color: INK.ink, flex: 1 }}>{name}</span>
              <Slide t={T} from={t + 0.1 + i * 0.07} dx={24} dy={0}><Digits value={vn(count)} size={62} color={INK.ink} /></Slide>
            </div>
          )
        })}
      </div>
      <Slide t={T} from={t} dy={26} style={{ display: 'flex', alignItems: 'flex-end', gap: 22, marginTop: 30, borderTop: '3px solid #e2eae8', paddingTop: 30 }}>
        <div style={{ height: 112 }}><Digits value={vn(n)} size={138} color="#b56f00" wide={0.56} /></div>
        <div style={{ ...note, paddingBottom: 0 }}><Lines text={W.placesNote} /></div>
      </Slide>
    </Panel>
  )
}
const Sites: React.FC<{ T: number; grow: number; W: Say }> = ({ T, grow, W }) => {
  const a = at('4d1') - 0.05, b = at('4d1') + 0.95
  const row = (from: number, n: number, text: string, color: string) => (
    <Slide t={T} from={from} dy={26} style={{ display: 'flex', alignItems: 'center', gap: 26, height: 146 }}>
      <div style={{ width: 274 }}><Digits value={String(Math.round(n * outCubic(ramp(T, from, from + 0.9))))} size={150} color={color} /></div>
      <div style={{ ...note, fontSize: 40, whiteSpace: 'pre' }}>{text}</div>
    </Slide>
  )
  return (
    <Panel T={T} from={HIT.site + 0.02} to={S.to + 0.5} w={724} h={lerp(176, 508, glide(ramp(T, a - 0.25, a + 0.35)))} grow={grow}>
      <Ask T={T} from={HIT.site + 0.16} text={W.sites} />
      <div style={{ marginTop: 34 }}>{row(a, 38, W.zones, '#3e62b4')}{row(b, 246, W.firms, '#3e62b4')}</div>
    </Panel>
  )
}
export const Flight: React.FC<Words<'features'>> = (props) => {
  const W = { ...WORDS.features, ...props }, T = useT() + S.from - LEAD, i = clamp(Math.round((T - S.from + LEAD) * 30), 0, track.length - 1), p = track[i] as unknown as Record<string, [number, number]>
  const on = (k: string): [number, number] => [p[k][0] * 1.5, p[k][1] * 1.5]
  const dusk = inOut(ramp(T, at('4d2') - 0.3, at('4d2') + 1.5)), grow = glide(ramp(T, S.to - 0.42, S.to + 0.1))
  return (
    <AbsoluteFill>
      <Sequence from={0} layout="none"><OffthreadVideo muted src={staticFile('cap/flight.mp4')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: dusk > 0 ? `saturate(${1 + 0.16 * dusk}) contrast(${1 + 0.05 * dusk})` : undefined }} /></Sequence>
      {/* Knocking-off time: the light turns warm and comes from the side. */}
      {dusk > 0 && <><AbsoluteFill style={{ background: 'linear-gradient(205deg, #ff9a3c 0%, #f7b98a 34%, #b9a4c9 72%, #6f79b4 100%)', mixBlendMode: 'multiply', opacity: 0.72 * dusk }} /><AbsoluteFill style={{ background: `radial-gradient(ellipse 62% 70% at ${lerp(112, 92, dusk)}% -6%, rgba(255,214,140,.95), rgba(255,180,90,.28) 46%, transparent 72%)`, mixBlendMode: 'screen', opacity: 0.85 * dusk }} /></>}
      <Pin T={T} from={at('4a2') - 0.1} to={HIT.road - 0.2} p={on('ward')} text={W.pinPeople} rise={150} />
      <Pin T={T} from={HIT.alley + 0.05} to={HIT.poi - 0.05} p={on('alley')} text={W.pinAlley} rise={150} />
      <Pin T={T} from={word('4c1', 1) + 0.2} to={at('4c4') - 0.15} p={on('ring')} text={W.pinRing} rise={74} />
      <Pin T={T} from={at('4d1') + 0.35} to={S.to - 0.35} p={on('zone')} text={W.pinZone} rise={330} />
      <People T={T} W={W} /><Roads T={T} W={W} /><Places T={T} W={W} /><Sites T={T} grow={grow} W={W} />
      <At x={0} y={1042} w={1896} style={{ textAlign: 'right', fontFamily: TEXT, fontWeight: 600, fontSize: 19, color: dusk > 0.5 ? '#fff' : '#4b6266', opacity: ramp(T, S.from + 0.4, S.from + 0.8) * (1 - clamp(grow * 5)) * 0.9 }}>© OpenStreetMap contributors © CARTO</At>
    </AbsoluteFill>
  )
}
void f; void end
