import { useLayoutEffect, useRef } from 'react'
import { useMotion } from '../store/motion'

/** Move retained wards from their old rank to their new row, and slide new entrants in. */
export function useRankMotion(order: string) {
  const body = useRef<HTMLTableSectionElement>(null)
  const positions = useRef(new Map<string, number>())
  const active = useMotion((s) => s.active)
  useLayoutEffect(() => {
    const next = new Map<string, number>()
    const animations: Animation[] = []
    for (const row of Array.from(body.current?.rows ?? [])) {
      const id = row.dataset.ward!
      const y = row.offsetTop
      const previous = positions.current.get(id)
      next.set(id, y)
      if (!active || y === previous) continue
      const start = previous == null ? { transform: 'translateX(36px)', opacity: 0 } :
        { transform: 'translateY(' + (previous - y) + 'px)', opacity: 0.78 }
      animations.push(row.animate([start, { transform: 'none', opacity: 1 }], {
        duration: 650, delay: previous == null ? row.sectionRowIndex * 65 : 0, fill: 'backwards', easing: 'cubic-bezier(.18,.76,.18,1)',
      }))
    }
    positions.current = next
    return () => animations.forEach((a) => a.cancel())
  }, [order, active])
  return body
}
