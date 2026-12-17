import * as echarts from 'echarts'
import { useEffect, useRef } from 'react'

/** Thin ECharts wrapper (single instance, resize-aware). */
export default function Chart({ option, height = 220, onClick }: { option: echarts.EChartsCoreOption; height?: number; onClick?: (p: { name: string; data: unknown; dataIndex: number; seriesName?: string }) => void }) {
  const el = useRef<HTMLDivElement>(null)
  const inst = useRef<echarts.ECharts | null>(null)
  const clickRef = useRef(onClick)
  clickRef.current = onClick
  useEffect(() => {
    if (!el.current) return
    const c = echarts.init(el.current, undefined, { renderer: 'canvas' })
    inst.current = c
    c.on('click', (p) => clickRef.current?.(p as never))
    const ro = new ResizeObserver(() => c.resize())
    ro.observe(el.current)
    return () => { ro.disconnect(); c.dispose() }
  }, [])
  useEffect(() => { inst.current?.setOption(option, true) }, [option])
  return <div ref={el} style={{ height, width: '100%' }} />
}

export const AXIS = { axisLabel: { fontSize: 11, color: '#495057' }, axisLine: { lineStyle: { color: '#ced4da' } }, splitLine: { lineStyle: { color: '#f1f3f5' } } }
