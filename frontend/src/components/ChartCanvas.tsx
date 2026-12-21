import { useMotion } from '../store/motion'
import * as echarts from 'echarts/core'
import { BarChart, PieChart, ScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, MarkLineComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'

echarts.use([BarChart, PieChart, ScatterChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent, CanvasRenderer])

/** Thin ECharts wrapper (single instance, resize-aware). */
export default function ChartCanvas({ option, height = 220, onClick }: { option: echarts.EChartsCoreOption; height?: number; onClick?: (p: { name: string; data: unknown; dataIndex: number; seriesName?: string }) => void }) {
  const active = useMotion((s) => s.active)
  const el = useRef<HTMLDivElement>(null)
  const inst = useRef<echarts.ECharts | null>(null)
  const clickRef = useRef(onClick)
  useEffect(() => { clickRef.current = onClick }, [onClick])
  useEffect(() => {
    if (!el.current) return
    const c = echarts.init(el.current, undefined, { renderer: 'canvas' })
    inst.current = c
    c.on('click', (p) => clickRef.current?.(p as never))
    const ro = new ResizeObserver(() => c.resize())
    ro.observe(el.current)
    return () => { ro.disconnect(); c.dispose() }
  }, [])
  useEffect(() => { inst.current?.setOption({
    animationDuration: 840, animationDurationUpdate: 480, animationEasing: 'cubicOut', ...option, animation: active,
  }, true) }, [option, active])
  return <div ref={el} style={{ height, width: '100%' }} />
}
