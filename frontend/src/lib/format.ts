const nf0 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
const nf3 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const nf2 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

/** Missing stays "N/A" – never rendered as 0 (SRS FR-13). */
export function fmt(v: number | null | undefined, digits = 0): string {
  if (v === null || v === undefined || Number.isNaN(v)) return 'N/A'
  return (digits === 0 ? nf0 : digits === 1 ? nf1 : digits === 2 ? nf2 : nf3).format(v)
}
/** Always the same number of decimals, for columns of numbers. */
export const fmtFixed = (v: number | null | undefined, digits: number) =>
  v === null || v === undefined || Number.isNaN(v) ? 'N/A' : v.toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
export function fmtKm(m: number | null | undefined) {
  if (m === null || m === undefined) return 'N/A'
  return m >= 1000 ? `${nf2.format(m / 1000)} km` : `${nf0.format(m)} m`
}
export function pct(v: number | null | undefined, digits = 0) {
  if (v === null || v === undefined) return 'N/A'
  return `${(v * 100).toFixed(digits).replace('.', ',')}%`
}
export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}
export function unitName(type: string, name: string) {
  return `${type === 'ward' ? 'Phường' : 'Xã'} ${name}`
}
/** Quantile breaks on non-null values (5 bins), deduplicated: fewer bins instead of empty ones (TECH §10). */
export function quantileBreaks(values: number[], n = 5): number[] {
  const v = values.filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b)
  if (!v.length) return []
  const br: number[] = []
  for (let i = 1; i < n; i++) {
    const q = v[Math.min(v.length - 1, Math.floor((i / n) * v.length))]
    if (!br.length || q > br[br.length - 1]) br.push(q)
  }
  return br.filter((b) => b > v[0])
}
