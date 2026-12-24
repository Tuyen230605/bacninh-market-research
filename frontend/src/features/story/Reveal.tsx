import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Counter from '../../components/Counter'

const Seen = createContext(true)
/** A block that comes in once, when the reader reaches it. */
export default function Reveal({ children, className = '', as: Tag = 'section', label, delay = 0 }: { children: ReactNode; className?: string; as?: 'section' | 'div'; label?: string; delay?: number }) {
  const el = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!el.current) return
    const watch = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); watch.disconnect() } }, { rootMargin: '0px 0px -12% 0px' })
    watch.observe(el.current)
    return () => watch.disconnect()
  }, [])
  return <Tag ref={el as never} className={`reveal ${seen ? 'in ' : ''}${className}`} aria-label={label} style={delay ? { '--wait': delay + 'ms' } as CSSProperties : undefined}><Seen.Provider value={seen}>{children}</Seen.Provider></Tag>
}
/** A number that counts up when its block comes in. The text is right from the start for screen readers. */
export function Num({ value }: { value: string }) {
  return useContext(Seen) ? <Counter value={value} /> : <span>{value}</span>
}
