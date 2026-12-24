import type { RankedWard } from '../../api/types'

/** One word per corner of the chart "people against rivals". The four colours stay apart for colour-blind readers too. */
export const WAY: Record<RankedWard['quadrant'], { word: string; tone: string; color: string }> = {
  demand_high_comp_low: { word: 'Mở mới', tone: 'open', color: '#00826F' },
  demand_high_comp_high: { word: 'Khác biệt', tone: 'stand', color: '#C27A08' },
  demand_low_comp_low: { word: 'Mô hình nhỏ', tone: 'small', color: '#5A73C4' },
  demand_low_comp_high: { word: 'Xếp sau', tone: 'later', color: '#A83A18' },
}
