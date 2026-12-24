import type { SVGProps } from 'react'

/** 24 × 24 line drawings, one per map layer. Every screen uses the same ones. */
const DRAWN = {
  prov: 'M4 7l5-3 6 3 5-3v13l-5 3-6-3-5 3zM9 4v13M15 7v13',
  ward: 'M4 4h7v7H4zM14 4h6v11h-6zM4 14h7v6H4zM14 18h6v2h-6z',
  pop: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18.500 14.500c2 .9 3 2.700 3 5.500',
  road: 'M6 20L10 4M18 20L14 4M12 5v2M12 11v2M12 17v2',
  poi: 'M12 21s7-6.200 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  site: 'M4 20V9l5 3V9l5 3V4h6v16zM8 16h2M14 16h2',
}
export type LayerIconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number }

const draw = (d: string) => function LayerIcon({ size = 20, ...rest }: LayerIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...rest}>
      <path d={d} />
    </svg>
  )
}
export const ProvinceIcon = draw(DRAWN.prov)
export const WardsIcon = draw(DRAWN.ward)
export const PeopleIcon = draw(DRAWN.pop)
export const RoadIcon = draw(DRAWN.road)
export const PlaceIcon = draw(DRAWN.poi)
export const CompanyIcon = draw(DRAWN.site)
