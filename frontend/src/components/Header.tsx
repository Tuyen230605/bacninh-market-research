import { useApp } from '../store/app'
import { useData } from '../store/data'
import SearchBox from './SearchBox'

export default function Header({ onDemo }: { onDemo: () => void }) {
  const meta = useData((s) => s.meta)
  const set = useApp((s) => s.set)
  const reset = useApp((s) => s.resetFilters)
  const fly = useApp((s) => s.fly)
  return (
    <header className="hdr">
      <div className="brand">
        <div className="logo" aria-hidden>BN</div>
        <div>
          <div className="title">Bắc Ninh Market Research</div>
          <div className="subtitle">Thành phố Bắc Ninh · WebGIS hỗ trợ quyết định khảo sát mặt bằng bán lẻ</div>
        </div>
      </div>
      <div className="chips">
        <span className="chip strong" title="Mốc địa giới hành chính áp dụng toàn hệ thống">ĐVHC 20/09/2026</span>
        {meta && <span className="chip">{meta.units.total} đơn vị · {meta.units.ward} phường · {meta.units.commune} xã</span>}
        <span className="chip" title="Kỳ dữ liệu dân số">Dân số: quy mô 2025</span>
        <span className="chip" title="Snapshot dữ liệu OSM">OSM 16/12/2026</span>
      </div>
      <SearchBox />
      <div className="hdr-actions">
        <button className="btn primary" onClick={onDemo}>▶ Kịch bản demo</button>
        <button className="btn" onClick={() => set({ sourcesOpen: true })} title="Nguồn, phương pháp, chất lượng">ⓘ Nguồn & PP</button>
        <button className="btn ghost" onClick={() => { reset(); if (meta) fly({ bbox: meta.bbox, zoom: 9 }) }} title="Xóa mọi lọc, về toàn thành phố">⟲ Reset</button>
      </div>
    </header>
  )
}
