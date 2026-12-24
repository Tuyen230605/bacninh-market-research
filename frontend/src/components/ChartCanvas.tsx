import { useMotion } from '../store/motion'
import * as echarts from 'echarts/core'
import { ScatterChart } from 'echarts/charts'
import { GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'

echarts.use([ScatterChart, GridComponent, TooltipComponent, MarkAreaComponent, MarkLineComponent, CanvasRenderer])

export interface ChartPoint { name: string; data: unknown; dataIndex: number; seriesName?: string }

/** Thin ECharts wrapper (single instance, resize-aware). Hand it a stable option: a new one moves the marks to their new place. */
export default function ChartCanvas({ option, height = 220, onClick, onHover }: { option: echarts.EChartsCoreOption; height?: number; onClick?: (p: ChartPoint) => void; onHover?: (p: ChartPoint | null) => void }) {
  const active = useMotion((s) => s.active)
  const el = useRef<HTMLDivElement>(null)
  const inst = useRef<echarts.ECharts | null>(null)
  const on = useRef({ onClick, onHover })
  useEffect(() => { on.current = { onClick, onHover } }, [onClick, onHover])
  useEffect(() => {
    if (!el.current) return
    const c = echarts.init(el.current, undefined, { renderer: 'canvas' })
    inst.current = c
    c.on('click', (p) => on.current.onClick?.(p as never))
    c.on('mouseover', (p) => on.current.onHover?.(p as never))
    c.on('mouseout', () => on.current.onHover?.(null))
    const ro = new ResizeObserver(() => c.resize())
    ro.observe(el.current)
    return () => { ro.disconnect(); c.dispose() }
  }, [])
  useEffect(() => {
    inst.current?.setOption({ animationDuration: 840, animationDurationUpdate: 480, animationEasing: 'cubicOut', ...option, animation: active }, { replaceMerge: ['series'] })
  }, [option, active])
  return <div ref={el} style={{ height, width: '100%' }} />
}
