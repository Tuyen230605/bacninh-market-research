import { useCallback, useEffect, useRef, useState } from 'react'
import type { Meta, ScoreResult, Weights } from '../../api/types'
import { askScore, scoreOf } from '../../stage/data'
import { planOf } from './weights'

/** The ranking for the latest weights. While one answer is on its way, only the newest request waits behind it. */
export function useScore(meta: Meta, w: Weights) {
  const [state, setState] = useState<{ result: ScoreResult | null; error: boolean }>({ result: null, error: false })
  const want = useRef(w)
  const busy = useRef(false)
  const live = useRef(true)
  const run = useCallback(function ask() {
    if (busy.current) return
    busy.current = true
    const mine = want.current
    const plan = planOf(mine)
    void (plan ? scoreOf(meta, plan.w) : askScore(meta, mine))
      .then((result) => { if (live.current) setState({ result, error: false }) }, () => { if (live.current) setState((s) => ({ ...s, error: true })) })
      .then(() => { busy.current = false; if (live.current && want.current !== mine) ask() })
  }, [meta])
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  useEffect(() => { want.current = w; run() }, [w, run])
  return { ...state, retry: run }
}
