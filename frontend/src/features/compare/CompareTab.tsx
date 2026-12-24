import { X } from 'lucide-react'
import { useState } from 'react'
import { api, isAbort } from '../../api/client'
import type { WardRecord } from '../../api/types'
import { late } from '../../lib/late'
import { fmt, unitName } from '../../lib/format'
import { usePresets } from '../../lib/presets'
import { useAbortable } from '../../lib/useAbortable'
import { boundsOf } from '../../map/camera'
import { useApp } from '../../store/app'
import { useData } from '../../store/data'
import { previewWard } from '../../store/motion'

type Row = { key: keyof WardRecord; label: string; unit: string; digits: number; better: 'high' | 'low' | null }
const ROWS: Row[] = [
  { key: 'population', label: 'Dân số', unit: 'người', digits: 0, better: 'high' },
  { key: 'density', label: 'Mật độ dân', unit: 'người/km²', digits: 0, better: 'high' },
  { key: 'target_per_10k', label: 'Điểm bán', unit: 'trên 10.000 dân', digits: 2, better: 'low' },
  { key: 'people_per_target', label: 'Dân trên một điểm bán', unit: 'người', digits: 0, better: 'high' },
  { key: 'road_density', label: 'Mật độ đường', unit: 'km/km²', digits: 1, better: 'high' },
  { key: 'site_count', label: 'Công ty (mẫu)', unit: 'cơ sở', digits: 0, better: 'high' },
  { key: 'site_density', label: 'Mật độ công ty', unit: 'cơ sở/km²', digits: 2, better: 'high' },
  { key: 'target_count', label: 'Điểm bán đã ghi nhận', unit: 'điểm', digits: 0, better: null },
  { key: 'area_km2', label: 'Diện tích', unit: 'km²', digits: 1, better: null },
]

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
    const vals = recs.map((r) => r[row.key] as number | null).filter((v): v is number => v !== null)
    if (!row.better || vals.length < 2 || Math.max(...vals) === Math.min(...vals)) return null
    return row.better === 'high' ? Math.max(...vals) : Math.min(...vals)
  }
  const insights = buildInsights(recs)
  /** Compare these places, and show all of them on the map. */
  const compare = (next: string[]) => {
    app.set({ compareWardCodes: next })
    const bbox = boundsOf(next.map((c) => wards[c]?.bbox))
    if (bbox) app.fly({ bbox, zoom: 13 })
  }
  const suggest = presets?.compare && <button className={codes.length ? 'btn' : 'cta small'} onClick={() => compare(presets.compare)}>Bộ tương phản gợi ý</button>

  return (
    <div className="tab-body">
      <section className="card">
        <div className="card-title">So sánh 2 đến 5 địa bàn</div>
        <div className="compare-pick">
          <select value="" onChange={(e) => e.target.value && compare([...codes, e.target.value].slice(-5))} aria-label="Thêm vùng so sánh">
            <option value="">Thêm địa bàn…</option>
            {[...wardOrder].sort((a, b) => (wards[a]?.name ?? '').localeCompare(wards[b]?.name ?? '', 'vi')).map((c) => <option key={c} value={c} disabled={codes.includes(c)}>{wards[c] ? unitName(wards[c].ward_type, wards[c].name) : c}</option>)}
          </select>
          {codes.length > 0 && <>{suggest}<button className="btn ghost" onClick={() => app.set({ compareWardCodes: [] })}>Xóa hết</button></>}
        </div>
        {codes.length > 0
          ? <div className="tags">{codes.map((c) => <button key={c} className="tag" aria-label={`Bỏ ${wards[c]?.name ?? c}`} onPointerEnter={(e) => { if (e.pointerType !== 'touch') previewWard(c) }} onPointerLeave={() => previewWard(null)} onClick={() => { previewWard(null); app.toggleIn('compareWardCodes', c) }}>{wards[c]?.name ?? c}<X size={15} aria-hidden="true" /></button>)}</div>
          : <div className="empty-card"><p>Bấm vào các vùng trên bản đồ, hoặc xem ngay ba địa bàn khác hẳn nhau.</p>{suggest}</div>}
        {codes.length === 1 && <p className="hint">Chọn thêm ít nhất một địa bàn nữa.</p>}
      </section>
      {err && <div className="error-box" role="alert">{err}</div>}
      {recs.length >= 2 && (
        <>
          {insights.length > 0 && <section className="card insight-card"><div className="card-title">Khác nhau ở đâu?</div><ul>{insights.map((s, i) => <li key={s.lead} style={late(i, 90)}><span>{s.lead}</span><b>{s.name}</b><em>{s.value}</em></li>)}</ul></section>}
          <section className="card table-card">
            <table className="tbl cmp">
              <thead><tr><th scope="col">Chỉ số</th>{recs.map((r) => <th scope="col" key={r.ward_code}>{r.name}<small>{r.ward_type === 'ward' ? 'Phường' : 'Xã'}</small></th>)}</tr></thead>
              <tbody>
                {ROWS.map((row, i) => {
                  const b = best(row)
                  const most = Math.max(...recs.map((r) => (r[row.key] as number | null) ?? 0), 1e-9)
                  return (
                    <tr key={row.key as string} style={late(i, 50)}>
                      <th scope="row">{row.label}<small>{row.unit}</small></th>
                      {recs.map((r) => {
                        const v = r[row.key] as number | null
                        return <td key={r.ward_code} className={b !== null && v === b ? 'best' : ''}>{fmt(v, row.digits)}<span aria-hidden="true"><i style={{ width: ((v ?? 0) / most) * 100 + '%' }} /></span></td>
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
          <p className="foot-note">Màu xanh là bên có lợi thế. Ít điểm bán được tính là lợi thế vì ít cạnh tranh, nhưng cũng có thể do OSM còn thiếu.</p>
        </>
      )}
    </div>
  )
}

function buildInsights(recs: WardRecord[]): { lead: string; name: string; value: string }[] {
  if (recs.length < 2) return []
  const pick = (k: keyof WardRecord, dir: 1 | -1) => {
    const known = recs.filter((r) => r[k] !== null).sort((a, b) => dir * ((b[k] as number) - (a[k] as number)))
    return known.length > 1 && known[0][k] !== known[1][k] ? known[0] : null
  }
  const d = pick('density', 1), c = pick('target_per_10k', -1), s = pick('site_count', 1)
  return [
    ...(d ? [{ lead: 'Đông nhất', name: d.name, value: `${fmt(d.density)} người/km²` }] : []),
    ...(c ? [{ lead: 'Ít điểm bán nhất', name: c.name, value: `${fmt(c.target_per_10k, 2)} trên 10.000 dân` }] : []),
    ...(s ? [{ lead: 'Nhiều công ty nhất', name: s.name, value: `${fmt(s.site_count)} trong mẫu` }] : []),
  ]
}
