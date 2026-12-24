import { useLayoutEffect, useRef } from 'react'

/** Keep the same moving highlight behind variable-width tabs, including after resizing. */
export function useIndicator<T extends HTMLElement>(active: number) {
  const group = useRef<T>(null)
  useLayoutEffect(() => {
    const el = group.current
    if (!el) return
    const buttons = el.querySelectorAll<HTMLElement>('button, a')
    const button = buttons[active]
    if (!button) return
    const measure = () => {
      el.style.setProperty('--left', button.offsetLeft + 'px')
      el.style.setProperty('--width', button.offsetWidth + 'px')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    buttons.forEach((b) => observer.observe(b))
    return () => observer.disconnect()
  }, [active])
  return group
}
