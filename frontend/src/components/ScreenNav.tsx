import { useIndicator } from '../lib/useIndicator'
import { openScreen, SCREENS, useScreen } from '../store/screen'

/** Main navigation, the same on every screen. The highlight slides to the open one. */
export default function ScreenNav() {
  const screen = useScreen((s) => s.screen)
  const index = SCREENS.findIndex((s) => s.id === screen)
  const group = useIndicator<HTMLElement>(index)
  return (
    <nav className="pill screen-nav" aria-label="Màn hình" ref={group}>
      <span className="indicator" aria-hidden="true" />
      {SCREENS.map((s) => (
        <a key={s.id} href={s.hash} aria-current={s.id === screen ? 'page' : undefined}
          onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openScreen(s.id) }}>{s.label}</a>
      ))}
    </nav>
  )
}
