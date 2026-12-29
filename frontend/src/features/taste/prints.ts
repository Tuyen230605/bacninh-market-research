const files = import.meta.glob<string>('./art/*.svg', { query: '?raw', import: 'default', eager: true })
/** The drawing itself, so that its plates and parts can move. */
export const inline = (id: string) => files[`./art/${id}.svg`] ?? ''

const urls = new Map<string, string>()
/** The same drawing as a plain picture, for the small copies. */
export function picture(id: string) {
  const url = urls.get(id) ?? 'data:image/svg+xml,' + encodeURIComponent(inline(id))
  urls.set(id, url)
  return url
}
