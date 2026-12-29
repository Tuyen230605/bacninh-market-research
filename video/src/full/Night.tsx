import { useCallback } from 'react'
import { Stage } from '../gl/Stage'
import type { Cam } from '../gl/camera'
import type { Look } from '../gl/engine'
import type { World } from '../gl/world'
import { hideRoute } from './route'

/** The 3D stage of the short film, in seconds of the long one: everything that this film adds to the world is put away first. */
export const Night: React.FC<{ from: number; set: (w: World, T: number) => Cam; look?: (T: number) => Partial<Look>; samples?: (T: number) => number; shutter?: number }> = ({ from, set, look, samples, shutter }) => {
  const s = useCallback((w: World, t: number) => { hideRoute(w); return set(w, t + from) }, [set, from])
  const l = useCallback((t: number) => look?.(t + from) ?? {}, [look, from]), n = useCallback((t: number) => samples?.(t + from) ?? 16, [samples, from])
  return <Stage set={s} look={l} samples={n} shutter={shutter} />
}
