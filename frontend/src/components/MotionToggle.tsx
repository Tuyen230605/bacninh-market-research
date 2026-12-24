import { useMotion } from '../store/motion'

export default function MotionToggle() {
  const { active, reduced, toggle } = useMotion()
  return (
    <button className="btn motion-toggle" aria-label="Hiệu ứng chuyển động" disabled={reduced} aria-pressed={active} onClick={toggle}
      title={reduced ? 'Thiết bị đang bật giảm chuyển động' : active ? 'Tắt hiệu ứng chuyển động' : 'Bật hiệu ứng chuyển động'}>
      <span aria-hidden="true"><i /><i /><i /><i /><i /></span>
    </button>
  )
}
