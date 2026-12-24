import type { LayerKey, Metric, Target } from '../api/types'

export const POI_LABEL: Record<string, string> = {
  education: 'Giáo dục', health: 'Y tế', retail: 'Mua sắm', food: 'Ăn uống', finance: 'Tài chính',
  transport: 'Giao thông', public: 'Công cộng',
}
/** Short names. The full ones of the source stay in the tooltips. */
export const SECTOR_LABEL: Record<string, string> = {
  services: 'Dịch vụ, văn phòng', other: 'Sản xuất khác', construction: 'Xây dựng', electronics: 'Điện tử', chemical: 'Hóa chất, nhựa',
  energy: 'Điện, nước', food: 'Thực phẩm, đồ uống', it_services: 'CNTT, viễn thông', logistics: 'Vận tải, kho bãi',
  mechanical: 'Cơ khí, ô tô', textile: 'Dệt may, da giày', wood: 'Gỗ, nội thất',
}
export const ROAD_GROUP_LABEL: Record<string, string> = {
  expressway: 'Cao tốc', arterial: 'Quốc lộ, trục chính', secondary: 'Đường tỉnh', tertiary: 'Đường liên xã',
  local: 'Đường khu ở', alley: 'Ngõ, ngách', path: 'Lối đi bộ',
}
export const LAYER_LABEL: Record<LayerKey, string> = {
  province: 'Địa giới', wards: 'Xã, phường', population: 'Dân số', roads: 'Đường, ngõ, ngách', pois: 'Điểm quan tâm',
  company_sites: 'Công ty', industrial_zones: 'Khu công nghiệp',
}
/** `digits` is what the numbers of a metric need to be told apart. */
export const METRIC_INFO: Record<Metric, { label: string; unit: string; digits: number }> = {
  density: { label: 'Mật độ dân', unit: 'người/km²', digits: 0 },
  population: { label: 'Số dân', unit: 'người', digits: 0 },
  target_per_10k: { label: 'Điểm bán trên 10.000 dân', unit: 'trên 10.000 dân', digits: 2 },
  site_density: { label: 'Mật độ công ty', unit: 'cơ sở/km²', digits: 2 },
  road_density: { label: 'Mật độ đường', unit: 'km/km²', digits: 1 },
  score: { label: 'Điểm cơ hội', unit: 'điểm', digits: 1 },
}
export const TARGET_LABEL: Record<Target, string> = { retail: 'Mọi cửa hàng', convenience: 'Tiện lợi, siêu thị, tạp hóa' }
