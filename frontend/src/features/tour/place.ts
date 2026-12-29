import type { SheetKey } from '../../stage/stack'
import { openScreen } from '../../store/screen'

/** Where the visitor left the tour, so that a look at another screen does not send them back to the start. */
export interface Place { mode: 'stack' | 'tour' | 'free'; route: 'market' | 'heritage' | 'taste'; stop: number; layers: SheetKey[]; ward: string | null }
const START: Place = { mode: 'stack', route: 'market', stop: 0, layers: ['prov', 'pop'], ward: null }
let place = START
export const lastPlace = () => place
export const keepPlace = (p: Place) => { place = p }
export const restart = () => { place = START }

/** Open the live map from any screen, on one ward or on the whole province. */
export function visit(ward: string | null, layers: SheetKey[] = ['prov', 'pop']) {
  place = { ...START, mode: 'free', layers, ward }
  openScreen('tour')
}
/** Open the tour at one of its stops. */
export function visitStop(stop: number) {
  place = { ...START, mode: 'tour', stop }
  openScreen('tour')
}
