import type { Weights } from '../../api/types'
import { PLANS } from '../../stage/data'

/** The ready-made way of weighing that these weights are, if any. */
export const planOf = (w: Weights) => PLANS.find((p) => (Object.keys(w) as (keyof Weights)[]).every((k) => Math.abs(p.w[k] - w[k]) < 0.001))

/** Smallest part of a factor, percent. */
export const MIN = 5
/** Moves one border between two neighbours; the other two parts keep their size. Whole percents, nobody below 5. */
export function shift(parts: number[], edge: number, to: number): number[] {
  const start = parts.slice(0, edge).reduce((n, p) => n + p, 0)
  const both = parts[edge] + parts[edge + 1]
  const next = parts.slice()
  next[edge] = Math.min(both - MIN, Math.max(MIN, Math.round(to) - start))
  next[edge + 1] = both - next[edge]
  return next
}
