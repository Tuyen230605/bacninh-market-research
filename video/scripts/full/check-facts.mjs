// Mọi con số nghe thấy hoặc nhìn thấy trong phim dài, đối chiếu với dữ liệu và tài liệu của dự án.
//   node scripts/full/check-facts.mjs [http://127.0.0.1:8000]        (app phải đang chạy; thoát mã 1 nếu có số nào lệch)
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const API = (process.argv[2] ?? 'http://127.0.0.1:8000').replace(/\/$/, '') + '/api/v1', root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const file = (f) => readFileSync(join(root, f), 'utf8'), film = (f) => JSON.parse(file('video/src/full/data/' + f))
const read = async (r) => { if (!r.ok) throw new Error(`${r.url}: ${r.status} ${(await r.text()).slice(0, 200)}`); return r.json() }
const meta = await read(await fetch(`${API}/meta`)), id = meta.release_id
const get = async (path, q = {}) => read(await fetch(`${API}${path}?${new URLSearchParams({ release_id: id, ...q })}`))
const post = async (path, body) => read(await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ release_id: id, ...body }) }))
const vn = (n, d = 0) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const wards = []; for (let cursor; ;) { const p = await get('/stats/wards', { page_size: '50', target: 'convenience', ...(cursor ? { cursor } : {}) }).catch(() => get('/stats/wards', { page_size: '50', ...(cursor ? { cursor } : {}) })); wards.push(...p.records); cursor = p.next_cursor; if (!cursor) break }
const by = [...wards].sort((a, b) => b.density - a.density), sum = (l, k) => l.reduce((s, w) => s + (w[k] ?? 0), 0), up = wards.filter((w) => w.ward_type === 'ward'), one = (n) => wards.find((w) => w.name === n)
const all = await get('/stats/overview'), pts = JSON.parse(file('frontend/public/demo-presets.json')).radius, near = (center, r) => post('/analysis/radius', { center, radius_m: r, include_pop_estimate: true })
const [A1, B1, A2, B2] = await Promise.all([near(pts.A, 1000), near(pts.B, 1000), near(pts.A, 2000), near(pts.B, 2000)])
const PLANS = { 'Cân bằng': [0.4, 0.3, 0.2, 0.1], 'Ưu tiên dân': [0.6, 0.2, 0.1, 0.1], 'Ưu tiên công ty': [0.3, 0.2, 0.15, 0.35], 'Tránh cạnh tranh': [0.25, 0.5, 0.15, 0.1] }, score = {}
for (const [k, [density, competition, road, business]] of Object.entries(PLANS)) score[k] = await post('/analysis/score', { target_category: 'convenience', weights: { density, competition, road, business } })
const shops = (n) => { const w = one(n); return w.target_category === 'convenience' ? w.target_per_10k : (w.poi_by_category.retail / w.population) * 1e4 }
const proof = film('proof.json'), sums = file('data/qa/reproducibility.txt'), perf = file('docs/testing/performance.md')
const has = (text, ...q) => q.find((x) => text.includes(x)) ?? 'không thấy'
/** [câu, chỗ xuất hiện, số trong phim, số trong dữ liệu] */
const rows = [
  ['a3', 'Xã, phường', '99', vn(meta.units.total)], ['f2', 'Phường và xã', '45 + 54', `${meta.units.ward} + ${meta.units.commune}`],
  ['c2', 'Hơn 4.700 km²', 'đúng', all.metrics.area_km2 > 4700 ? 'đúng' : vn(all.metrics.area_km2)], ['c3', 'Mốc hành chính tháng 9 năm 2026', '2026-09', meta.admin_version.slice(0, 7)],
  ['c4', 'Phần dân ở phường, "mười người thì sáu"', '6', vn((sum(up, 'population') / sum(wards, 'population')) * 10)],
  ['d5', `Đông nhất: ${by[0].name}, người/km²`, '5.612', vn(Math.round(by[0].density))], ['d6', `Thưa nhất: ${by.at(-1).name}`, '57', vn(Math.round(by.at(-1).density))], ['f7', 'Chênh nhau, lần', '98', vn(Math.round(by[0].density / by.at(-1).density))],
  ['d8', 'Đoạn đường', '195.283', vn(meta.row_counts.roads)], ['d9', 'Điểm quan tâm trong 1 km ở Kinh Bắc', '507', vn(A1.totals.poi)],
  ['f4', 'Phần đất của các phường, chưa tới 30%', 'đúng', sum(up, 'area_km2') / sum(wards, 'area_km2') < 0.3 ? 'đúng' : 'sai'], ['f4', 'Phần công ty của các phường, %', '83', String(Math.floor((sum(up, 'site_count') / sum(wards, 'site_count')) * 100))],
  ['f8', 'Nơi chưa ghi nhận công ty nào', '66', vn(meta.units.total - meta.coverage.company_wards)], ['i10', 'Nơi chưa có điểm quan tâm nào', '19', vn(wards.filter((w) => !w.poi_count).length)],
  ['g2', 'Nơi được chấm điểm', '13', vn(score['Cân bằng'].scored_count)], ['h18', 'Nơi chưa được chấm', '86', vn(score['Cân bằng'].excluded.length)], ...Object.entries(score).map(([k, r]) => ['g7', `Đứng đầu khi chọn "${k}"`, 'Phương Liễu', r.ranked[0].name]),
  ['g11', 'Đối thủ trong 1 km', '22 và 7', `${A1.totals.convenience_like} và ${B1.totals.convenience_like}`], ['g13', 'Đối thủ trong 2 km', '53 và 19', `${A2.totals.convenience_like} và ${B2.totals.convenience_like}`], ['g12', 'Tới đường chính, mét', '69 và 298', `${vn(A1.nearest_main_road.distance_m)} và ${vn(B1.nearest_main_road.distance_m)}`],
  ['h10', 'Điểm bán trên 10.000 dân: Kinh Bắc gần 5, Phương Liễu chưa tới 3, Lương Tài chưa tới 1', '4,77 · 2,70 · 0,61', ['Kinh Bắc', 'Phương Liễu', 'Lương Tài'].map((n) => vn(shops(n), 2)).join(' · ')],
  ['i3', 'Dòng bị loại', vn(proof.rejected), vn(+has(file('data/qa/QA_REPORT.md').replaceAll(/[.,](?=\d{3})/g, ''), String(proof.rejected)))], ['i4', 'Tệp trùng khớp khi chạy lại', '12', String(proof.files.filter(([, s]) => sums.includes(s.replace('…', ''))).length)],
  ['i6', 'Đếm một vòng 1 km, p95, mili giây', '36,3', has(perf, '36,3', '36.3').replace('.', ',')],
]
let bad = 0
for (const [s, what, a, b] of rows) { const ok = a === b; if (!ok) bad++; console.log(`${ok ? 'đúng ' : 'LỆCH '} ${s.padEnd(4)} ${what}: phim ${a}, dữ liệu ${b}`) }
console.log(bad ? `\n${bad} số lệch: sửa phim hoặc xem lại dữ liệu.` : `\nCả ${rows.length} số đều khớp bản dữ liệu ${id}.`)
process.exit(bad ? 1 : 0)
