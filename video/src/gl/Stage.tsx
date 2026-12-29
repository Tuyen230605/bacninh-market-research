import '../fonts/fonts.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type { Cam } from './camera'
import { NIGHT, type Look } from './engine'
import { World } from './world'

let one: Promise<{ world: World; canvas: HTMLCanvasElement }> | null = null
/** One world per page: building it takes a second or two, drawing it does not. */
function world() {
  return (one ??= (async () => {
    await Promise.all(['800 430px "Phudu Variable"', '700 60px "Manrope Variable"'].map((f) => document.fonts.load(f, 'Đi đâu trước? Ợ')))
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    const w = new World(canvas, 1920, 1080)
    await w.load(staticFile)
    return { world: w, canvas }
  })())
}
export interface StageProps {
  /** Seconds inside the shot → state of the world and the camera. */
  set: (w: World, t: number) => Cam
  look?: (t: number) => Partial<Look>
  /** Pictures per frame: more where the blur is wide. */
  samples?: (t: number) => number
  shutter?: number
}
export const Stage: React.FC<StageProps> = ({ set, look, samples, shutter = 0.5 }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const box = useRef<HTMLDivElement>(null), copy = useRef<HTMLCanvasElement>(null), full = getRemotionEnvironment().isRendering
  const [ready, setReady] = useState<World | null>(null)
  const [wait] = useState(() => delayRender('3D', { timeoutInMilliseconds: 120000 }))
  useEffect(() => {
    let on = true
    void world().then(({ world: w, canvas }) => { if (!on) return; if (full) box.current?.appendChild(canvas); setReady(w) })
    return () => { on = false }
  }, [full])
  useLayoutEffect(() => {
    if (!ready) return
    const t = frame / fps
    const n = samples?.(t) ?? 16
    ready.engine.draw({ t, frame, n: full ? n : Math.min(n, 5), shutter, fps, look: { ...NIGHT, ...look?.(t) }, set: (x) => { ready.reset(); return set(ready, x) } })
    ready.engine.gl.getContext().finish()
    // In the studio and the workbench several players stand on one page: each keeps its own copy of the one picture that is drawn.
    if (!full) copy.current?.getContext('2d')?.drawImage(ready.engine.gl.domElement, 0, 0)
    continueRender(wait)
  }, [ready, frame, fps, set, look, samples, shutter, wait, full])
  return <AbsoluteFill ref={box} style={{ background: '#071b1d' }}>{!full && <canvas ref={copy} width={1920} height={1080} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />}</AbsoluteFill>
}
