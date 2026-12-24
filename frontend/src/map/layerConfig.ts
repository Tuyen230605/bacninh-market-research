import { RAMP } from '../stage/data'

export const NULL_COLOR = '#c9d2d0'
/** Classes that the visitor is not pointing at. */
export const QUIET_COLOR = '#dfe6e4'
/** With fewer classes the light end goes first, so the map always keeps a dark class. */
export const rampOf = (classes: number) => RAMP.slice(-classes)

/** One colour per layer, the same on the map, in the legend and in the lists. */
export const LAYER_COLOR = { pois: '#a86503', pin: '#db8a0a', sites: '#3e62b4', zones: '#8daaeb', wards: '#4e8f83' }

/** Streets are one family of slate: the bigger the road, the darker and wider. */
export const ROAD_STYLE: Record<string, { color: string; width: number[]; minzoom: number; dash?: number[] }> = {
  path: { color: '#a3b8ba', width: [15, 0.7, 18, 2], minzoom: 15, dash: [2, 2] },
  alley: { color: '#0e9a86', width: [15, 1.2, 18, 4], minzoom: 15 },
  local: { color: '#8fa9ab', width: [13, 0.6, 17, 4], minzoom: 13 },
  tertiary: { color: '#7d979a', width: [11, 0.8, 15, 3.4], minzoom: 11 },
  secondary: { color: '#5c7c81', width: [10, 1.1, 14, 4], minzoom: 11 },
  arterial: { color: '#35575d', width: [8, 1.5, 14, 5], minzoom: 0 },
  expressway: { color: '#1c3e45', width: [8, 2.2, 14, 6.4], minzoom: 0 },
}
