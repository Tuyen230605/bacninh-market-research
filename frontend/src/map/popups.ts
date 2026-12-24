import type { WardRecord } from '../api/types'
import { escapeHtml as esc, fmt, fmtKm, unitName } from '../lib/format'
import { ROAD_GROUP_LABEL } from '../lib/labels'

const row = (name: string, value: string, unit = '') => `<div><dt>${name}</dt><dd>${value}${unit && value !== 'N/A' ? ` <small>${unit}</small>` : ''}</dd></div>`

export function wardPopup(w: WardRecord) {
  const off = w.area_km2 && w.area_km2_geom && Math.abs(w.area_km2 / w.area_km2_geom - 1) > 0.1
  return `<div class="pp"><b>${esc(unitName(w.ward_type, w.name))}</b>
    <p>Mã ${esc(w.ward_code)}${w.converted_by_nq388 ? ', lên phường từ 20/09/2026' : ''}</p>
    <dl>${row('Dân số', fmt(w.population))}${row('Mật độ dân', fmt(w.density), 'người/km²')}${row('Diện tích', fmt(w.area_km2, 1), 'km²')}${row('Điểm quan tâm', fmt(w.poi_count))}${row('Công ty (mẫu)', fmt(w.site_count))}${row('Đường', fmt(w.road_density, 1), 'km/km²')}</dl>
    ${off ? '<div class="warn-line">Diện tích trong bảng lệch trên 10% so với ranh giới OSM.</div>' : ''}
    <footer>Dân số dự kiến 2025. Điểm, công ty, đường: OSM 16/12/2026</footer></div>`
}

export function roadPopup(p: Record<string, unknown>) {
  const group = ROAD_GROUP_LABEL[String(p.road_group)] ?? String(p.road_group)
  return `<div class="pp"><b>${esc(p.name || group)}</b>
    <p>${[p.name ? group : 'Chưa có tên trong nguồn', p.ref].filter(Boolean).map(esc).join(', ')}</p>
    <dl>${row('Đoạn này dài', fmtKm(Number(p.length_m)))}</dl>
    <footer>OSM ${esc(p.road_id)}</footer></div>`
}

export function zonePopup(p: Record<string, unknown>) {
  return `<div class="pp"><b>${esc(p.name)}</b>
    <p>${p.zone_kind === 'industrial_cluster' ? 'Cụm công nghiệp' : 'Khu công nghiệp'}</p>
    <dl>${row('Diện tích', fmt(Number(p.area_ha), 1), 'ha')}</dl>
    <footer>Ranh giới theo OSM, không phải hồ sơ quy hoạch</footer></div>`
}

/** A point of interest or a company site, with the coordinates of the source. */
export function pointPopup(site: boolean, p: Record<string, unknown>, [lon, lat]: [number, number], ward?: WardRecord) {
  const precision = p.coord_precision === 'parcel' ? 'thửa đất' : p.coord_precision === 'street' ? 'đường phố' : 'khu vực'
  const osm = String(site ? p.osm : `${p.osm_type}/${p.osm_id}`)
  return `<div class="pp"><b>${esc((site ? p.site_name : p.name) || 'Chưa có tên')}</b>
    <p>${esc(site ? p.sector_label : p.category_label)}, ${esc(ward ? unitName(ward.ward_type, ward.name) : p.ward_code)}</p>
    ${!site && (p.address || p.subcategory) ? `<p>${esc(p.address ?? p.subcategory)}</p>` : ''}
    <div class="coords" title="Vĩ độ, kinh độ">${lat.toFixed(6)}, ${lon.toFixed(6)}</div>
    <div>Tọa độ chính xác tới ${precision}${precision === 'khu vực' ? ', không tính vào thống kê và bán kính' : ''}</div>
    <footer>${site ? 'Ngành suy ra từ tên, chưa đối chiếu mã số thuế. ' : ''}OSM 16/12/2026
      ${/^(node|way|relation)\/\d+$/.test(osm) ? `<a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/${osm}">Xem nguồn</a>` : ''}</footer></div>`
}
