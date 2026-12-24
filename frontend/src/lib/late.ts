import type { CSSProperties } from 'react'

/** Delay for the n-th item of a list that builds itself up. */
export const late = (i: number, ms: number) => ({ '--late': i * ms + 'ms' }) as CSSProperties
