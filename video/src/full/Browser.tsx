import { INK, Logo, TEXT } from '../ui/type'

/** A plain browser window, so that nobody takes the product for a program to install. `w` × `h` is the page inside. */
export const Browser: React.FC<{ w: number; h: number; bar?: number; tab?: string; radius?: number; shadow?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ w, h, bar = 62, tab = 'Bắc Ninh Market Research', radius = 24, shadow = 1, children, style }) => (
  <div style={{ width: w, borderRadius: radius, background: INK.deep, boxShadow: `0 ${50 * shadow}px ${120 * shadow}px rgba(2,14,15,${0.6 * shadow})`, overflow: 'hidden', ...style }}>
    <div style={{ height: bar, background: '#e9efed', display: 'flex', alignItems: 'center', gap: bar * 0.19, padding: `0 ${bar * 0.4}px`, fontFamily: TEXT }}>
      {['#e0685a', '#eab54a', '#5fbf86'].map((c) => <i key={c} style={{ width: bar * 0.27, height: bar * 0.27, borderRadius: bar, background: c }} />)}
      {tab && <div style={{ marginLeft: bar * 0.3, height: bar * 0.76, alignSelf: 'flex-end', background: INK.deep, color: INK.white, borderRadius: `${bar * 0.2}px ${bar * 0.2}px 0 0`, display: 'flex', alignItems: 'center', gap: bar * 0.2, padding: `0 ${bar * 0.45}px 0 ${bar * 0.28}px`, fontSize: bar * 0.42, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}><Logo size={bar * 0.46} />{tab}</div>}
    </div>
    <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden' }}>{children}</div>
  </div>
)
