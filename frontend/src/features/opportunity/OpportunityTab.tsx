import { useEffect, useMemo, useRef, useState } from 'react'
import { api, isAbort } from '../../api/client'
import type { QuadrantResult, RankedWard, ScoreResult, Target, Weights } from '../../api/types'
import Chart from '../../components/Chart'
import { AXIS } from '../../lib/chart'
import { fmt, pct, unitName } from '../../lib/format'
import { COMPONENT_COLOR, COMPONENT_LABEL, TARGET_LABEL } from '../../lib/labels'
import { useApp, DEFAULT_WEIGHTS } from '../../store/app'
import { useData } from '../../store/data'

const KEYS = ['density', 'competition', 'road', 'business'] as const
const SCENARIOS: { id: string; label: string; desc: string; w: Weights }[] = [
  { id: 'base', label: 'Cân bằng (mặc định)', desc: 'Trọng số đề xuất trong đặc tả', w: DEFAULT_WEIGHTS },
  { id: 'demand', label: 'Ưu tiên nhu cầu', desc: 'Chuỗi lớn, cần lưu lượng khách', w: { density: 0.6, competition: 0.2, road: 0.1, business: 0.1 } },
  { id: 'blue', label: 'Tránh cạnh tranh', desc: 'Nhà đầu tư nhỏ, tìm “khoảng trống”', w: { density: 0.25, competition: 0.5, road: 0.15, business: 0.1 } },
  { id: 'worker', label: 'Gần KCN/công nhân', desc: 'Phục vụ khách công nhân, văn phòng', w: { density: 0.3, competition: 0.2, road: 0.15, business: 0.35 } },
]

/** Keep weights ≥0 and Σ=1: changing one weight rescales the others proportionally. */
function rebalance(w: Weights, key: keyof Weights, value: number): Weights {
  const v = Math.min(1, Math.max(0, value))
  const others = KEYS.filter((k) => k !== key)
  const rest = others.reduce((s, k) => s + w[k], 0)
  const out = { ...w, [key]: v } as Weights
  for (const k of others) out[k] = rest > 1e-9 ? (w[k] / rest) * (1 - v) : (1 - v) / others.length
  // round to 2 decimals while preserving the sum exactly
  const r = Object.fromEntries(KEYS.map((k) => [k, Math.round(out[k] * 100) / 100])) as Weights
  const diff = Math.round((1 - KEYS.reduce((s, k) => s + r[k], 0)) * 100) / 100
  if (diff !== 0) { const k = others.reduce((a, b) => (r[a] >= r[b] ? a : b)); r[k] = Math.round((r[k] + diff) * 100) / 100 }
  return r
}

export default function OpportunityTab() {
  const app = useApp()
  const { meta, score, scoreLoading, wards, set: setData } = useData()
  const [quad, setQuad] = useState<QuadrantResult | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [showExcluded, setShowExcluded] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [baseline, setBaseline] = useState<ScoreResult | null>(null)
  const prevMetric = useRef(app.metric)

  // Focus mode: score choropleth + context layers only; restore metric & layers when leaving (TECH §14)
  const prevLayers = useRef(app.visibleLayers)
  useEffect(() => {
    const st = useApp.getState()
    prevMetric.current = st.metric
    prevLayers.current = st.visibleLayers
    st.set({ metric: 'score', visibleLayers: st.visibleLayers.filter((l) => l !== 'pois' && l !== 'company_sites').concat(st.visibleLayers.includes('population') ? [] : ['population']) })
    return () => {
      useApp.getState().set({ metric: prevMetric.current === 'score' ? 'density' : prevMetric.current, visibleLayers: prevLayers.current })
    }
  }, [])
  // zoom to the current top 5 whenever it changes
  const top5key = score?.top5.join() ?? ''
  useEffect(() => {
    const d = useData.getState()
    const boxes = (score?.top5 ?? []).map((c) => d.wards[c]?.bbox).filter(Boolean) as [number, number, number, number][]
    if (boxes.length) useApp.getState().fly({ bbox: [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))], zoom: 12.5 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top5key])

  useEffect(() => {
    if (!meta) return
    const ac = new AbortController()
    setData({ scoreLoading: true })
    const t = setTimeout(() => {
      api.post<ScoreResult>('/analysis/score', { release_id: meta.release_id, target_category: app.target, weights: app.scoreWeights }, ac.signal)
        .then((r) => { setData({ score: r, scoreLoading: false }); setErr(null) })
        .catch((e) => { if (!isAbort(e)) { setErr((e as Error).message); setData({ scoreLoading: false }) } })
    }, 250)
    return () => { clearTimeout(t); ac.abort() }
  }, [meta, app.target, app.scoreWeights])

  // baseline ranking (default weights) to show rank movement when weights change
  useEffect(() => {
    if (!meta) return
    const ac = new AbortController()
    api.post<ScoreResult>('/analysis/score', { release_id: meta.release_id, target_category: app.target, weights: DEFAULT_WEIGHTS }, ac.signal).then(setBaseline).catch(() => {})
    api.get<QuadrantResult>('/analysis/quadrant', { release_id: meta.release_id, target: app.target }, ac.signal).then(setQuad).catch(() => {})
    return () => ac.abort()
  }, [meta, app.target])

  const baseRank = useMemo(() => new Map((baseline?.ranked ?? []).map((r) => [r.ward_code, r.rank])), [baseline])
  const top = score?.ranked.slice(0, 5) ?? []
  const sel = score?.ranked.find((r) => r.ward_code === (selected ?? top[0]?.ward_code)) ?? null
  const scenario = SCENARIOS.find((s) => KEYS.every((k) => Math.abs(s.w[k] - app.scoreWeights[k]) < 1e-6))

  const focus = (r: RankedWard) => {
    setSelected(r.ward_code)
    app.set({ focusWard: r.ward_code })
    const b = wards[r.ward_code]?.bbox
    if (b) app.fly({ bbox: b, zoom: 13.5 })
  }

  return (
    <div className="tab-body">
      <div className="opp-head">
        <div className="badge info">Sàng lọc khảo sát – không phải dự báo doanh thu</div>
        <div className="small muted">Câu hỏi: <b>nên khảo sát mở cửa hàng tiện lợi ở đâu?</b> Xếp hạng {fmt(score?.scored_count)} xã/phường đủ dữ liệu (cohort cố định của release).</div>
      </div>

      <div className="card">
        <div className="row-between">
          <label className="small">Đối thủ cạnh tranh:&nbsp;
            <select value={app.target} onChange={(e) => app.set({ target: e.target.value as Target })}>
              {(Object.keys(TARGET_LABEL) as Target[]).map((t) => <option key={t} value={t}>{TARGET_LABEL[t]}</option>)}
            </select>
          </label>
          {scoreLoading && <span className="muted small">đang tính…</span>}
        </div>
        <div className="scenarios">
          {SCENARIOS.map((s) => (
            <button key={s.id} className={`scn ${scenario?.id === s.id ? 'on' : ''}`} onClick={() => app.set({ scoreWeights: s.w })} title={s.desc}>
              <b>{s.label}</b><span>{s.desc}</span>
            </button>
          ))}
        </div>
        <div className="weights">
          {KEYS.map((k) => (
            <div key={k} className="wrow">
              <span className="wl"><span className="dot" style={{ background: COMPONENT_COLOR[k] }} />{COMPONENT_LABEL[k]}</span>
              <input type="range" min={0} max={1} step={0.05} value={app.scoreWeights[k]} aria-label={`Trọng số ${COMPONENT_LABEL[k]}`}
                onChange={(e) => app.set({ scoreWeights: rebalance(app.scoreWeights, k, Number(e.target.value)) })} />
              <span className="wv">{app.scoreWeights[k].toFixed(2)}</span>
            </div>
          ))}
          <div className="muted small">Tổng trọng số = 1 (tự cân bằng). Công thức: {score?.formula}</div>
        </div>
      </div>

      {err && <div className="error-box">Không tính được điểm: {err}</div>}

      {score && top.length > 0 && (
        <div className="card">
          <div className="card-title">Top {top.length} vùng nên khảo sát</div>
          <table className="tbl top5">
            <thead><tr><th>#</th><th>Xã/phường</th><th>Điểm</th><th>Thành phần điểm</th><th title="Góc ma trận nhu cầu × cạnh tranh">Chiến lược</th><th title="Tỷ lệ lọt top 5 khi trọng số dao động quanh bộ đang chọn">Độ bền</th></tr></thead>
            <tbody>
              {top.map((r) => {
                const br = baseRank.get(r.ward_code)
                const mv = br ? br - r.rank : 0
                return (
                  <tr key={r.ward_code} className={sel?.ward_code === r.ward_code ? 'sel' : ''} onClick={() => focus(r)}>
                    <td className="rk">{r.rank}{scenario?.id !== 'base' && br && mv !== 0 && <span className={`mv ${mv > 0 ? 'up' : 'down'}`}>{mv > 0 ? `▲${mv}` : `▼${-mv}`}</span>}</td>
                    <td className="nm"><b>{r.name}</b><div className="muted small"><ConfBadge c={r.data_confidence} /> {fmt(r.raw.population / 1000, 0)}k dân</div></td>
                    <td className="sc">{r.score.toFixed(1)}</td>
                    <td className="stack">
                      <div className="stackbar">{KEYS.map((k) => <span key={k} style={{ width: `${r.contribution[k]}%`, background: COMPONENT_COLOR[k] }} title={`${COMPONENT_LABEL[k]}: ${r.contribution[k]} điểm`} />)}</div>
                    </td>
                    <td><span className={`qtag q-${r.quadrant}`} title={r.strategy}>{QLABEL[r.quadrant]}</span></td>
                    <td><span className={`rob ${r.robustness_top5 >= 0.8 ? 'hi' : r.robustness_top5 >= 0.5 ? 'mid' : 'lo'}`}>{pct(r.robustness_top5)}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="chart-note">Bấm một hàng để xem lý do và định vị trên bản đồ. Độ bền = % trong {score.sensitivity.runs} kịch bản trọng số ngẫu nhiên quanh bộ đang chọn mà vùng vẫn lọt top 5. {scenario?.id !== 'base' && '▲▼ = thay đổi hạng so với trọng số mặc định.'}</div>
        </div>
      )}

      {sel && score && <Explain r={sel} score={score} />}

      {quad && (
        <div className="card">
          <div className="card-title">Ma trận Nhu cầu × Cạnh tranh <span className="muted small">(cohort {quad.points.length} vùng · bong bóng = dân số)</span></div>
          <QuadrantChart quad={quad} top5={score?.top5 ?? []} onPick={(code) => { const r = score?.ranked.find((x) => x.ward_code === code); if (r) focus(r) }} />
          <div className="quad-legend">
            <span><b className="q q1">●</b> Nhu cầu cao · cạnh tranh thấp → <b>ưu tiên khảo sát</b></span>
            <span><b className="q q2">●</b> Nhu cầu cao · cạnh tranh cao → cần khác biệt hóa</span>
            <span><b className="q q3">●</b> Nhu cầu thấp · cạnh tranh thấp → thị trường mỏng</span>
            <span><b className="q q4">●</b> Nhu cầu thấp · cạnh tranh cao → tránh</span>
          </div>
        </div>
      )}

      {score && (
        <div className="card">
          <button className="link" onClick={() => setShowExcluded((v) => !v)}>{showExcluded ? '▾' : '▸'} {score.excluded.length} xã/phường ngoài tập chấm điểm – N/A, lý do</button>
          {showExcluded && (
            <div className="list excluded">
              {score.excluded.map((e) => <div key={e.ward_code} className="list-row"><span className="lbl">{e.name} <span className="muted small">{e.ward_code}</span></span><span className="muted small">{e.reasons.join('; ')}</span></div>)}
            </div>
          )}
          <div className="muted small">Chuẩn hóa: {score.normalization.method}. Thiếu chỉ báo → loại (không coi là 0). Hòa điểm: ưu tiên mã nhỏ hơn.</div>
        </div>
      )}
    </div>
  )
}

function Explain({ r, score }: { r: RankedWard; score: ScoreResult }) {
  const st = score.normalization.stats
  const rows: { k: (typeof KEYS)[number]; label: string; v: number | null; med: number; unit: string; digits: number; better: 'high' | 'low' }[] = [
    { k: 'density', label: 'Mật độ dân', v: r.raw.density, med: st.density.median, unit: 'ng/km²', digits: 0, better: 'high' },
    { k: 'competition', label: 'Cửa hàng /10k dân', v: r.raw.competition, med: st.competition.median, unit: '', digits: 2, better: 'low' },
    { k: 'road', label: 'Mật độ đường', v: r.raw.road, med: st.road.median, unit: 'km/km²', digits: 2, better: 'high' },
    { k: 'business', label: 'Mật độ cơ sở DN', v: r.raw.business, med: st.business.median, unit: '/km²', digits: 3, better: 'high' },
  ]
  const g = r.market_gap
  return (
    <div className="card explain">
      <div className="card-title">Vì sao #{r.rank} {unitName(r.ward_type, r.name)}? <span className="sc-big">{r.score.toFixed(1)}</span></div>
      <div className={`strategy q-${r.quadrant}`}><b>Chiến lược gợi ý:</b> {r.strategy}</div>
      <div className="sw-grid">
        <div><div className="sw-h good">Điểm mạnh</div>{r.strengths.length ? r.strengths.map((s) => <div key={s.key} className="sw-item">✔ {COMPONENT_LABEL[s.key]} <span className="muted small">(vị trí {pct(s.position)} trong cohort)</span></div>) : <div className="sw-item muted">Không có thành phần trên trung bình cohort</div>}</div>
        <div><div className="sw-h bad">Điểm yếu</div>{r.weaknesses.length ? r.weaknesses.map((s) => <div key={s.key} className="sw-item">✖ {COMPONENT_LABEL[s.key]} <span className="muted small">(vị trí {pct(s.position)})</span></div>) : <div className="sw-item muted">Không có điểm yếu rõ rệt (mọi thành phần ≥ trung bình)</div>}</div>
      </div>
      <table className="tbl compact">
        <thead><tr><th>Chỉ báo</th><th>Vùng này</th><th>Trung vị cohort</th><th>Đóng góp</th></tr></thead>
        <tbody>
          {rows.map((x) => {
            const good = x.v !== null && (x.better === 'high' ? x.v >= x.med : x.v <= x.med)
            return (
              <tr key={x.k}>
                <td><span className="dot" style={{ background: COMPONENT_COLOR[x.k] }} />{x.label}</td>
                <td className={good ? 'good' : 'bad'}>{fmt(x.v, x.digits)} {x.unit}</td>
                <td>{fmt(x.med, x.digits)}</td>
                <td>{fmt(r.contribution[x.k], 1)} đ</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="gap-box">
        <div className="gap-num">{g.gap === null ? 'N/A' : g.gap > 0 ? `+${fmt(g.gap, 1)}` : fmt(g.gap, 1)}</div>
        <div className="small">
          <b>Dư địa so với trung vị</b>: với {fmt(r.raw.population)} dân, nếu đạt mức trung vị cohort ({fmt(st.competition.median, 2)} cửa hàng/10k dân) vùng sẽ có ≈ {fmt(g.expected_at_median, 1)} cửa hàng; dữ liệu thu thập ghi nhận {fmt(g.actual)}.
          {g.gap !== null && (g.gap > 0 ? ' → Còn dư địa cho cửa hàng mới.' : g.gap < 0 ? ' → Bão hòa hơn trung vị: nhu cầu cao đã thu hút đối thủ, cần lợi thế khác biệt.' : ' → Ngang trung vị.')}
          {r.raw.people_per_target ? ` Hiện ≈ ${fmt(r.raw.people_per_target)} dân/1 cửa hàng.` : ''}
        </div>
      </div>
      <div className="insight">💡 {narrative(r)}</div>
      {r.data_confidence.level === 'medium' && <div className="warn-line">⚠ Độ tin cậy dữ liệu cạnh tranh: <b>trung bình</b> ({fmt(r.data_confidence.commercial_poi_per_10k, 2)} POI thương mại/10k dân trên bản đồ OSM). Số cửa hàng thực tế có thể cao hơn – ưu tiên đếm đối thủ tại thực địa.</div>}
      <div className="muted small">{g.note} Robustness {pct(r.robustness_top5)}.</div>
    </div>
  )
}

const QLABEL: Record<RankedWard['quadrant'], string> = {
  demand_high_comp_low: 'Mở mới', demand_high_comp_high: 'Khác biệt', demand_low_comp_low: 'Mô hình nhỏ', demand_low_comp_high: 'Tránh',
}

function ConfBadge({ c }: { c: RankedWard['data_confidence'] }) {
  return <span className={`badge ${c.level === 'high' ? 'ok' : 'warn'}`} title={`Độ phủ POI thương mại OSM: ${fmt(c.commercial_poi_per_10k, 2)}/10k dân`}>{c.level === 'high' ? 'tin cậy cao' : 'tin cậy TB'}</span>
}

function narrative(r: RankedWard): string {
  const s0 = r.strengths[0], w0 = r.weaknesses[0]
  const rob = r.robustness_top5 >= 0.8 ? 'ổn định với thay đổi trọng số' : r.robustness_top5 >= 0.5 ? 'khá nhạy với trọng số' : 'phụ thuộc mạnh vào trọng số đang chọn'
  const a = s0 ? `nổi bật nhờ ${COMPONENT_LABEL[s0.key].toLowerCase()}` : 'có các thành phần ở mức trung bình'
  const b = w0 ? `, hạn chế chính là ${COMPONENT_LABEL[w0.key].toLowerCase()}` : ', không có điểm yếu rõ rệt'
  return `${r.name} ${a}${b}; thứ hạng ${rob}. Bước tiếp theo: khảo sát thực địa mặt bằng gần trục đường chính và khu dân cư tập trung của ${r.name} (mặt tiền, lưu lượng, giá thuê, đối thủ thực tế).`
}

function QuadrantChart({ quad, top5, onPick }: { quad: QuadrantResult; top5: string[]; onPick: (code: string) => void }) {
  const md = quad.median_density, mc = quad.median_competition
  const color = (p: QuadrantResult['points'][number]) =>
    p.density >= md ? (p.competition <= mc ? '#2f9e44' : '#f08c00') : (p.competition <= mc ? '#1c7ed6' : '#e03131')
  const maxPop = Math.max(...quad.points.map((p) => p.population))
  return (
    <Chart height={300} onClick={(p) => { const d = p.data as { code?: string }; if (d?.code) onPick(d.code) }} option={{
      grid: { left: 52, right: 78, top: 16, bottom: 40 },
      xAxis: { type: 'log', name: 'Mật độ dân (ng/km², log)', nameLocation: 'middle', nameGap: 26, nameTextStyle: { fontSize: 10 }, ...AXIS },
      yAxis: { type: 'value', name: 'Cửa hàng /10k dân', nameTextStyle: { fontSize: 10 }, ...AXIS },
      tooltip: { formatter: (p: { data: { name: string; value: number[]; pop: number; n: number } }) => `<b>${p.data.name}</b><br/>Mật độ ${fmt(p.data.value[0])} ng/km²<br/>${fmt(p.data.value[1], 2)} cửa hàng/10k (${p.data.n})<br/>Dân ${fmt(p.data.pop)}` },
      series: [{
        type: 'scatter',
        data: quad.points.map((p) => ({ name: p.name, code: p.ward_code, value: [p.density, p.competition], pop: p.population, n: p.target_count,
          symbolSize: 6 + 26 * Math.sqrt(p.population / maxPop),
          itemStyle: { color: color(p), opacity: 0.78, borderColor: top5.includes(p.ward_code) ? '#111' : '#fff', borderWidth: top5.includes(p.ward_code) ? 2.2 : 0.8 },
          label: { show: top5.includes(p.ward_code), formatter: p.name, position: 'right', fontSize: 10, fontWeight: 'bold' } })),
        markLine: { silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: '#868e96' }, label: { fontSize: 9, formatter: (x: { value: number }) => fmt(x.value, 1) },
          data: [{ xAxis: md }, { yAxis: mc }] },
      }],
    }} />
  )
}
