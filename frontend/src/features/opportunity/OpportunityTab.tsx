import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { api, isAbort } from '../../api/client'
import type { QuadrantResult, RankedWard, ScoreResult, Target, Weights } from '../../api/types'
import { late } from '../../lib/late'
import Counter from '../../components/Counter'
import Sides from '../../components/Sides'
import { fmt, fmtFixed, pct } from '../../lib/format'
import { TARGET_LABEL } from '../../lib/labels'
import { outlets } from '../../lib/standing'
import { useRankMotion } from '../../lib/useRankMotion'
import { boundsOf } from '../../map/camera'
import { PLANS } from '../../stage/data'
import { useApp, DEFAULT_WEIGHTS } from '../../store/app'
import { useData } from '../../store/data'
import { previewWard } from '../../store/motion'
import { planOf } from '../chance/weights'
import { PART, TRAIT } from '../tour/art'
import Quadrant from './Quadrant'
import { WAY } from './ways'

const KEYS = PART.map((p) => p.key)
const MEASURE: Record<keyof Weights, { name: string; unit: string; digits: number }> = {
  density: { name: 'Mật độ dân', unit: 'người/km²', digits: 0 }, competition: { name: 'Điểm bán', unit: 'trên 10.000 dân', digits: 2 },
  road: { name: 'Đường', unit: 'km/km²', digits: 1 }, business: { name: 'Công ty', unit: 'cơ sở/km²', digits: 2 },
}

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
  const [selected, setSelected] = useState(app.focusWard)
  const [baseline, setBaseline] = useState<ScoreResult | null>(null)
  // zoom to the current top 5 whenever it changes
  const top5key = score?.top5.join() ?? ''
  const rows = useRankMotion(top5key)
  useEffect(() => () => previewWard(null), [top5key])
  useEffect(() => {
    const d = useData.getState()
    const bbox = boundsOf((score?.top5 ?? []).map((c) => d.wards[c]?.bbox))
    if (bbox) useApp.getState().fly({ bbox, zoom: 12.5 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top5key, Object.keys(wards).length])

  useEffect(() => {
    if (!meta) return
    const ac = new AbortController()
    setData({ scoreLoading: true })
    const t = setTimeout(() => {
      api.post<ScoreResult>('/analysis/score', { release_id: meta.release_id, target_category: app.target, weights: app.scoreWeights }, ac.signal)
        .then((r) => { setData({ score: r, scoreLoading: false }); setErr(null) })
        .catch((e) => { if (!isAbort(e)) { setErr((e as Error).message); setData({ score: null, scoreLoading: false }) } })
    }, 250)
    return () => { clearTimeout(t); ac.abort(); setData({ scoreLoading: false }) }
  }, [meta, app.target, app.scoreWeights, setData])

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
  const sel = score?.ranked.find((r) => r.ward_code === selected) ?? top[0] ?? null
  const plan = planOf(app.scoreWeights)

  const focus = (r: RankedWard) => {
    previewWard(null)
    setSelected(r.ward_code)
    app.set({ focusWard: r.ward_code })
    const b = wards[r.ward_code]?.bbox
    if (b) app.fly({ bbox: b, zoom: 13.5 })
  }

  return (
    <div className="tab-body">
      <section className="card weigh">
        <div className="card-title">Điều gì quan trọng hơn?</div>
        <div className="plans" role="group" aria-label="Chọn cách tính">
          {PLANS.map((p) => (
            <button key={p.id} aria-pressed={p === plan} onClick={() => app.set({ scoreWeights: p.w })}>
              {p.label}<span className="plan-mix" aria-hidden="true">{PART.map((x) => <i key={x.key} style={{ width: p.w[x.key] * 100 + '%', background: x.color }} />)}</span>
            </button>
          ))}
        </div>
        <div className="weights">
          {PART.map((p) => (
            <label key={p.key} className="wrow" style={{ '--c': p.color, '--v': app.scoreWeights[p.key] * 100 + '%' } as CSSProperties}>
              <span className="wl">{p.label}</span>
              <input type="range" min={0} max={1} step={0.05} value={app.scoreWeights[p.key]} aria-label={`Trọng số ${p.label}`} aria-valuetext={pct(app.scoreWeights[p.key])}
                onChange={(e) => app.set({ scoreWeights: rebalance(app.scoreWeights, p.key, Number(e.target.value)) })} />
              <span className="wv">{pct(app.scoreWeights[p.key])}</span>
            </label>
          ))}
        </div>
        <label className="pick-line">Tính là đối thủ
          <select value={app.target} onChange={(e) => app.set({ target: e.target.value as Target })}>
            {(Object.keys(TARGET_LABEL) as Target[]).map((t) => <option key={t} value={t}>{TARGET_LABEL[t]}</option>)}
          </select>
        </label>
      </section>

      {err && <div className="error-box" role="alert">Không tính được điểm: {err}</div>}

      {score && top.length > 0 && (
        <section className={'card top-card' + (scoreLoading ? ' is-loading' : '')}>
          <div className="card-title">Nên khảo sát trước<small>{score.scored_count}/{meta?.units.total} địa bàn đủ dữ liệu</small></div>
          <table className="tbl top5" role="table">
            <thead className="sr" role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Hạng</th><th role="columnheader" scope="col">Xã, phường</th><th role="columnheader" scope="col">Điểm</th><th role="columnheader" scope="col">Điểm đến từ đâu</th><th role="columnheader" scope="col">Độ bền</th></tr></thead>
            <tbody ref={rows} role="rowgroup">
              {top.map((r) => {
                const was = baseRank.get(r.ward_code)
                const mv = was && plan?.id !== 'base' ? was - r.rank : 0
                return (
                  <tr key={r.ward_code} role="row" data-ward={r.ward_code} className={sel?.ward_code === r.ward_code ? 'sel' : ''} tabIndex={0} aria-selected={sel?.ward_code === r.ward_code}
                    onPointerEnter={(e) => { if (e.pointerType !== 'touch') previewWard(r.ward_code) }} onPointerLeave={() => previewWard(null)}
                    onFocus={() => previewWard(r.ward_code)} onBlur={() => previewWard(null)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focus(r) } }} onClick={() => focus(r)}>
                    <td className="rk" role="cell"><b>{r.rank}</b>{mv !== 0 && <span className={`mv ${mv > 0 ? 'up' : 'down'}`} title={`Hạng ${was} khi tính cân bằng`}>{mv > 0 ? `▲${mv}` : `▼${-mv}`}</span>}</td>
                    <td className="nm" role="cell"><b>{r.name}</b><span className={'way ' + WAY[r.quadrant].tone}>{WAY[r.quadrant].word}</span></td>
                    <td className="sc" role="cell"><Counter value={fmtFixed(r.score, 1)} /></td>
                    <td className="stack" role="cell"><span className="stackbar">{PART.map((p) => <i key={p.key} style={{ width: r.contribution[p.key] + '%', background: p.color }} title={`${p.label}: ${fmt(r.contribution[p.key], 1)} điểm`} />)}</span></td>
                    <td className="rob" role="cell" title={`Vào top 5 ở ${pct(r.robustness_top5, 1)} trong ${fmt(score.sensitivity.runs)} lần thử trọng số`}>bền {pct(r.robustness_top5)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      )}

      {sel && score && <Explain key={sel.ward_code} r={sel} score={score} />}

      {quad && (
        <section className="card">
          <div className="card-title">Dân và đối thủ<small>hình tròn lớn là nhiều dân</small></div>
          <Quadrant quad={quad} top5={top5key} picked={sel?.ward_code ?? null} onPick={(code) => { const r = score?.ranked.find((x) => x.ward_code === code); if (r) focus(r) }} />
        </section>
      )}

      {score && score.excluded.length > 0 && (
        <details className="card excluded">
          <summary>{score.excluded.length} địa bàn chưa đủ dữ liệu để chấm</summary>
          <ul className="list">
            {score.excluded.map((e) => <li key={e.ward_code} title={e.reasons.join('; ')}><b>{e.name}</b><span>{e.reasons.map(short).join(' ')}</span></li>)}
          </ul>
        </details>
      )}
      <p className="foot-note">Điểm giúp chọn nơi khảo sát trước, không dự báo doanh thu. Xếp hạng không phụ thuộc bộ lọc bên trái. Địa bàn thiếu chỉ số thì không chấm, không tính là 0.</p>
    </div>
  )
}

function Explain({ r, score }: { r: RankedWard; score: ScoreResult }) {
  const st = score.normalization.stats
  const { word, tone } = WAY[r.quadrant]
  const shelf = outlets(r.market_gap)
  const said = (side: string) => (shelf?.side === side ? [shelf.text] : [])
  return (
    <section className="card explain" aria-label={`Vì sao ${r.name}`}>
      <div className="ex-head"><h3>{r.name}</h3><p><strong><Counter value={fmtFixed(r.score, 1)} /></strong> điểm, hạng {r.rank}/{score.scored_count}</p></div>
      <p className="strategy"><span className={'way ' + tone}>{word}</span>{r.strategy}</p>
      <Sides good={[...r.strengths.map((s) => TRAIT[s.key][0]), ...said('up')]} bad={[...r.weaknesses.map((s) => TRAIT[s.key][1]), ...said('down')]} />
      <div className="spans">
        {PART.map(({ key }, i) => {
          const { min, max, median } = st[key]
          const { name, unit, digits } = MEASURE[key]
          const at = (n: number) => (max > min ? ((n - min) / (max - min)) * 100 : 50) + '%'
          const good = key === 'competition' ? r.raw[key] <= median : r.raw[key] >= median
          return (
            <div key={key} className={'span ' + (good ? 'good' : 'bad')} style={{ ...late(i, 70), '--at': at(r.raw[key]), '--mid': at(median) } as CSSProperties} title={`Trung vị ${fmt(median, digits)} ${unit}`}>
              <span>{name}</span><b>{fmt(r.raw[key], digits)} <small>{unit}</small></b><span className="span-track" aria-hidden="true"><u /><i /></span>
            </div>
          )
        })}
        <p className="spans-key"><u aria-hidden="true" />trung vị của {score.scored_count} địa bàn được chấm</p>
      </div>
      <p className="gap-line">
        {!shelf ? `Đã ghi nhận ${fmt(r.market_gap.actual)} điểm bán. ` : shelf.side === 'even' ? shelf.text + '. ' : ''}
        {r.raw.people_per_target ? `Cứ ${fmt(r.raw.people_per_target)} người có một điểm bán. ` : ''}
        {`Vào top 5 ở ${pct(r.robustness_top5)} trong ${fmt(score.sensitivity.runs)} lần thử trọng số.`}
      </p>
      {r.data_confidence.level === 'medium' && <p className="warn-line">OSM mới ghi {fmt(r.data_confidence.commercial_poi_per_10k, 2)} điểm thương mại trên 10.000 dân ở đây. Cần đếm đối thủ tại chỗ.</p>}
    </section>
  )
}

/** The two usual reasons in few words. Anything else is shown as the server wrote it. */
function short(reason: string) {
  const number = (s: string) => fmt(Number(s), 2)
  const few = /^Độ phủ POI OSM thấp \((\d+) < (\d+)\)/.exec(reason)
  if (few) return `${few[1]} điểm quan tâm, cần ${few[2]}.`
  const thin = /^Độ phủ POI thương mại thấp \(([\d.]+)\/10k dân < ([\d.]+)\)/.exec(reason)
  return thin ? `${number(thin[1])} điểm thương mại trên 10.000 dân, cần ${number(thin[2])}.` : reason
}
