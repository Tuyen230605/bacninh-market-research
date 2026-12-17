export const POI_LABEL: Record<string, string> = {
  education: 'Giáo dục', health: 'Y tế', retail: 'Mua sắm', food: 'Ăn uống', finance: 'Tài chính',
  transport: 'Giao thông', public: 'Công cộng/du lịch',
}
export const POI_COLOR: Record<string, string> = {
  retail: '#e8590c', food: '#f59f00', education: '#1c7ed6', health: '#e03131', finance: '#2f9e44',
  transport: '#5f3dc4', public: '#0c8599',
}
export const SECTOR_COLOR: Record<string, string> = {
  electronics: '#3b5bdb', textile: '#c2255c', food: '#e67700', mechanical: '#495057', chemical: '#9c36b5',
  construction: '#a0522d', wood: '#8d6e63', logistics: '#1098ad', it_services: '#0ca678', energy: '#f08c00',
  craft: '#d6336c', services: '#74b816', other: '#868e96',
}
export const ROAD_GROUP_LABEL: Record<string, string> = {
  expressway: 'Cao tốc', arterial: 'Quốc lộ/trục chính', secondary: 'Đường tỉnh/chính', tertiary: 'Đường liên xã',
  local: 'Đường dân sinh', alley: 'Ngõ/ngách/dịch vụ', path: 'Đường mòn/đi bộ',
}
export const LAYER_LABEL: Record<string, string> = {
  province: 'Địa giới thành phố', wards: 'Xã/phường (99)', roads: 'Đường/ngõ/ngách', pois: 'Điểm quan tâm (POI)',
  population: 'Dân số (choropleth)', company_sites: 'Cơ sở doanh nghiệp', industrial_zones: 'Khu/cụm công nghiệp',
}
export const METRIC_INFO: Record<string, { label: string; unit: string; note?: string }> = {
  population: { label: 'Số dân', unit: 'người' },
  density: { label: 'Mật độ dân số', unit: 'người/km²' },
  target_per_10k: { label: 'Cửa hàng cạnh tranh /10.000 dân', unit: 'cửa hàng/10k dân', note: 'POI thu thập' },
  site_density: { label: 'Mật độ cơ sở DN thu thập', unit: 'cơ sở/km²', note: 'mẫu OSM' },
  road_density: { label: 'Mật độ đường', unit: 'km/km²' },
  score: { label: 'Điểm cơ hội (cohort)', unit: 'điểm /100', note: 'sàng lọc khảo sát' },
}
export const COMPONENT_LABEL = {
  density: 'Nhu cầu – mật độ dân',
  competition: 'Ít cạnh tranh',
  road: 'Kết nối – mật độ đường',
  business: 'Hoạt động kinh tế – DN',
} as const
export const COMPONENT_COLOR = { density: '#1c7ed6', competition: '#e8590c', road: '#495057', business: '#2f9e44' } as const
export const TARGET_LABEL = { retail: 'Mua sắm (mọi cửa hàng)', convenience: 'Tiện lợi/siêu thị/tạp hóa' } as const
