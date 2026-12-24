import { Trophy } from 'lucide-react'
import type { ComponentType } from 'react'
import type { Weights } from '../../api/types'
import { CompanyIcon, PeopleIcon, PlaceIcon, ProvinceIcon, RoadIcon, WardsIcon, type LayerIconProps } from '../../components/LayerIcon'
import type { Stop } from './stops'

export const LAYER_ICON: Record<Stop['layer'], ComponentType<LayerIconProps>> = { prov: ProvinceIcon, ward: WardsIcon, pop: PeopleIcon, road: RoadIcon, poi: PlaceIcon, site: CompanyIcon, score: Trophy, trail: PlaceIcon }

/** Parts of the opportunity score, in the order of the bar. Neighbours stay apart for colour-blind readers too. */
export const PART: { key: keyof Weights; label: string; color: string }[] = [
  { key: 'density', label: 'Đông dân', color: '#00826F' }, { key: 'competition', label: 'Ít cạnh tranh', color: '#5ECDB3' },
  { key: 'road', label: 'Đường', color: '#3F5F66' }, { key: 'business', label: 'Công ty', color: '#7C9BE8' },
]

/** The same parts in words: what it means to be strong or weak in them. */
export const TRAIT: Record<keyof Weights, [string, string]> = { density: ['Đông dân', 'Dân thưa'], competition: ['Ít đối thủ', 'Nhiều đối thủ'], road: ['Đường dày', 'Đường thưa'], business: ['Nhiều công ty', 'Ít công ty'] }

/** Standing figure, one unit of population in the drawings. */
export const FIGURE = 'M7.500 .6a4.200 4.200 0 1 1 0 8.400 4.200 4.200 0 0 1 0-8.400zM1.200 15.600C1.200 12 3.700 10.200 7.500 10.200S13.800 12 13.800 15.600V20.600A1.300 1.300 0 0 1 11.500 21.500L11.200 28.700A1.400 1.400 0 0 1 9.800 30H5.200A1.400 1.400 0 0 1 3.800 28.700L3.500 21.500A1.300 1.300 0 0 1 1.200 20.600Z'

/** Line drawings for the heritage route, on a 64 × 64 field. */
export const CRAFT: Record<string, string[]> = {
  thoha: ['M22 12h20', 'M24 12c0 7-13 10-13 25 0 11 9 17 21 17s21-6 21-17c0-15-13-18-13-25', 'M13 31c9 5 29 5 38 0', 'M12 39c9 5 31 5 40 0'],
  dendo: ['M6 27c9-1 14-7 16-14h20c2 7 7 13 16 14', 'M22 13l10-7 10 7', 'M12 27h40', 'M15 27v23M25 27v23M39 27v23M49 27v23', 'M8 50h48M5 56h54'],
  phattich: ['M32 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14z', 'M19 41c0-10 5-16 13-16s13 6 13 16', 'M26 41c2-4 10-4 12 0', 'M11 50c3-7 11-9 21-9s18 2 21 9z', 'M9 56h46'],
  dau: ['M32 4v8', 'M27 12h10l-2 9h-6z', 'M22 24h20l-3-3H25z', 'M25 24v11h14V24', 'M18 38h28l-4-3H22z', 'M21 38v18h22V38', 'M28 56V46h8v10', 'M14 56h36'],
  dongho: ['M13 8h38v48H13z', 'M23 42c-1-10 4-14 11-14 4 0 6-4 5-9 4 3 5 8 2 13 2 7-3 12-9 12-4 0-8-1-9-2z', 'M29 44v5M36 44v5', 'M23 42c-4-1-5-6-3-10'],
  daibai: ['M10 10h44', 'M19 10v11M45 10v11', 'M32 20a17 17 0 1 1 0 34 17 17 0 0 1 0-34z', 'M32 27a10 10 0 1 1 0 20 10 10 0 0 1 0-20z', 'M32 34a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'],
  phulang: ['M25 8h14', 'M27 8c0 9-12 12-12 26 0 13 7 22 17 22s17-9 17-22c0-14-12-17-12-26', 'M17 28h30', 'M16 41c4-4 6 4 10 0s6 4 10 0 7 4 11 0'],
}
