import { create } from 'zustand'

const system = matchMedia('(prefers-reduced-motion: reduce)')
const key = 'bacninh.motion'
let enabled = true
try { enabled = localStorage.getItem(key) !== 'off' } catch { /* Storage may be disabled */ }

export const useMotion = create<{
  active: boolean
  reduced: boolean
  toggle: () => void
  preview: string | null
}>((set) => ({
  active: enabled && !system.matches,
  reduced: system.matches,
  toggle: () => {
    if (system.matches) return
    enabled = !enabled
    set({ active: enabled })
    try { localStorage.setItem(key, enabled ? 'on' : 'off') } catch { /* Keep the session preference */ }
  },
  preview: null,
}))

function sync() {
  useMotion.setState({ active: enabled && !system.matches, reduced: system.matches })
}
system.addEventListener('change', sync)
if (import.meta.hot) import.meta.hot.dispose(() => system.removeEventListener('change', sync))

export function previewWard(code: string | null) {
  useMotion.setState({ preview: code })
}
