import { flushSync } from 'react-dom'
import { create } from 'zustand'
import type { MapAdapter } from '../map/MapAdapter'
import { useMotion } from './motion'

export type Screen = 'tour' | 'review' | 'chance' | 'work'
export const SCREENS: { id: Screen; label: string; hash: string }[] = [
  { id: 'tour', label: 'Hành trình', hash: '#/' },
  { id: 'review', label: 'Mạnh, yếu', hash: '#/manh-yeu' },
  { id: 'chance', label: 'Cơ hội', hash: '#/co-hoi' },
  { id: 'work', label: 'Phân tích', hash: '#/phan-tich' },
]
const read = (): Screen => SCREENS.find((s) => s.hash === location.hash)?.id ?? 'tour'

/** Which screen is open, and the one map that all screens share. */
export const useScreen = create<{ screen: Screen; map: MapAdapter | null; home: number }>(() => ({ screen: read(), map: null, home: 0 }))

function change(screen: Screen) {
  if (useScreen.getState().screen === screen) return
  const apply = () => { flushSync(() => useScreen.setState({ screen })) }
  // The browser blends the two screens; without support, or with motion off, the change is immediate.
  if (useMotion.getState().active && document.startViewTransition && !document.hidden) {
    const { ready, finished } = document.startViewTransition(apply)
    // A second change cuts the first one short.
    for (const step of [ready, finished]) step.catch(() => {})
  } else apply()
}
const sync = () => change(read())
addEventListener('hashchange', sync)
if (import.meta.hot) import.meta.hot.dispose(() => removeEventListener('hashchange', sync))

export function openScreen(screen: Screen) {
  const { hash } = SCREENS.find((s) => s.id === screen)!
  if (location.hash === hash || (!location.hash && screen === 'tour')) change(screen)
  else location.hash = hash
}
/** The logo leads to the opening scene, wherever the visitor is. */
export function goHome() {
  useScreen.setState({ home: useScreen.getState().home + 1 })
  openScreen('tour')
}
