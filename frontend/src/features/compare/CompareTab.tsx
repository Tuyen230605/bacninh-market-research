import { useState } from 'react'
import { api, isAbort } from '../../api/client'
import type { WardRecord } from '../../api/types'
import Chart from '../../components/Chart'
import { AXIS } from '../../lib/chart'
import { fmt, unitName } from '../../lib/format'
import { useAbortable } from '../../lib/useAbortable'
import { useApp } from '../../store/app'
import { useData } from '../../store/data'
import { usePresets } from '../../lib/presets'

const PALETTE = ['#1c7ed6', '#e8590c', '#2f9e44', '#9c36b5', '#c2255c']
type Row = { key: keyof WardRecord; label: string; unit: string; digits: number; better: 'high' | 'low' | null; group: string }
const ROWS: Row[] = [
  { key: 'population', label: 'Dân số', unit: 'người', digits: 0, better: 'high', group: 'Nhu cầu' },
  { key: 'density', label: 'Mật độ dân số', unit: 'ng/km²', digits: 0, better: 'high', group: 'Nhu cầu' },
  { key: 'target_count', label: 'Cửa hàng cạnh tranh', unit: 'POI', digits: 0, better: null, group: 'Cạnh tranh' },
  { key: 'target_per_10k', label: 'Cửa hàng /10.000 dân', unit: '/10k', digits: 2, better: 'low', group: 'Cạnh tranh' },
  { key: 'people_per_target', label: 'Dân / 1 cửa hàng', unit: 'người', digits: 0, better: 'high', group: 'Cạnh tranh' },
  { key: 'road_density', label: 'Mật độ đường', unit: 'km/km²', digits: 2, better: 'high', group: 'Kết nối' },
  { key: 'site_count', label: 'Cơ sở DN thu thập', unit: 'cơ sở', digits: 0, better: 'high', group: 'Kinh tế' },
  { key: 'site_density', label: 'Mật độ cơ sở DN', unit: '/km²', digits: 3, better: 'high', group: 'Kinh tế' },
  { key: 'area_km2', label: 'Diện tích bảng 2025', unit: 'km²', digits: 2, better: null, group: 'Nền' },
]
const CHARTS: Row[] = ROWS.filter((r) => ['density', 'target_per_10k', 'people_per_target', 'road_density', 'site_density', 'population'].includes(r.key as string))

export default function CompareTab() {
  const app = useApp()
  const { meta, wards, wardOrder } = useData()
  const presets = usePresets()
  const [recs, setRecs] = useState<WardRecord[]>([])
  const [err, setErr] = useState<string | null>(null)
  const codes = app.compareWardCodes

  useAbortable(async (signal) => {
    if (!meta || !codes.length) { setRecs([]); return }
    try {
      const r = await api.get<{ records: WardRecord[] }>('/stats/wards', { release_id: meta.release_id, ward_codes: codes, categories: app.categories, sectors: app.sectors, target: app.target }, signal)
      const by = new Map(r.records.map((x) => [x.ward_code, x]))
      setRecs(codes.map((c) => by.get(c)!).filter(Boolean)); setErr(null)
    } catch (e) { if (!isAbort(e)) setErr((e as Error).message) }
  }, [meta, codes.join(), app.categories.join(), app.sectors.join(), app.target], 80)

  const best = (row: Row) => {
    if (!row.better) return null
    const vals = recs.map((r) => r[row.key] as number | null).filter((v): v is number => v !== null)
    if (vals.length < 2) return null
    return row.better === 'high' ? Math.max(...vals) : Math.min(...vals)
  }
  const insights = buildInsights(recs)

  return (
    <div className="tab-body">
      <div className="hint-box">Chọn <b>2–5 xã/phường</b>: bấm vùng trên bản đồ (khi đang ở tab này) hoặc dùng danh sách. So sánh cùng kỳ dân số (quy mô 2025), cùng nhóm cạnh tranh “{app.target === 'retail' ? 'mua sắm' : 'tiện lợi'}”.</div>
      <div className="compare-pick">
        <select value="" onChange={(e) => e.target.value && app.toggleIn('compareWardCodes', e.target.value, 5)} aria-label="Thêm vùng so sánh">
          <option value="">+ Thêm vùng…</option>
          {[...wardOrder].sort((a, b) => (wards[a]?.name ?? '').localeCompare(wards[b]?.name ?? '', 'vi')).map((c) => <option key={c} value={c} disabled={codes.includes(c)}>{wards[c] ? unitName(wards[c].ward_type, wards[c].name) : c}</option>)}
        </select>
        {presets?.compare && <button className="btn small" onClick={() => app.set({ compareWardCodes: presets.compare })}>Bộ tương phản gợi ý</button>}
        {codes.length > 0 && <button className="btn small ghost" onClick={() => app.set({ compareWardCodes: [] })}>Xóa</button>}
      </div>
      <div className="tags">
        {codes.map((c, i) => <button key={c} className="tag" style={{ borderColor: PALETTE[i] }} onClick={() => app.toggleIn('compareWardCodes', c)}><span className="dot" style={{ background: PALETTE[i] }} />{wards[c]?.name ?? c} ✕</button>)}
      </div>
      {err && <div className="error-box">{err}</div>}
      {codes.length < 2 && <div className="empty">Cần ít nhất 2 vùng để so sánh.</div>}
      {recs.length >= 2 && (
        <>
          <div className="card">
            <table className="tbl cmp">
              <thead><tr><th>Chỉ số</th>{recs.map((r, i) => <th key={r.ward_code} style={{ color: PALETTE[i] }}>{r.name}<div className="muted small">{r.ward_type === 'ward' ? 'Phường' : 'Xã'}</div></th>)}</tr></thead>
              <tbody>
                {ROWS.map((row) => {
                  const b = best(row)
                  return (
                    <tr key={row.key as string}>
                      <td><span className="grp">{row.group}</span> {row.label} <span className="muted small">({row.unit})</span></td>
                      {recs.map((r) => { const v = r[row.key] as number | null; return <td key={r.ward_code} className={b !== null && v === b ? 'best' : ''}>{fmt(v, row.digits)}</td> })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="chart-note">Ô xanh = tốt nhất theo hướng chỉ số (mật độ cao tốt; cạnh tranh/10k thấp tốt). N/A = thiếu dữ liệu, không thay bằng 0.</div>
          </div>
          {insights.length > 0 && <div className="card insight-card"><div className="card-title">Nhận định nhanh</div><ul>{insights.map((s, i) => <li key={i} dangerouslySetInnerHTML={{ __html: s }} />)}</ul><div className="muted small">Gợi ý định hướng khảo sát, không phải kết luận nhu cầu hay doanh thu.</div></div>}
          <div className="small-multiples">
            {CHARTS.map((row) => (
              <div className="card sm" key={row.key as string}>
                <div className="sm-title">{row.label} <span className="muted">({row.unit})</span>{row.better && <span className={`dir ${row.better}`}>{row.better === 'high' ? '↑ tốt' : '↓ tốt'}</span>}</div>
                <Chart height={130} option={{
                  grid: { left: 6, right: 8, top: 6, bottom: 4, containLabel: true },
                  xAxis: { type: 'category', data: recs.map((r) => r.name), ...AXIS, axisLabel: { fontSize: 9, interval: 0, width: 60, overflow: 'truncate' } },
                  yAxis: { type: 'value', ...AXIS, axisLabel: { fontSize: 9 } },
                  tooltip: { trigger: 'axis', valueFormatter: (v: number) => fmt(v, row.digits) },
                  series: [{ type: 'bar', barMaxWidth: 34, data: recs.map((r, i) => ({ value: r[row.key] as number | null, itemStyle: { color: PALETTE[i] } })),
                    label: { show: true, position: 'top', fontSize: 9, formatter: (p: { value: number | null }) => fmt(p.value, row.digits > 1 ? 1 : row.digits) } }],
                }} />
              </div>
            ))}
          </div>
          <div className="foot-note">Biểu đồ tách riêng từng chỉ số (small multiples), không trộn đơn vị trên một trục.</div>
        </>
      )}
    </div>
  )
}

function buildInsights(recs: WardRecord[]): string[] {
  if (recs.length < 2) return []
  const out: string[] = []
  const pick = (k: keyof WardRecord, dir: 'max' | 'min') => {
    const v = recs.filter((r) => r[k] !== null)
    if (!v.length) return null
    return v.reduce((a, b) => ((dir === 'max' ? (b[k] as number) > (a[k] as number) : (b[k] as number) < (a[k] as number)) ? b : a))
  }
  const d = pick('density', 'max'); const c = pick('target_per_10k', 'min'); const r = pick('road_density', 'max'); const s = pick('site_density', 'max')
  if (d) out.push(`<b>Mật độ dân</b> cao nhất: <b>${d.name}</b> – ${fmt(d.density)} người/km².`)
  if (c) out.push(`<b>Tỷ lệ cửa hàng ghi nhận</b> thấp nhất: <b>${c.name}</b> – ${fmt(c.target_per_10k, 2)} cửa hàng/10k dân${c.people_per_target ? ` (≈ ${fmt(c.people_per_target)} dân/cửa hàng)` : ''}.`)
  if (r) out.push(`<b>Mật độ đường</b> cao nhất: <b>${r.name}</b> – ${fmt(r.road_density, 2)} km đường/km².`)
  if (s && (s.site_count ?? 0) > 0) out.push(`<b>Hoạt động DN</b> (mẫu) dày nhất: <b>${s.name}</b> – ${fmt(s.site_count)} cơ sở thu thập.`)
  if (d && c && d.ward_code === c.ward_code) out.push(`⭐ <b>${d.name}</b> có mật độ dân cao nhất và ít cửa hàng ghi nhận trên đầu người nhất → ứng viên khảo sát ưu tiên.`)
  else if (d && c) out.push(`⚖️ Đánh đổi: <b>${d.name}</b> đông dân nhưng ${fmt(d.target_per_10k, 1)} cửa hàng/10k; <b>${c.name}</b> ít cạnh tranh hơn nhưng mật độ chỉ ${fmt(c.density)} ng/km².`)
  return out
}
