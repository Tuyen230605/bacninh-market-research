import { useCallback, useEffect, useRef } from 'react'
import { clamp } from '../../stage/view'
import { CUT, WIPES, type Wipe } from './wipes'

interface Job { wipe: Wipe; swap: () => void; state: 'close' | 'rest' | 'open'; p: number; frames: number }

/**
 * One film cut: the wipe closes over the screen, `swap` changes the scene behind it, then the wipe opens again.
 * A cut that is asked for while another one opens waits for it, and speeds it up.
 */
export function useCut(still: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const job = useRef<Job | null>(null)
  const next = useRef<{ wipe: Wipe; swap: () => void } | null>(null)
  const raf = useRef(0)

  const start = useCallback(function run(wipe: Wipe, swap: () => void) {
    const el = canvas.current
    const c = el?.getContext('2d')
    if (!el || !c) { swap(); return }
    const w = el.clientWidth, h = el.clientHeight
    const dpr = Math.min(1.5, devicePixelRatio || 1)
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
    job.current = { wipe, swap, state: 'close', p: 0, frames: 0 }
    let last = performance.now()
    const step = (now: number) => {
      const j = job.current
      if (!j) return
      // A long frame, such as the scene change itself, must not skip a large part of the picture.
      const dt = Math.min(110, now - last) * (next.current ? 2.2 : 1)
      last = now
      if (j.state === 'close') {
        j.p = clamp(j.p + dt / CUT.close)
      } else if (j.state === 'rest') {
        j.p += dt / CUT.rest
        if (j.p >= 1 && ++j.frames > 2) { j.state = 'open'; j.p = 1 }
      } else j.p = clamp(j.p - dt / CUT.open)
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, w, h)
      if (j.state === 'open' && !j.p) {
        job.current = null
        const n = next.current
        next.current = null
        if (n) run(n.wipe, n.swap)
        return
      }
      c.lineJoin = 'round'
      WIPES[j.wipe](c, w, h, j.state === 'rest' ? 1 : j.p, j.state === 'open')
      if (j.state === 'close' && j.p === 1) { j.state = 'rest'; j.p = 0; j.swap() }
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [])

  const cut = useCallback((wipe: Wipe, swap: () => void) => {
    const j = job.current
    if (still || !canvas.current) swap()
    else if (!j) start(wipe, swap)
    else if (j.state === 'close') j.swap = swap
    else if (j.state === 'rest') swap()
    else next.current = { wipe, swap }
  }, [still, start])

  /** Break off. Returns the change that has not happened yet, if there is one. */
  const end = useCallback(() => {
    cancelAnimationFrame(raf.current)
    const j = job.current
    const n = next.current
    job.current = next.current = null
    const el = canvas.current
    el?.getContext('2d')?.clearRect(0, 0, el.width, el.height)
    return n ?? (j?.state === 'close' ? j : null)
  }, [])
  useEffect(() => { if (still) end()?.swap() }, [still, end])
  useEffect(() => () => { end() }, [end])
  return { canvas, cut }
}
