import { useEffect, useRef } from 'react'

/** Runs an async effect with an AbortController; stale responses never overwrite newer state (TECH §1, §8). */
export function useAbortable(fn: (signal: AbortSignal) => Promise<void> | void, deps: unknown[], delayMs = 0) {
  const ref = useRef<AbortController | null>(null)
  useEffect(() => {
    ref.current?.abort()
    const ac = new AbortController()
    ref.current = ac
    const t = setTimeout(() => { void fn(ac.signal) }, delayMs)
    return () => { clearTimeout(t); ac.abort() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
