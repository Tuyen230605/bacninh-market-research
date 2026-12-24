import { useCallback, useEffect, useState } from 'react'
import type { Meta } from '../api/types'
import { loadTour, type TourData } from './data'

/** The layers of the presentation screens, loaded once for all of them. */
export function useTour(meta: Meta) {
  const [state, setState] = useState<{ data: TourData | null; error: boolean }>({ data: null, error: false })
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    let live = true
    loadTour(meta).then((data) => { if (live) setState({ data, error: false }) }).catch(() => { if (live) setState({ data: null, error: true }) })
    return () => { live = false }
  }, [meta, nonce])
  const retry = useCallback(() => { setState({ data: null, error: false }); setNonce((n) => n + 1) }, [])
  return { ...state, retry }
}
