import { ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { late } from '../lib/late'
import { loadPresets, surveyView, type DemoPresets } from '../lib/presets'
import { ALL_LAYERS, DEFAULT_WEIGHTS, useApp } from '../store/app'
import { useData } from '../store/data'

interface Step { t: string; title: string; say: string[]; apply: (p: DemoPresets) => void }

const s = () => useApp.getState()
const PREVIEW_MS = 9000
const STEPS: Step[] = [
  {
    t: '0:00 đến 0:40', title: 'Bài toán và sáu lớp',
    say: [
      'Một chuỗi cửa hàng tiện lợi cần chọn nơi khảo sát mặt bằng ở Bắc Ninh.',
      'Từ 20/09/2026 có 99 đơn vị: 45 phường và 54 xã. Dân số là số dự kiến năm 2025.',
      'Cả sáu lớp và khu công nghiệp đang bật. Cột trái ghi số lượng của từng lớp.',
    ],
    apply: (p) => { s().resetFilters(); s().set({ activeTab: 'overview', metric: 'density', visibleLayers: ALL_LAYERS, target: p.target, scoreWeights: DEFAULT_WEIGHTS, radiusCenters: { A: null, B: null } }); const m = useData.getState().meta; if (m) s().fly({ bbox: m.bbox }) },
  },
  {
    t: '0:40 đến 1:40', title: 'Dân ở đâu, cửa hàng ở đâu',
    say: [
      'Dân dồn về Bắc Giang, Phương Liễu và quanh khu công nghiệp. Nơi đông nhất và thưa nhất chênh nhau 98 lần.',
      'Bản đồ đang tô theo số điểm bán trên 10.000 dân. Đây là số OSM đã ghi nhận, có thể còn thiếu.',
      'Nhóm Mua sắm đang được lọc: con số, biểu đồ và bản đồ đổi cùng lúc.',
    ],
    apply: (p) => { s().set({ activeTab: 'overview', metric: 'target_per_10k', categories: ['retail'] }); s().fly({ bbox: p.camera.bbox }) },
  },
  {
    t: '1:40 đến 2:40', title: 'Ba phường khác hẳn nhau',
    say: [
      'Kinh Bắc là lõi đô thị, Phương Liễu cạnh khu công nghiệp, Lương Tài còn nhiều nông thôn.',
      'Số màu xanh là bên có lợi thế. Nơi đông dân thường cũng nhiều đối thủ.',
    ],
    apply: (p) => { s().set({ activeTab: 'compare', categories: [], metric: 'density', compareWardCodes: p.compare }); s().fly({ bbox: p.camera.bbox }) },
  },
  {
    t: '2:40 đến 3:40', title: 'Hai điểm khảo sát, 1 km rồi 2 km',
    say: [
      'A ở trung tâm cũ, B gần khu công nghiệp. Bảng đếm đối thủ, điểm quan tâm, công ty và đường tới đường chính.',
      'Số dân trong vòng là ước tính. Bấm 2 km để xem kết quả đổi theo bán kính.',
      'Vòng tròn theo đường chim bay, không phải thời gian đi.',
    ],
    apply: (p) => { s().set({ activeTab: 'radius', visibleLayers: ['province', 'wards', 'roads'], radiusM: p.radius.radius_m, radiusCenters: { A: p.radius.A, B: p.radius.B }, includePopEstimate: true }); s().fly(surveyView(p.radius.A, p.radius.B, p.radius.radius_m)) },
  },
  {
    t: '3:40 đến 4:20', title: 'Năm nơi nên khảo sát trước',
    say: [
      'Bản đồ tô theo điểm cơ hội, năm nơi dẫn đầu được đánh số. Thanh bốn màu cho biết điểm đến từ đâu.',
      'Bấm hạng 1 để xem mặt mạnh, mặt yếu và vị trí so với trung vị.',
      'Ở biểu đồ Dân và đối thủ, góc “Mở mới” là nơi đông dân mà ít điểm bán.',
    ],
    apply: () => { s().set({ activeTab: 'opportunity', scoreWeights: DEFAULT_WEIGHTS }) },
  },
  {
    t: '4:20 đến 5:00', title: 'Đổi cách tính, hạng có đổi?',
    say: [
      'Cách tính “Tránh cạnh tranh”: ▲▼ cho biết nơi nào lên, nơi nào xuống so với “Cân bằng”.',
      '“Bền” là tỷ lệ vẫn vào top 5 qua 400 lần thử trọng số, không phải xác suất thành công.',
    ],
    apply: (p) => { s().set({ activeTab: 'opportunity', scoreWeights: p.weights_alt }) },
  },
  {
    t: '5:00 đến 6:00', title: 'Kết luận và giới hạn',
    say: [
      'Chuỗi lớn: khảo sát hạng 1 và 2, nơi có độ bền cao, với mô hình khác biệt. Nhà đầu tư nhỏ: xem nhóm “Mở mới”.',
      'Đếm cửa hàng tại chỗ trước khi quyết định, vì OSM còn thiếu.',
      'Bảng bên phải ghi nguồn, cách tính và những điều cần lưu ý.',
    ],
    apply: () => { s().set({ sourcesOpen: true, scoreWeights: DEFAULT_WEIGHTS }) },
  },
]

export default function DemoGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [playing, setPlaying] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const sourcesOpen = useApp((state) => state.sourcesOpen)
  const progress = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const [mini, setMini] = useState(false)
  const [i, setI] = useState(0)
  const [presets, setPresets] = useState<DemoPresets | null>(null)
  const meta = useData((st) => st.meta)
  const [warn, setWarn] = useState<string | null>(null)

  useEffect(() => {
    const synchronize = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', synchronize)
    return () => document.removeEventListener('visibilitychange', synchronize)
  }, [])
  useEffect(() => {
    elapsed.current = 0
    if (progress.current) progress.current.style.transform = 'scaleX(0)'
  }, [i])
  useEffect(() => {
    if (!open || !presets || warn || !playing || hidden || sourcesOpen) return
    if (i === STEPS.length - 1) return
    const start = performance.now() - elapsed.current
    let frame: number
    const tick = (now: number) => {
      elapsed.current = Math.max(0, now - start)
      const ratio = Math.min(1, elapsed.current / PREVIEW_MS)
      if (progress.current) progress.current.style.transform = 'scaleX(' + ratio + ')'
      if (ratio < 1) frame = requestAnimationFrame(tick)
      else {
        if (i === STEPS.length - 2) setPlaying(false)
        setI(i + 1)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [i, playing, open, hidden, sourcesOpen, presets, warn])

  useEffect(() => {
    if (!open) return
    loadPresets().then((p) => {
      setPresets(p)
      if (!p) setWarn('Không tải được cấu hình trình chiếu. Hãy kiểm tra demo-presets.json.')
      // validate presets against the live release (TECH §14)
      if (p && meta) {
        const bad = [...p.compare, p.focus_ward].filter((c) => !meta.cohort.ward_codes.includes(c) && !useData.getState().wards[c])
        setWarn(p.release_id !== meta.release_id ? `Kịch bản này viết cho bản dữ liệu ${p.release_id}, đang chạy ${meta.release_id}.` : bad.length ? `Mã không hợp lệ: ${bad.join(', ')}` : null)
      }
    })
  }, [open, meta])
  useEffect(() => {
    if (!open || !presets || warn) return
    s().set({ sourcesOpen: false, pickSlot: null })
    // Direct navigation must give the same result as stepping forward.
    for (let step = 0; step <= i; step++) STEPS[step].apply(presets)
  }, [i, open, presets, warn])
  const go = (index: number) => {
    const step = Math.max(0, Math.min(STEPS.length - 1, index))
    if (step === STEPS.length - 1) setPlaying(false)
    setI(step)
  }
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => {
      if (s().sourcesOpen) return
      if ((e.target as HTMLElement)?.matches('input,select,[role=tab]')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(i + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(i - 1)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, i])
  if (!open) return null
  const st = STEPS[i]
  const last = i === STEPS.length - 1
  const label = playing ? 'Tạm dừng' : last ? 'Phát lại' : 'Tự chạy'
  return (
    <div className="demo" role="dialog" aria-label="Kịch bản demo">
      <div className="demo-h">
        <div><span className="demo-t">Bước {i + 1}/{STEPS.length}, phút {st.t}</span><b key={i} aria-live="polite">{st.title}</b></div>
        <button className="icon-btn" aria-label="Thu gọn lời dẫn" aria-expanded={!mini} onClick={() => setMini(!mini)}>{mini ? <Plus /> : <Minus />}</button>
        <button className="icon-btn" onClick={onClose} aria-label="Đóng"><X /></button>
      </div>
      {warn && <div className="error-inline" role="alert">{warn}</div>}
      {!mini && <ul key={i}>{st.say.map((x, k) => <li key={k} style={late(k, 110)}>{x}</li>)}</ul>}
      <div className="demo-clock" aria-hidden="true"><div ref={progress} /></div>
      <div className="demo-nav">
        <button className="cta small autoplay" disabled={!presets || !!warn} onClick={() => {
          if (last) setI(0)
          if (!playing) setMini(true)
          setPlaying(!playing)
        }} title="Xem nhanh, 9 giây mỗi bước" aria-label={label}>
          {playing ? <Pause /> : last ? <RotateCcw /> : <Play />}<span>{label}</span>
        </button>
        <div className="dots">{STEPS.map((_, k) => <button aria-current={k === i ? 'step' : undefined} aria-label={`Bước ${k + 1}`} key={k} className={k === i ? 'on' : ''} onClick={() => go(k)} />)}</div>
        <button className="icon-btn" aria-label="Bước trước" disabled={i === 0} onClick={() => go(i - 1)}><ChevronLeft /></button>
        <button className="icon-btn" aria-label="Bước tiếp theo" disabled={last} onClick={() => go(i + 1)}><ChevronRight /></button>
      </div>
    </div>
  )
}
