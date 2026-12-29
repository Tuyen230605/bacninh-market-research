import { ArrowUpRight, Factory, Trophy, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import type { Source } from '../api/types'
import { fmt } from '../lib/format'
import { late } from '../lib/late'
import { DISHES } from '../features/taste/dishes'
import { governmentSources, province2025 } from '../lib/references'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import { CompanyIcon, PeopleIcon, PlaceIcon, RoadIcon, WardsIcon } from './LayerIcon'

const HOW: [string, string][] = [
  ['Mật độ dân', 'Dân số chia cho diện tích trong bảng 2025. Gộp nhiều nơi thì chia tổng dân cho tổng diện tích.'],
  ['Điểm bán trên 10.000 dân', 'Cửa hàng tiện lợi, siêu thị, tạp hóa (hoặc mọi cửa hàng) × 10.000 / dân số.'],
  ['Mật độ đường', 'Số km đường nằm trong địa bàn chia cho km². Đoạn trùng ranh chỉ tính một lần.'],
  ['Mật độ công ty', 'Cơ sở biết vị trí tới cấp đường hoặc thửa, chia cho km². Không phải số pháp nhân.'],
  ['Điểm cơ hội', '100 × tổng (trọng số × chỉ số đã đưa về thang 0 đến 1). Cạnh tranh tính ngược chiều. Thiếu chỉ số thì không chấm.'],
  ['Bán kính', 'Đường chim bay trên mặt cầu WGS84. Dân trong vòng ước tính theo phần diện tích, coi như dân ở đều.'],
]

export default function SourcesDrawer() {
  const dialog = useRef<HTMLDialogElement>(null)
  const open = useApp((s) => s.sourcesOpen)
  const set = useApp((s) => s.set)
  const meta = useData((s) => s.meta)
  const provider = useData((s) => s.mapProvider)
  const providerNote = useData((s) => s.mapProviderNote)
  const [src, setSrc] = useState<Source[] | null>(null)
  useEffect(() => {
    if (open && meta && !src) api.get<{ items: Source[] }>('/sources', { release_id: meta.release_id }).then((r) => setSrc(r.items)).catch(() => setSrc([]))
  }, [open, meta, src])
  useEffect(() => {
    if (!open || !meta) return
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [open, meta])
  if (!open || !meta) return null
  const rc = meta.row_counts
  const cover = meta.coverage
  const people = Number(cover.population_sum)
  const all = meta.units.total
  const close = () => set({ sourcesOpen: false })
  const rows: { icon: ReactNode; name: string; n: string; note: string }[] = [
    { icon: <WardsIcon />, name: 'Xã, phường', n: fmt(rc.wards), note: `${meta.units.ward} phường và ${meta.units.commune} xã theo mốc 20/09/2026. Ranh từ OSM, mã chính thức.` },
    { icon: <PeopleIcon />, name: 'Dân số', n: `${cover.population_wards}`, note: 'Số dự kiến năm 2025, Công văn 2896/BNV-CQĐP.' },
    { icon: <RoadIcon />, name: 'Đường', n: `${fmt(rc.road_km)} km`, note: `${fmt(rc.roads)} đoạn, 3,2% có tên. Nhóm ngõ gồm cả đường dịch vụ và phố đi bộ.` },
    { icon: <PlaceIcon />, name: 'Điểm quan tâm', n: fmt(rc.pois - rc.pois_duplicate_flagged), note: `Có ở ${cover.poi_wards}/${all} địa bàn. Đã bỏ ${fmt(rc.pois_duplicate_flagged)} điểm trùng.` },
    { icon: <CompanyIcon />, name: 'Công ty (mẫu)', n: fmt(Number(cover.company_sites_used)), note: `Có ở ${cover.company_wards}/${all} địa bàn. Thêm ${fmt(rc.company_sites - Number(cover.company_sites_used))} cơ sở chỉ biết tới cấp khu vực, tìm được nhưng không tính.` },
    { icon: <Factory />, name: 'Khu, cụm công nghiệp', n: fmt(rc.industrial_zones), note: 'Vùng đã có trên OSM.' },
    { icon: <Trophy />, name: 'Được chấm điểm', n: `${meta.cohort.ward_codes.length}/${all}`, note: 'Đủ dân số, diện tích, đường, từ 10 điểm quan tâm và từ 2 điểm thương mại trên 10.000 dân.' },
  ]
  const base = provider === 'wemap' ? 'WeMap GL JS, kiểu và ô bản đồ từ WeMap.' : providerNote?.startsWith('CARTO') ? 'MapLibre cục bộ, chưa có nền trực tuyến.' : 'dự phòng CARTO/OSM. WeMap GL JS đã tích hợp, cần khóa truy cập hợp lệ.'
  return (
    <dialog ref={dialog} className="drawer-back" aria-label="Nguồn và phương pháp" onCancel={close} onClick={close}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-h"><h2>Nguồn và phương pháp</h2><button className="icon-btn" aria-label="Đóng nguồn" onClick={close}><X /></button></div>

        <section className="reference">
          <h3>Hai số dân cho năm 2025</h3>
          <div className="two-nums">
            <div><strong>{fmt(people)}</strong><span>cộng từ bảng cấp xã, đang dùng trên bản đồ</span></div>
            <div><strong>{fmt(province2025.people)}</strong><span>theo <a href={province2025.url} target="_blank" rel="noreferrer">Nghị quyết 202/2025/QH15</a></span></div>
          </div>
          <p>Chênh <b>{fmt(Math.abs(people - province2025.people))}</b> người, chưa có lời giải thích. Bảng cấp xã lấy qua Wikipedia, cần đối chiếu bản gốc.</p>
          <p>Diện tích trong bảng lệch hơn 10% so với ranh OSM ở Vân Sơn, Nam Dương, Kiên Lao và Chũ.</p>
        </section>

        <section>
          <h3>Dữ liệu đang dùng</h3>
          <ul className="data-rows">{rows.map((r, i) => <li key={r.name} style={late(i, 55)}>{r.icon}<b>{r.name}</b><strong>{r.n}</strong><p>{r.note}</p></li>)}</ul>
        </section>

        <section>
          <h3>Cách tính</h3>
          <dl className="how">{HOW.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </section>

        <section>
          <h3>Cần lưu ý</h3>
          <ul className="care">
            <li>Điểm và công ty là mẫu từ OSM: dày ở phố, thưa ở nông thôn và phía Bắc Giang cũ. Số 0 có thể là thiếu dữ liệu.</li>
            <li>Dân số là số dự kiến từ nguồn thứ cấp, không phải dân số hôm nay.</li>
            <li>Ngành của công ty suy từ tên và nhãn, chưa đối chiếu mã số thuế.</li>
            <li>Điểm cơ hội giúp chọn nơi khảo sát, không dự báo doanh thu.</li>
          </ul>
        </section>

        <details>
          <summary>Mốc hành chính và phiên bản</summary>
          <ul className="care">
            <li>Thành phố Bắc Ninh trực thuộc Trung ương theo Nghị quyết 39/2026/QH16, mã 24. 12 xã lên phường theo Nghị quyết 388/NQ-UBTVQH16.</li>
            <li>Tên cũ dẫn về đơn vị mới theo Nghị quyết 1658/NQ-UBTVQH15 (314 dòng), nên tìm bằng tên cũ vẫn ra.</li>
            <li>Bản dữ liệu <code>{meta.release_id}</code>, tạo ngày {new Date(meta.created_at).toLocaleDateString('vi-VN')}.</li>
            <li>Bản đồ nền: {base}</li>
          </ul>
        </details>
        <details>
          <summary>Đặc sản trong phim ({DISHES.length})</summary>
          {DISHES.map((d) => (
            <div key={d.id} className="src">
              <b>{d.name}</b>
              <p>{d.ward}. {d.line}</p>
              <a href={d.source} target="_blank" rel="noreferrer">Mở nguồn<ArrowUpRight size={15} aria-hidden="true" /></a>
            </div>
          ))}
        </details>
        <details>
          <summary>Danh mục nguồn ({src?.length ?? '…'})</summary>
          {src?.length === 0 && <button className="btn" onClick={() => setSrc(null)}>Tải lại danh mục nguồn</button>}
          {(src ?? []).map((s) => (
            <div key={s.source_id} className="src">
              <b>{s.title}</b>
              <p>{s.organization}. Dữ liệu {s.data_as_of}, truy cập {s.access_date}, {s.license}. <code>{s.source_id}</code></p>
              <p>{s.locator}{s.notes ? `. ${s.notes}` : ''}</p>
              {s.url && <a href={s.url} target="_blank" rel="noreferrer">Mở nguồn<ArrowUpRight size={15} aria-hidden="true" /></a>}
              {governmentSources[s.source_id] && <a href={governmentSources[s.source_id]} target="_blank" rel="noreferrer">Đối chiếu trên cổng Chính phủ<ArrowUpRight size={15} aria-hidden="true" /></a>}
            </div>
          ))}
        </details>
        <p className="foot-note">© OpenStreetMap contributors (ODbL 1.0), Wikipedia (CC BY-SA 4.0) và văn bản pháp luật công khai.</p>
      </aside>
    </dialog>
  )
}
