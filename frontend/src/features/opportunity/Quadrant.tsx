import { useEffect, useMemo } from 'react'
import type { QuadrantResult, RankedWard } from '../../api/types'
import Chart from '../../components/Chart'
import { AXIS, FONT, INK } from '../../lib/chart'
import { escapeHtml, fmt } from '../../lib/format'
import { previewWard } from '../../store/motion'
import { WAY } from './ways'

type Point = QuadrantResult['points'][number]
type Way = RankedWard['quadrant']

/** People against rivals. The two medians cut the field into the four strategies. */
export default function Quadrant({ quad, top5, picked, onPick }: { quad: QuadrantResult; top5: string; picked: string | null; onPick: (code: string) => void }) {
  useEffect(() => () => previewWard(null), [])
  const option = useMemo(() => {
    const { median_density: midX, median_competition: midY, points } = quad
    const leaders = top5.split(',')
    const crowd = Math.max(...points.map((p) => p.population))
    const right = nice(Math.max(...points.map((p) => p.density)) * 1.06, 1000)
    const upper = nice(Math.max(...points.map((p) => p.competition)) * 1.1, 1)
    // Below zero there is nothing but room for the names of the lower corners.
    const floor = -0.15 * upper
    const way = (p: Point): Way => (p.density >= midX ? (p.competition <= midY ? 'demand_high_comp_low' : 'demand_high_comp_high') : p.competition <= midY ? 'demand_low_comp_low' : 'demand_low_comp_high')
    // A name goes to the left when another leader or the rim is close on the right.
    const side = (p: Point) => (p.density > right * 0.8 || points.some((q) => q !== p && leaders.includes(q.ward_code) && q.density > p.density && q.density < p.density + right * 0.2 && Math.abs(q.competition - p.competition) < upper * 0.12) ? 'left' : 'right')
    const corner = (key: Way, from: [number, number], to: [number, number], position: string) => [
      { name: WAY[key].word, coord: from, itemStyle: { color: WAY[key].color, opacity: 0.07 }, label: { show: true, position, distance: 8, color: INK, fontFamily: 'Phudu Variable', fontSize: 14, fontWeight: 600 } }, { coord: to }]
    return {
      grid: { left: 34, right: 12, top: 10, bottom: 42 },
      xAxis: { type: 'value', min: 0, max: right, name: 'Người trên km²', nameLocation: 'middle', nameGap: 28, ...AXIS, splitLine: { show: false } },
      yAxis: { type: 'value', min: floor, max: upper, ...AXIS, axisLabel: { ...AXIS.axisLabel, formatter: (n: number) => (n < 0 ? '' : AXIS.axisLabel.formatter(n)) } },
      tooltip: {
        borderWidth: 0, padding: [9, 13], backgroundColor: '#10292e', textStyle: { color: '#fff', fontFamily: FONT, fontSize: 13 }, extraCssText: 'border-radius:12px;box-shadow:0 6px 22px #0a34343d',
        formatter: ({ data: d }: { data: { name: string; value: number[]; people: number; shops: number } | null }) => (d?.value ? `<b>${escapeHtml(d.name)}</b><br>${fmt(d.value[0])} người/km²<br>${fmt(d.value[1], 2)} điểm bán trên 10.000 dân<br>${fmt(d.people)} dân, ${fmt(d.shops)} điểm bán` : ''),
      },
      series: [{
        id: 'wards', type: 'scatter',
        data: points.map((p) => {
          const lead = leaders.includes(p.ward_code)
          return {
            id: p.ward_code, code: p.ward_code, name: p.name, value: [p.density, p.competition], people: p.population, shops: p.target_count,
            symbolSize: Math.max(10, 36 * Math.sqrt(p.population / crowd)),
            itemStyle: { color: WAY[way(p)].color, opacity: 0.86, borderColor: p.ward_code === picked ? INK : '#fff', borderWidth: p.ward_code === picked ? 2.5 : 1.5 },
            label: { show: lead, formatter: p.name, position: side(p), distance: 5, color: INK, fontFamily: FONT, fontSize: 12, fontWeight: 700, textBorderColor: '#fff', textBorderWidth: 3 },
            emphasis: { scale: 1.18, label: { show: true } }, z: lead ? 3 : 2,
          }
        }),
        markLine: { z: 1, silent: true, symbol: 'none', animation: false, lineStyle: { type: 'solid', width: 1, color: '#8ea3a5' }, label: { show: false }, data: [{ xAxis: midX }, { yAxis: midY }] },
        markArea: { silent: true, animation: false, data: [
          corner('demand_high_comp_low', [midX, floor], [right, midY], 'insideBottomRight'), corner('demand_high_comp_high', [midX, midY], [right, upper], 'insideTopRight'),
          corner('demand_low_comp_low', [0, floor], [midX, midY], 'insideBottomLeft'), corner('demand_low_comp_high', [0, midY], [midX, upper], 'insideTopLeft'),
        ] },
      }],
    }
  }, [quad, top5, picked])
  const code = (d: unknown) => (d as { code?: string } | null)?.code ?? null
  return (
    <figure className="quadrant">
      <figcaption>Điểm bán trên 10.000 dân</figcaption>
      <Chart height={350} option={option} onClick={(p) => { const c = code(p.data); if (c) onPick(c) }} onHover={(p) => previewWard(p && code(p.data))} />
      <p className="chart-note">Hai vạch là trung vị của {quad.points.length} địa bàn được chấm.</p>
    </figure>
  )
}
const nice = (n: number, step: number) => Math.ceil(n / step) * step
