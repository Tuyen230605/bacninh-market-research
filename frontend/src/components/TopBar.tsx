import { BookOpen } from 'lucide-react'
import { useApp } from '../store/app'
import { goHome } from '../store/screen'
import Brand from './Brand'
import MotionToggle from './MotionToggle'
import ScreenNav from './ScreenNav'

/** Name and navigation. They stand at the same place on every screen. */
export function TopLead() {
  return (
    <>
      <button className="top-brand" onClick={goHome} aria-label="Bắc Ninh, về màn mở đầu"><Brand /><span>Bắc Ninh</span></button>
      <ScreenNav />
    </>
  )
}
export function TopTools() {
  return (
    <div className="top-tools">
      <MotionToggle />
      <button className="btn" onClick={() => useApp.getState().set({ sourcesOpen: true })} aria-label="Nguồn và phương pháp" title="Nguồn và phương pháp"><BookOpen /></button>
    </div>
  )
}

/** Header of the three presentation screens. The analysis workspace adds search and tools of its own. */
export default function TopBar() {
  return <header className="topbar"><TopLead /><TopTools /></header>
}
