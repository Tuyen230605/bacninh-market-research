import { useEffect, useRef, type ReactNode } from 'react'
import type { Meta } from '../../api/types'
import type { TourData } from '../../stage/data'
import { useTour } from '../../stage/useTour'
import './story.css'

/** A reading screen. It scrolls on its own, below the header, and starts when the layers are there. */
export default function Page({ meta, label, children }: { meta: Meta; label: string; children: (data: TourData) => ReactNode }) {
  const { data, error, retry } = useTour(meta)
  const el = useRef<HTMLElement>(null)
  // Arrow keys and Space scroll at once, and screen readers continue in the new screen.
  useEffect(() => { el.current?.focus({ preventScroll: true }) }, [])
  return (
    <main ref={el} className="page" tabIndex={-1} aria-label={label}>
      {error
        ? <div className="page-wait" role="alert"><p>Không tải được các lớp dữ liệu.</p><button className="cta small" onClick={retry}>Thử lại</button></div>
        : data
          ? <div className="page-in">{children(data)}</div>
          : <div className="page-wait" role="status"><i /><i /><i /><span className="sr">Đang tải các lớp dữ liệu</span></div>}
    </main>
  )
}
