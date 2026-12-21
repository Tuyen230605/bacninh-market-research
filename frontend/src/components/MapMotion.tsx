import { useMemo } from 'react'
import type { MapAdapter } from '../map/MapAdapter'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import { useMotion } from '../store/motion'
import { fmt } from '../lib/format'

type XY = { x: number; y: number }
type Props = {
  map: MapAdapter
  view: { zoom: number }
  boundary: GeoJSON.Geometry | null
  geometry: Record<string, GeoJSON.Geometry>
}

// Project once per settled camera, never per animation frame. Drop subpixel segments.
function rings(map: MapAdapter, shape?: GeoJSON.Geometry | null) {
  const coords = shape?.type === 'Polygon' ? shape.coordinates :
    shape?.type === 'MultiPolygon' ? shape.coordinates.flat() : []
  return coords.map((ring) => {
    const points: XY[] = []
    for (const ll of ring) {
      const { x, y } = map.project([ll[0], ll[1]])
      const last = points.at(-1)
      if (!last || Math.abs(last.x - x) + Math.abs(last.y - y) >= 1) points.push({ x, y })
    }
    return points
  }).filter((r) => r.length > 2)
}

function path(lines: XY[][]) {
  return lines.map((ring) => 'M' + ring.map(({ x, y }) => x.toFixed(1) + ',' + y.toFixed(1)).join('L') + 'Z').join('')
}

// Anchor the label inside the polygon, including for concave wards and holes.
// Intersect a horizontal scan line with the rings and take the longest interior span.
function anchor(lines: XY[][]) {
  const ys = lines.flat().map((p) => p.y)
  const y = (Math.min(...ys) + Math.max(...ys)) / 2
  const xs: number[] = []
  for (const ring of lines) {
    let a = ring[ring.length - 1]
    for (const b of ring) {
      if ((a.y > y) !== (b.y > y)) xs.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y))
      a = b
    }
  }
  xs.sort((a, b) => a - b)
  let best = 0
  let point: XY | null = null
  for (let j = 1; j < xs.length; j += 2) {
    if (xs[j] - xs[j - 1] > best) {
      best = xs[j] - xs[j - 1]
      point = { x: xs[j - 1] + best / 2, y }
    }
  }
  return point
}

function Radar({ map, center, shape, slot }: {
  map: MapAdapter; center: [number, number]; shape: GeoJSON.Polygon; slot: 'A' | 'B'
}) {
  const lines = rings(map, shape)
  const { x, y } = map.project(center)
  const r = Math.max(...lines.flat().map((p) => Math.hypot(x - p.x, y - p.y)))
  if (!Number.isFinite(r) || r < 3 || r > 1800) return null
  const id = 'scan-' + slot
  return (
    <g className={'radar radar-' + slot}>
      <defs>
        <clipPath id={id}><path d={path(lines)} /></clipPath>
        <linearGradient id={id + '-fade'} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".52" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${x} ${y})`}>
          <g className="beam">
            <path d={`M0,0 V${-r} A${r},${r} 0 0,1 ${r},0 Z`} fill={`url(#${id}-fade)`} />
            <path d={`M8 0H${r}`} stroke="currentColor" strokeWidth="2" />
          </g>
          <circle r={r} className="echo" />
          <circle r={r} className="echo second" />
        </g>
      </g>
    </g>
  )
}

export default function MapMotion({ map, view, boundary, geometry }: Props) {
  const { active, preview } = useMotion()
  const { activeTab, visibleLayers, metric, focusWard, radiusCenters, selectedFeature, compareWardCodes } = useApp()
  const { radiusShapes, wards, score } = useData()
  const showBorder = active && visibleLayers.includes('province')
  const contour = useMemo(() => showBorder && view.zoom <= 10 ? path(rings(map, boundary)) : '', [map, boundary, showBorder, view])
  const hasWards = visibleLayers.includes('wards')
  const leading = useMemo(() => Object.values(wards).reduce<string | null>((best, w) =>
    w.density != null && w.density > (best ? wards[best].density ?? -1 : -1) ? w.ward_code : best, null), [wards])
  const showLeader = activeTab === 'overview' && metric === 'density' && visibleLayers.length === 3 &&
    visibleLayers.includes('population') && visibleLayers.includes('province') && view.zoom < 10 && !focusWard
  const overviewWard = activeTab === 'overview' ? focusWard : null
  const code = hasWards && !selectedFeature && activeTab !== 'radius' ? preview || (showLeader ? leading : overviewWard) : null
  const units = code ? [code] : activeTab === 'compare' ? compareWardCodes : activeTab === 'opportunity' ? score?.top5 ?? [] : []
  const scene = [metric, ...visibleLayers].join()
  return (
    <svg className="geo-motion" width="100%" height="100%" aria-hidden="true">
      {contour && <>
        <defs>
          <clipPath id="region-mask"><path d={contour} clipRule="evenodd" /></clipPath>
          <linearGradient id="region-light">
            <stop stopColor="#a4ffec" stopOpacity="0" />
            <stop offset=".84" stopColor="#b8fff5" stopOpacity=".54" />
            <stop offset=".89" stopColor="#fff" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g clipPath="url(#region-mask)">
          <rect key={scene} className="region-sweep" height="100%" width="35%" fill="url(#region-light)" />
        </g>
        <path className="border-draw" d={contour} pathLength="1000" />
        <path className="border-trail" d={contour} pathLength="1000" />
      </>}
      {hasWards && units.map((id, i) => {
        const shape = rings(map, geometry[id])
        const outline = path(shape)
        if (!code && active && outline) return <path key={id} className="rank-outline" d={outline} pathLength={200}
          style={{ animationDelay: i * -0.6 + 's' }} />
        if (!code) return null
        const point = anchor(shape)
        if (!point || !wards[id]) return null
        const leader = !preview && showLeader
        const caption = leader ? '#1  ' + wards[id].name + '  ·  ' + fmt(wards[id].density) + ' ng/km²' : wards[id].name
        const width = leader ? 172 : Math.max(90, caption.length * 8 + 20)
        const x = Math.max(-point.x + 6, -width / 2)
        return (
          <g key={id} className="ward-spot" data-ward={id}>
            <path className="ward-edge" d={outline} fillRule="evenodd" />
            <g transform={`translate(${point.x} ${point.y})`}>
              {active && <circle className="echo" r="27" />}
              {(leader || preview) && <circle r="5.5" fill="#ffbe62" stroke="#093c3c" strokeWidth="2.5" />}
              {(leader || preview) && <g className="ward-caption">
                <path d="M0 -5V-31" stroke="#0b3941" strokeWidth="2" />
                <rect x={x} y="-55" width={width} height="27" rx="9" fill="#0b3941" stroke="white" />
                <text x={x + width / 2} y="-37" textAnchor="middle" fill="white">{caption}</text>
              </g>}
            </g>
          </g>
        )
      })}
      {active && activeTab === 'radius' && (['A', 'B'] as const).map((slot) => {
        const center = radiusCenters[slot]
        const shape = radiusShapes[slot]
        return center && shape ? <Radar key={slot} slot={slot} center={center} shape={shape} map={map} /> : null
      })}
    </svg>
  )
}
