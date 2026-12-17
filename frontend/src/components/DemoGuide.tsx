import { useEffect, useState } from 'react'
import { loadPresets, type DemoPresets } from '../lib/presets'
import { DEFAULT_LAYERS, DEFAULT_WEIGHTS, useApp } from '../store/app'
import { useData } from '../store/data'

interface Step { t: string; title: string; say: string[]; apply: (p: DemoPresets) => void }

const s = () => useApp.getState()
const STEPS: Step[] = [
  {
    t: '0:00–0:40', title: 'Bài toán kinh doanh & toàn cảnh 6 lớp',
    say: [
      'Tình huống: một chuỗi cửa hàng tiện lợi cần chọn nơi KHẢO SÁT mặt bằng ở Thành phố Bắc Ninh.',
      'Mốc ĐVHC 20/09/2026: 99 đơn vị (45 phường, 54 xã) – nhãn trên header; dân số quy mô 2025.',
      'Bật nhanh 6 lớp: địa giới, xã/phường, đường, POI, dân số, doanh nghiệp (+ KCN). Chỉ vào trạng thái/số lượng từng lớp ở cột trái.',
    ],
    apply: (p) => { s().resetFilters(); s().set({ activeTab: 'overview', metric: 'density', visibleLayers: DEFAULT_LAYERS, target: p.target, scoreWeights: DEFAULT_WEIGHTS, radiusCenters: { A: null, B: null } }); const m = useData.getState().meta; if (m) s().fly({ bbox: m.bbox }) },
  },
  {
    t: '0:40–1:40', title: 'Dashboard, lọc & choropleth',
    say: [
      'Choropleth mật độ: dân dồn vào các phường lõi (Bắc Giang, Phương Liễu, Kinh Bắc, Từ Sơn) và quanh KCN; vùng núi phía Đông Bắc (Sơn Động, Lục Ngạn cũ) thưa nhất – chênh nhau gần 100 lần.',
      'Đổi sang “Cửa hàng /10.000 dân”: thấy ngay nơi đã bão hòa và nơi còn khoảng trống.',
      'Lọc POI “Mua sắm”: KPI, biểu đồ, bản đồ cập nhật cùng lúc (cùng một bộ lọc). Bảng Phường vs Xã cho thấy khác biệt đô thị – nông thôn.',
    ],
    apply: (p) => { s().set({ activeTab: 'overview', metric: 'target_per_10k', categories: ['retail'] }); s().fly({ bbox: p.camera.bbox }) },
  },
  {
    t: '1:40–2:40', title: 'So sánh 3 địa bàn tương phản',
    say: [
      'Đô thị lõi – công nghiệp/đô thị – nông thôn: so mật độ, cạnh tranh/10k dân, dân/1 cửa hàng, mật độ đường, cơ sở DN.',
      'Đọc ô xanh (tốt nhất theo hướng chỉ số) và “Nhận định nhanh”: nhu cầu cao chưa chắc là cơ hội nếu đã bão hòa.',
    ],
    apply: (p) => { s().set({ activeTab: 'compare', categories: [], metric: 'density', compareWardCodes: p.compare }); s().fly({ bbox: p.camera.bbox }) },
  },
  {
    t: '2:40–3:40', title: 'Khảo sát 2 vị trí ứng viên – 1 km rồi 2 km',
    say: [
      'A (trung tâm cũ) và B (gần KCN): đếm đối thủ trực tiếp, POI, cơ sở DN, khoảng cách tới đường chính – cùng bộ lọc.',
      'Bật “Ước tính dân trong bán kính” (gắn nhãn ƯỚC TÍNH) → dân/1 cửa hàng tiện lợi. Bấm 2 km để thấy độ nhạy theo bán kính.',
      'Nhấn mạnh: bán kính đường chim bay, không phải thời gian di chuyển.',
    ],
    apply: (p) => { s().set({ activeTab: 'radius', radiusM: p.radius.radius_m, radiusCenters: { A: p.radius.A, B: p.radius.B }, includePopEstimate: true }); s().fly({ center: [(p.radius.A[0] + p.radius.B[0]) / 2, (p.radius.A[1] + p.radius.B[1]) / 2], zoom: 11.6 }) },
  },
  {
    t: '3:40–4:20', title: 'Top 5 cơ hội – giải thích điểm',
    say: [
      'Bản đồ chuyển sang điểm cơ hội; top 5 viền đậm. Thanh màu = đóng góp của nhu cầu / ít cạnh tranh / kết nối / hoạt động DN.',
      'Bấm hạng #1: chiến lược gợi ý (Mở mới / Khác biệt / Mô hình nhỏ / Tránh), điểm mạnh – yếu so với trung vị cohort, dư địa cửa hàng, độ tin cậy dữ liệu.',
      'Ma trận Nhu cầu × Cạnh tranh: góc xanh lá = nhu cầu cao, cạnh tranh thấp → ưu tiên khảo sát.',
    ],
    apply: () => { s().set({ activeTab: 'opportunity', scoreWeights: DEFAULT_WEIGHTS }) },
  },
  {
    t: '4:20–5:00', title: 'Đổi trọng số – kiểm tra độ nhạy',
    say: [
      'Kịch bản “Tránh cạnh tranh” (nhà đầu tư nhỏ): ▲▼ cho thấy vùng nào lên/xuống hạng; vùng gắn nhãn “Mở mới” nổi lên – đúng logic kinh tế: ít đối thủ quan trọng hơn quy mô cầu.',
      'Cột “Độ bền”: % trong 400 bộ trọng số ngẫu nhiên vùng vẫn lọt top 5 → đề xuất không phụ thuộc một bộ trọng số chủ quan.',
    ],
    apply: (p) => { s().set({ activeTab: 'opportunity', scoreWeights: p.weights_alt }) },
  },
  {
    t: '5:00–6:00', title: 'Kết luận, hạn chế, minh chứng',
    say: [
      'Kết luận 1 câu: chuỗi lớn → khảo sát vùng #1–#2 có độ bền cao (chiến lược khác biệt hóa); nhà đầu tư nhỏ → vùng “Mở mới” ít cạnh tranh. Trung tâm cũ đông nhưng đã bão hòa.',
      'Hạn chế 1 câu: POI/DN là mẫu OSM (độ phủ không đều), dân số quy mô 2025 – đã kiểm soát bằng cohort đủ dữ liệu và nhãn độ tin cậy.',
      'Mở “Nguồn & PP”: nguồn, công thức, QA; kiến trúc ETL → API → WebGIS; tái lập bằng 1 lệnh.',
    ],
    apply: () => { s().set({ sourcesOpen: true, scoreWeights: DEFAULT_WEIGHTS }) },
  },
]

export default function DemoGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [presets, setPresets] = useState<DemoPresets | null>(null)
  const meta = useData((st) => st.meta)
  const [warn, setWarn] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    loadPresets().then((p) => {
      setPresets(p)
      // validate presets against the live release (TECH §14)
      if (p && meta) {
        const bad = [...p.compare, p.focus_ward].filter((c) => !meta.cohort.ward_codes.includes(c) && !useData.getState().wards[c])
        setWarn(p.release_id !== meta.release_id ? `Preset cho release ${p.release_id} ≠ ${meta.release_id}` : bad.length ? `Mã không hợp lệ: ${bad.join(', ')}` : null)
      }
    })
  }, [open, meta])
  useEffect(() => { if (open && presets) STEPS[i].apply(presets) }, [i, open, presets])
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') setI((x) => Math.min(STEPS.length - 1, x + 1))
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') setI((x) => Math.max(0, x - 1))
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open])
  if (!open) return null
  const st = STEPS[i]
  return (
    <div className="demo" role="dialog" aria-label="Kịch bản demo">
      <div className="demo-h">
        <span className="demo-t">{st.t}</span>
        <b>Bước {i + 1}/{STEPS.length}: {st.title}</b>
        <button className="btn ghost small" onClick={onClose} aria-label="Đóng">✕</button>
      </div>
      {warn && <div className="error-inline">{warn}</div>}
      <ul>{st.say.map((x, k) => <li key={k}>{x}</li>)}</ul>
      <div className="demo-nav">
        <button className="btn small" disabled={i === 0} onClick={() => setI(i - 1)}>← Trước</button>
        <div className="dots">{STEPS.map((_, k) => <span key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} />)}</div>
        <button className="btn small primary" disabled={i === STEPS.length - 1} onClick={() => setI(i + 1)}>Tiếp →</button>
      </div>
    </div>
  )
}
