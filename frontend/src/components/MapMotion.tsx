import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { fmt } from '../lib/format'
import { METRIC_INFO, ROAD_GROUP_LABEL, SECTOR_LABEL } from '../lib/labels'
import type { MapAdapter, MapTarget } from '../map/MapAdapter'
import { middle } from '../stage/geo'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import { previewWard, useMotion } from '../store/motion'

type XY = { x: number; y: number }
type Props = {
  map: MapAdapter
  view: { zoom: number }
  boundary: GeoJSON.Geometry | null
  geometry: Record<string, GeoJSON.Geometry>
  /** What the open metric says about each ward. */
  value: Map<string, number | null>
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
const place = ({ x, y }: XY) => ({ '--x': x.toFixed(1) + 'px', '--y': y.toFixed(1) + 'px' }) as CSSProperties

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
          <stop offset="1" stopColor="currentColor" stopOpacity=".6" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${x} ${y})`}>
          <g className="beam">
            <path d={`M0,0 V${-r} A${r},${r} 0 0,1 ${r},0 Z`} fill={`url(#${id}-fade)`} />
            <path d={`M14 0H${r}`} stroke="currentColor" strokeWidth="2.4" />
          </g>
          <circle r={r} className="echo" />
          <circle r={r} className="echo second" />
        </g>
      </g>
    </g>
  )
}

/** What a hovered place says about itself. Wards have their own tag. */
function describe({ layer, properties: p }: MapTarget): { name: string; note: string; lift: number } | null {
  if (layer === 'cluster') return { name: `${fmt(Number(p.point_count))} ${p.sites ? 'công ty' : 'điểm quan tâm'}`, note: 'Bấm để tách nhóm', lift: 30 }
  if (layer === 'pois') return { name: String(p.name || p.category_label), note: p.name ? String(p.category_label) : 'Chưa có tên trong nguồn', lift: 34 }
  if (layer === 'company_sites') return { name: String(p.site_name || 'Chưa có tên'), note: SECTOR_LABEL[String(p.sector_code)] ?? String(p.sector_label), lift: 34 }
  if (layer === 'industrial_zones') return { name: String(p.name), note: p.zone_kind === 'industrial_cluster' ? 'Cụm công nghiệp' : 'Khu công nghiệp', lift: 12 }
  const group = ROAD_GROUP_LABEL[String(p.road_group)]
  return layer === 'roads' && p.name ? { name: String(p.name), note: group, lift: 12 } : null
}

export default function MapMotion({ map, view, boundary, geometry, value }: Props) {
  const { active, preview } = useMotion()
  const { activeTab, visibleLayers, metric, focusWard, radiusCenters, selectedFeature, compareWardCodes } = useApp()
  const { radiusShapes, wards, score } = useData()
  const [hover, setHover] = useState<MapTarget | null>(null)
  useEffect(() => {
    const off = map.onHover((t) => { setHover(t); previewWard(t?.layer === 'wards' ? t.id : null) })
    return () => { off(); previewWard(null) }
  }, [map])

  const showBorder = active && visibleLayers.includes('province')
  const contour = useMemo(() => showBorder && view.zoom <= 10 ? path(rings(map, boundary)) : '', [map, boundary, showBorder, view])
  const hasWards = visibleLayers.includes('wards')
  const leading = useMemo(() => Object.values(wards).reduce<string | null>((best, w) =>
    w.density != null && w.density > (best ? wards[best].density ?? -1 : -1) ? w.ward_code : best, null), [wards])
  const showLeader = activeTab === 'overview' && metric === 'density' && visibleLayers.length === 3 &&
    visibleLayers.includes('population') && visibleLayers.includes('province') && view.zoom < 10 && !focusWard
  const code = !hasWards ? null : preview ?? (selectedFeature || activeTab === 'radius' ? null : showLeader ? leading : activeTab === 'overview' ? focusWard : null)
  const chosen = !hasWards ? [] : activeTab === 'compare' ? compareWardCodes : activeTab === 'opportunity' ? score?.top5 ?? [] : []
  const scene = [metric, ...visibleLayers].join()

  const shape = code && geometry[code] ? rings(map, geometry[code]) : []
  const top = shape.length ? shape.flat().reduce((a, b) => (b.y < a.y ? b : a)) : null
  const say = code && top && wards[code] && (preview || showLeader)
  const { unit, digits } = METRIC_INFO[metric]
  const v = code ? value.get(code) ?? null : null
  const note = v === null ? (metric === 'score' ? 'Chưa đủ dữ liệu để chấm' : 'Chưa có dữ liệu') : `${preview ? '' : 'Đông nhất, '}${fmt(v, digits)} ${unit}`
  const spot = hover && describe(hover)
  const at = (id: string) => { const ll = middle(geometry[id]); return ll && map.project(ll) }
  return (
    <>
      <svg className="geo-motion" width="100%" height="100%" aria-hidden="true">
        {contour && <>
          <defs>
            <clipPath id="region-mask"><path d={contour} clipRule="evenodd" /></clipPath>
            <linearGradient id="region-light">
              <stop stopColor="#fff" stopOpacity="0" />
              <stop offset=".84" stopColor="#fff" stopOpacity=".5" />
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
        {active && chosen.map((id, i) => {
          const outline = path(rings(map, geometry[id]))
          return outline && <path key={id} className="rank-outline" d={outline} pathLength={200} style={{ animationDelay: i * -0.6 + 's' }} />
        })}
        {code && shape.length > 0 && <path key={code} data-ward={code} className={'ward-edge' + (preview ? ' hot' : '')} d={path(shape)} fillRule="evenodd" />}
        {active && activeTab === 'radius' && (['A', 'B'] as const).map((slot) => {
          const center = radiusCenters[slot]
          const area = radiusShapes[slot]
          return center && area ? <Radar key={slot} slot={slot} center={center} shape={area} map={map} /> : null
        })}
      </svg>
      <div className="map-tags" aria-hidden="true">
        {chosen.map((id, i) => {
          const p = at(id)
          return p && (activeTab === 'opportunity'
            ? <span key={i} className={'rank-pin' + (id === preview ? ' on' : '')} style={place(p)}>{i + 1}</span>
            : id !== code && <span key={id} className="wm-name" style={place(p)}>{wards[id]?.name}</span>)
        })}
      </div>
      <div className="map-tags over" aria-hidden="true">
        {say && <div key={code} className="wm-tag ward-caption" data-lead={preview ? undefined : 'Đông nhất'} style={place(top)}><b>{wards[code].name}</b><span>{note}</span></div>}
        {spot && <div key={hover.layer + hover.id} className="wm-tag" style={{ ...place(map.project(hover.lngLat)), '--lift': spot.lift + 'px' } as CSSProperties}><b>{spot.name}</b><span>{spot.note}</span></div>}
      </div>
    </>
  )
}
