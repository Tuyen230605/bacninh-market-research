import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { Source } from '../api/types'
import { fmt } from '../lib/format'
import { governmentSources, province2025 } from '../lib/references'
import { useApp } from '../store/app'
import { useData } from '../store/data'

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
  return (
    <dialog ref={dialog} className="drawer-back" aria-label="Nguồn và phương pháp" onCancel={() => set({ sourcesOpen: false })} onClick={() => set({ sourcesOpen: false })}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-h"><h2>Nguồn, phương pháp & chất lượng</h2><button className="btn ghost" aria-label="Đóng nguồn" onClick={() => set({ sourcesOpen: false })}>✕</button></div>
        <section className="reference">
          <b>Hai số liệu dân số năm 2025</b>
          <p>Bản đồ cộng bảng dự kiến cấp xã được {fmt(Number(meta.coverage.population_sum))} người. Bảng này lấy qua Wikipedia, cần đối chiếu bản gốc Công văn 2896.</p>
          <p><a href={province2025.url} target="_blank" rel="noreferrer">Nghị quyết 202/2025/QH15 ↗</a> ghi {fmt(province2025.people)} người và {fmt(province2025.area, 2)} km² khi hợp nhất Bắc Giang với Bắc Ninh. Chênh lệch {fmt(Math.abs(Number(meta.coverage.population_sum) - province2025.people))} người chưa được giải thích. Các mật độ trên bản đồ dùng cùng bảng cấp xã.</p>
          <p>Diện tích trong bảng lệch trên 10% so với hình học OSM tại Vân Sơn, Nam Dương, Kiên Lao và Chũ. Cần đối soát trước khi sử dụng.</p>
        </section>
        <section>
          <h3>Phạm vi & mốc</h3>
          <ul>
            <li><b>Thành phố Bắc Ninh</b> trực thuộc Trung ương (NQ 39/2026/QH16), mã cấp tỉnh <b>24</b>, mốc ĐVHC <b>20/09/2026</b>: {meta.units.total} đơn vị = {meta.units.ward} phường + {meta.units.commune} xã (12 xã lên phường theo NQ 388/NQ-UBTVQH16).</li>
            <li>Ánh xạ đơn vị cũ → mới theo NQ 1658/NQ-UBTVQH15 (314 dòng, gồm một dòng diện tích Trường bắn TB1 và một xã giữ nguyên). Hệ thống dùng tên cũ để tìm kiếm.</li>
            <li>Release <code>{meta.release_id}</code> · schema {String((meta as unknown as { schema_version?: string }).schema_version ?? '')} · tạo {meta.created_at}</li>
            <li>Bản đồ nền: {provider === 'wemap' ? 'WeMap GL JS (wemap-gl-js, FIMO) – style và tile từ hạ tầng WeMap' : providerNote?.startsWith('CARTO') ? 'MapLibre cục bộ, chưa có nền trực tuyến' : 'dự phòng CARTO/OSM (WeMap GL JS đã tích hợp, cần VITE_WEMAP_ACCESS_TOKEN)'} · dữ liệu 6 lớp do nhóm xử lý và phục vụ qua API nội bộ.</li>
          </ul>
        </section>
        <section>
          <h3>Dữ liệu trong release</h3>
          <table className="tbl compact">
            <tbody>
              <tr><td>Xã/phường (polygon OSM + mã chính thức)</td><td>{fmt(rc.wards)}</td></tr>
              <tr><td>Dân số có số liệu</td><td>{fmt(rc.population_known)}/{fmt(rc.population_rows)} – quy mô 2025, CV 2896/BNV-CQĐP</td></tr>
              <tr><td>Đường (đoạn / km)</td><td>{fmt(rc.roads)} / {fmt(rc.road_km)} km</td></tr>
              <tr><td>POI (trùng lặp gắn cờ)</td><td>{fmt(rc.pois)} ({fmt(rc.pois_duplicate_flagged)})</td></tr>
              <tr><td>Cơ sở / mã DN nội bộ</td><td>{fmt(rc.company_sites)} / {fmt(rc.companies)} – mẫu thu thập</td></tr>
              <tr><td>Khu/cụm công nghiệp</td><td>{fmt(rc.industrial_zones)}</td></tr>
              <tr><td>Tập chấm điểm</td><td>{meta.cohort.ward_codes.length} vùng · loại {meta.cohort.excluded_count}</td></tr>
            </tbody>
          </table>
          <p><b>Phạm vi phân tích</b> sau khi loại {fmt(rc.pois_duplicate_flagged)} POI bị gắn cờ trùng còn {fmt(rc.pois - rc.pois_duplicate_flagged)} điểm tại {meta.coverage.poi_wards}/{meta.units.total} vùng. Có {meta.coverage.company_sites_used}/{rc.company_sites} cơ sở đạt độ chính xác cấp đường hoặc thửa đất, phủ {meta.coverage.company_wards}/{meta.units.total} vùng. Tìm kiếm vẫn tra được điểm cấp khu vực.</p>
          <p>Nhóm ngõ gồm cả đường dịch vụ và phố đi bộ. 3,2% đoạn đường có tên trong nguồn. Số địa điểm được ghi nhận bằng 0 có thể do thiếu dữ liệu.</p>
        </section>
        <section>
          <h3>Phương pháp chỉ số</h3>
          <ul className="small">
            <li>Mật độ dân = dân số / diện tích bảng 2025 (km²). Khi gộp vùng, chia tổng dân cho tổng diện tích có đủ dữ liệu.</li>
            <li>Cạnh tranh = POI mua sắm (hoặc tiện lợi/siêu thị/tạp hóa) × 10.000 / dân số.</li>
            <li>Mật độ đường = Σ km đoạn đường giao từng xã / km² (đoạn trùng ranh tính 1 lần, mã nhỏ hơn).</li>
            <li>Mật độ cơ sở DN = cơ sở có độ chính xác ≥ street / km² (không phải số pháp nhân).</li>
            <li>Điểm cơ hội = 100 × Σ wᵢ·Nᵢ, min–max trên cohort cố định; cạnh tranh đảo chiều; thiếu → loại, không coi là 0.</li>
            <li>Nhóm chấm điểm có dân số trong bảng, có diện tích, có đường, ≥ 10 POI và ≥ 2 POI thương mại/10k dân (độ phủ OSM đủ để đo cạnh tranh).</li>
            <li>Bán kính: geodesic WGS84, đường chim bay; ước tính dân trong vòng theo tỷ lệ diện tích (gắn nhãn ƯỚC TÍNH).</li>
          </ul>
        </section>
        <section>
          <h3>Nguồn ({src?.length ?? '…'})</h3>
          <div className="sources">
            {src?.length === 0 && <button className="btn" onClick={() => setSrc(null)}>Tải lại danh mục nguồn</button>}
            {(src ?? []).map((s) => (
              <div key={s.source_id} className="src">
                <div><code>{s.source_id}</code> <b>{s.title}</b></div>
                <div className="small muted">{s.organization} · dữ liệu {s.data_as_of} · truy cập {s.access_date} · {s.license}</div>
                <div className="small">{s.locator}{s.notes ? ` – ${s.notes}` : ''}</div>
                {s.url && <a className="small" href={s.url} target="_blank" rel="noreferrer">Nguồn trong bản phát hành ↗</a>}
                {governmentSources[s.source_id] && <a className="small" href={governmentSources[s.source_id]} target="_blank" rel="noreferrer"> · Đối chiếu trên cổng Chính phủ ↗</a>}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h3>Hạn chế</h3>
          <ul className="small">
            <li>POI/DN là <b>mẫu thu thập</b> từ OSM – độ phủ cao ở đô thị lõi, thấp ở nông thôn/phía Bắc Giang cũ; không đại diện toàn bộ.</li>
            <li>Dân số là quy mô dự kiến 2025 (nguồn thứ cấp), cần đối chiếu niên giám/văn bản gốc; không diễn giải là dân số hiện tại.</li>
            <li>Ngành DN suy luận từ tên/tag; chưa đối chiếu mã số thuế với Cổng ĐKDN quốc gia.</li>
            <li>Điểm cơ hội là <b>công cụ sàng lọc khảo sát</b>, không dự báo doanh thu, không cam kết lợi nhuận.</li>
          </ul>
          <div className="small muted">© OpenStreetMap contributors (ODbL 1.0) · Wikipedia (CC BY-SA 4.0) · văn bản QPPL công khai.</div>
        </section>
      </aside>
    </dialog>
  )
}
