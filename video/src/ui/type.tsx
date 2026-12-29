import type { CSSProperties, ReactNode } from 'react'
import { useCurrentFrame, useVideoConfig } from 'remotion'
import { inCubic, outExpo, ramp } from '../lib/ease'

/** The product's own type and colours (frontend/src/index.css), larger. */
export const DISPLAY = '"Phudu Variable", sans-serif', TEXT = '"Manrope Variable", sans-serif'
export const INK = { deep: '#0b2729', ink: '#10292e', paper: '#eef3f1', teal: '#006e62', mint: '#9edfc9', sun: '#f2b632', gold: '#ffcb4d', white: '#ffffff', soft: '#b9d0cc' }
export const useT = () => { const f = useCurrentFrame(), { fps } = useVideoConfig(); return f / fps }

export const At: React.FC<{ x: number; y: number; w?: number; z?: number; children: ReactNode; style?: CSSProperties }> = ({ x, y, w, z, children, style }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, zIndex: z, ...style }}>{children}</div>
)
/**
 * Words that rise out of a slit, one after another, and leave the same way. `t` is the second of the shot,
 * `from`/`to` when the first word moves and when the last one has gone.
 */
export const Rise: React.FC<{ text: string; t: number; from: number; to?: number; size: number; color?: string; accent?: Record<number, string>; gap?: number; lead?: number; weight?: number; font?: string; track?: string; align?: CSSProperties['textAlign']; upper?: boolean; dur?: number }> = ({ text, t, from, to = 1e9, size, color = INK.white, accent = {}, gap = 0.07, lead = 0.98, weight = 800, font = DISPLAY, track = '-0.005em', align = 'left', upper = true, dur = 0.7 }) => {
  let n = 0
  const lines = text.split('\n')
  return (
    <div style={{ fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: lead, letterSpacing: track, color, textTransform: upper ? 'uppercase' : 'none', textAlign: align, whiteSpace: 'nowrap' }}>
      {lines.map((l, i) => (
        // Vietnamese capitals carry marks above and below: the slit is taller than the line.
        <div key={i} style={{ overflow: 'hidden', padding: '0.26em 0.06em 0.2em', margin: '-0.26em -0.06em -0.2em' }}>
          {l.split(' ').map((w, j) => {
            const k = n++, a = outExpo(ramp(t, from + k * gap, from + k * gap + dur)), b = inCubic(ramp(t, to - 0.32 + k * 0.03, to + k * 0.03))
            return <span key={j} style={{ display: 'inline-block', transform: `translateY(${(1 - a) * 128 - b * 128}%) rotate(${(1 - a) * 5}deg)`, transformOrigin: '0 100%', color: accent[k], opacity: a > 0.001 && b < 0.999 ? 1 : 0, marginRight: j < l.split(' ').length - 1 ? '0.24em' : 0 }}>{w}</span>
          })}
        </div>
      ))}
    </div>
  )
}
/** Text with its own line breaks. */
export const Lines: React.FC<{ text: string }> = ({ text }) => <>{text.split('\n').map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</>
export const vn = (n: number, digits = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })
/** A number whose digits keep their width while it counts. */
export const Digits: React.FC<{ value: string; size: number; color?: string; weight?: number; font?: string; wide?: number }> = ({ value, size, color = INK.white, weight = 800, font = DISPLAY, wide = 0.565 }) => (
  <span style={{ fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 0.9, color, whiteSpace: 'nowrap', display: 'inline-flex' }}>
    {[...value].map((c, i) => <span key={i} style={{ display: 'inline-block', width: /\d/.test(c) ? `${wide}em` : undefined, textAlign: 'center' }}>{c}</span>)}
  </span>
)
/** Small line of text that slides in from the side it belongs to. */
export const Slide: React.FC<{ t: number; from: number; to?: number; dx?: number; dy?: number; dur?: number; children: ReactNode; style?: CSSProperties }> = ({ t, from, to = 1e9, dx = 0, dy = 26, dur = 0.55, children, style }) => {
  const a = outExpo(ramp(t, from, from + dur)), b = inCubic(ramp(t, to - 0.28, to))
  return <div style={{ opacity: Math.min(1, a * 1.4) * (1 - b), transform: `translate(${(1 - a) * dx}px, ${(1 - a) * dy - b * 14}px)`, ...style }}>{children}</div>
}
export const Logo: React.FC<{ size: number; k?: number; style?: CSSProperties }> = ({ size, k = 1, style }) => {
  // The mark is the product's six sheets in small: three pieces that land on each other.
  const p = (i: number) => outExpo(ramp(k, i * 0.2, i * 0.2 + 0.6))
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', overflow: 'visible', ...style }}>
      <rect width="40" height="40" rx="12" fill={INK.teal} opacity={Math.min(1, k * 4)} />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 27l14 8 14-8" stroke="#fff" strokeWidth="2.3" transform={`translate(0 ${(1 - p(0)) * -9})`} opacity={Math.min(1, p(0) * 1.5)} />
        <path d="m6 21 14 8 14-8" stroke="#fff" strokeWidth="2.3" transform={`translate(0 ${(1 - p(1)) * -12})`} opacity={Math.min(1, p(1) * 1.5)} />
        <path d="M6 15 20 7l14 8-14 8z" fill="#b0f6cf" transform={`translate(0 ${(1 - p(2)) * -14})`} opacity={Math.min(1, p(2) * 1.5)} />
        <circle cx="20" cy="15" r={3.1 * outExpo(ramp(k, 0.72, 1))} fill={INK.teal} />
      </g>
    </svg>
  )
}
