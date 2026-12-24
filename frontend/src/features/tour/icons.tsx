import { CATEGORY_ICON, type Category } from '../../stage/sprites'

/** The same glyph as on the map pins. */
export function CategoryIcon({ cat, size = 18 }: { cat: Category; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={CATEGORY_ICON[cat]} />
    </svg>
  )
}
