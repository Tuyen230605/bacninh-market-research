/** What a canvas chart needs to look like the rest of the page. */
export const FONT = "'Manrope Variable', sans-serif"
export const INK = '#10292e'
export const AXIS = {
  nameTextStyle: { color: '#4e646a', fontFamily: FONT, fontSize: 12 },
  axisLabel: { color: '#4e646a', fontFamily: FONT, fontSize: 12, formatter: (n: number) => n.toLocaleString('vi-VN') },
  axisLine: { lineStyle: { color: '#c3d1cf' } }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#e6edeb' } },
}
