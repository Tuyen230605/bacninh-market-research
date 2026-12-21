import { lazy, Suspense, type ComponentProps } from 'react'

const ChartCanvas = lazy(() => import('./ChartCanvas'))

export default function Chart(props: ComponentProps<typeof ChartCanvas>) {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: props.height }}>Đang tải biểu đồ…</div>}>
      <ChartCanvas {...props} />
    </Suspense>
  )
}
