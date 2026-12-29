import { glide, hash, inOut, outExpo, ramp } from '../lib/ease'
import { INK } from './type'

export interface CursorKey { t: number; p: readonly [number, number] }
/** A pointer that travels between places on a slight arc, presses, and sends out one ring per click. */
export const Cursor: React.FC<{ T: number; keys: CursorKey[]; show: [number, number]; clicks?: number[]; holds?: [number, number][]; size?: number; color?: string }> = ({ T, keys, show, clicks = [], holds = [], size = 46, color = INK.gold }) => {
  if (T < show[0] || T > show[1] + 0.3) return null
  let i = 1
  while (i < keys.length - 1 && T >= keys[i].t) i++
  const a = keys[i - 1], b = keys[i], x = ramp(T, a.t, b.t), k = glide(x), dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], arc = Math.sin(k * Math.PI) * (hash(i) > 0.5 ? 0.07 : -0.07)
  const px = a.p[0] + dx * k - dy * arc, py = a.p[1] + dy * k + dx * arc
  const press = Math.max(0, ...clicks.map((c) => (T < c - 0.09 || T > c + 0.22 ? 0 : T < c ? inOut(ramp(T, c - 0.09, c)) : 1 - inOut(ramp(T, c, c + 0.22)))), ...holds.map(([p, q]) => (T < p - 0.1 || T > q + 0.18 ? 0 : Math.min(1, ramp(T, p - 0.1, p), 1 - ramp(T, q, q + 0.18)))))
  const o = Math.min(ramp(T, show[0], show[0] + 0.15), 1 - ramp(T, show[1], show[1] + 0.25))
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: o, pointerEvents: 'none' }}>
      {clicks.map((c) => { const q = ramp(T, c, c + 0.55); return q > 0 && q < 1 ? <i key={c} style={{ position: 'absolute', left: px - 90, top: py - 90, width: 180, height: 180, borderRadius: 90, border: `5px solid ${color}`, transform: `scale(${0.15 + 0.85 * outExpo(q)})`, opacity: (1 - q) * 0.9, boxSizing: 'border-box' }} /> : null })}
      <svg width={size} height={size * 1.25} viewBox="0 0 24 30" style={{ position: 'absolute', left: px - size * 0.1, top: py - size * 0.08, transform: `scale(${1 - 0.16 * press})`, transformOrigin: '10% 8%', filter: 'drop-shadow(0 6px 9px rgba(2,14,15,.45))', overflow: 'visible' }}>
        <path d="M2.4 2.2 21 17.6l-8.6.9 4.8 9-4 2.1-4.7-9.1-6.1 5.7z" fill="#fff" stroke="#10292e" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
