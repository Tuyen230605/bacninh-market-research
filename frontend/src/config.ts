export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''

/**
 * WeMap GL JS (npm `wemap-gl-js`, FIMO – ĐH Công nghệ, ĐHQGHN). Access token do WeMap/FIMO cấp
 * (contact@fimo.vn). Có token → bản đồ chạy bằng WeMap SDK; không có → nền dự phòng, có nhãn rõ.
 * style: để trống = style mặc định của SDK ('wemap://osm-bright/style.json').
 */
export const WEMAP = {
  accessToken: ((import.meta.env.VITE_WEMAP_ACCESS_TOKEN as string | undefined) || '').trim(),
  style: ((import.meta.env.VITE_WEMAP_STYLE as string | undefined) || '').trim(),
}

/** Fallback basemap used ONLY when WeMap is not configured; the UI shows a visible badge. */
export const FALLBACK_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
