// Mọi con số nghe thấy hoặc nhìn thấy trong phim, đối chiếu với dữ liệu mà app đang dùng.
//   node scripts/check-facts.mjs [http://127.0.0.1:8000]        (app phải đang chạy; thoát mã 1 nếu có số nào lệch)
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = (process.argv[2] ?? 'http://127.0.0.1:8000').replace(/\/$/, '') + '/api/v1'
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = async (r) => { if (!r.ok) throw new Error(`${r.url}: ${r.status} ${(await r.text()).slice(0, 200)}`); return r.json() }
const meta = await read(await fetch(`${API}/meta`)), id = meta.release_id
const get = async (path, q = {}) => read(await fetch(`${API}${path}?${new URLSearchParams({ release_id: id, ...q })}`))
const post = async (path, body) => read(await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ release_id: id, ...body }) }))
const vn = (n, d = 0) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })

const wards = []
for (let cursor; ;) { const p = await get('/stats/wards', { page_size: '50', ...(cursor ? { cursor } : {}) }); wards.push(...p.records); cursor = p.next_cursor; if (!cursor) break }
const by = [...wards].sort((a, b) => b.density - a.density), top = by[0], low = by[by.length - 1]
const all = await get('/stats/overview'), points = JSON.parse(readFileSync(join(root, 'frontend/public/demo-presets.json'), 'utf8')).radius
const PLANS = { 'Cân bằng': [0.4, 0.3, 0.2, 0.1], 'Ưu tiên dân': [0.6, 0.2, 0.1, 0.1], 'Ưu tiên công ty': [0.3, 0.2, 0.15, 0.35], 'Tránh cạnh tranh': [0.25, 0.5, 0.15, 0.1] }
const score = {}
for (const [k, [density, competition, road, business]] of Object.entries(PLANS)) score[k] = await post('/analysis/score', { target_category: 'convenience', weights: { density, competition, road, business } })
const near = async (center) => post('/analysis/radius', { center, radius_m: 1000, include_pop_estimate: true })
const [A, B] = await Promise.all([near(points.A), near(points.B)])
const kinds = Object.fromEntries(all.categories.map((q) => [q.key, q.count]))

/** [cảnh, chỗ xuất hiện, số trong phim, số trong dữ liệu] */
const rows = [
  ['1', 'Xã, phường', '99', vn(meta.units.total)],
  ['1', '45 phường + 54 xã', '45 + 54', `${meta.units.ward} + ${meta.units.commune}`],
  ['3', 'Sáu lớp dữ liệu trên trang mở đầu', '6', vn(meta.layers.filter((l) => l !== 'industrial_zones').length)],
  ['4', `Nơi đông nhất, người/km² (${top.name})`, '5.612', vn(Math.round(top.density))],
  ['4', `Nơi vắng nhất, người/km² (${low.name})`, '57', vn(Math.round(low.density))],
  ['4', 'Gấp bao nhiêu lần', '98', vn(Math.round(top.density / low.density))],
  ['4', 'km đường trong bản đồ', '29.554', vn(Math.round(meta.row_counts.road_km))],
  ['4', 'Điểm quan tâm, không tính bản ghi trùng', '3.976', vn(all.metrics.poi_count)],
  ...[['Mua sắm', 'retail', '826'], ['Giáo dục', 'education', '619'], ['Tài chính', 'finance', '171'], ['Ăn uống', 'food', '554']].map(([n, k, v]) => ['4', `Nhóm ${n}`, v, vn(kinds[k])]),
  ['4', 'Khu, cụm công nghiệp', '38', vn(meta.row_counts.industrial_zones)],
  ['4', 'Cơ sở trong mẫu', '246', vn(meta.coverage.company_sites_used)],
  ...Object.entries(score).map(([k, r]) => ['5', `Đứng đầu khi chọn "${k}"`, 'Phương Liễu', r.ranked[0].name]),
  ['5', 'Đối thủ trong 1 km, Kinh Bắc', '22', vn(A.totals.convenience_like)],
  ['5', 'Đối thủ trong 1 km, Phương Liễu', '7', vn(B.totals.convenience_like)],
  ['6', 'Xã, phường chưa ghi nhận công ty nào', '66', vn(meta.units.total - meta.coverage.company_wards)],
]
let bad = 0
for (const [s, what, film, data] of rows) { const ok = film === data; if (!ok) bad++; console.log(`${ok ? 'đúng ' : 'LỆCH '} cảnh ${s}  ${what}: phim ${film}, dữ liệu ${data}`) }
console.log(bad ? `\n${bad} số lệch: sửa phim hoặc xem lại dữ liệu.` : `\nCả ${rows.length} số đều khớp bản dữ liệu ${id}.`)
process.exit(bad ? 1 : 0)
