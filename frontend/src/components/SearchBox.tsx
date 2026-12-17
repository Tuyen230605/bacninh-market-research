import { useEffect, useRef, useState } from 'react'
import { api, isAbort } from '../api/client'
import type { SearchItem } from '../api/types'
import { useApp } from '../store/app'
import { useData } from '../store/data'

export default function SearchBox() {
  const [q, setQ] = useState('')
  const [items, setItems] = useState<SearchItem[] | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const meta = useData((s) => s.meta)
  const ac = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!meta || q.trim().length < 2) { setItems(null); return }
    ac.current?.abort()
    const c = new AbortController()
    ac.current = c
    const t = setTimeout(() => {
      api.get<{ items: SearchItem[] }>('/search', { release_id: meta.release_id, q: q.trim(), page_size: 12 }, c.signal)
        .then((r) => { setItems(r.items); setActive(0) })
        .catch((e) => { if (!isAbort(e)) setItems([]) })
    }, 280)
    return () => { clearTimeout(t); c.abort() }
  }, [q, meta])

  const choose = (it: SearchItem) => {
    const s = useApp.getState()
    if (it.kind === 'ward') {
      s.set({ focusWard: it.id, selectedWardCodes: [it.id] })
      if (it.bbox) s.fly({ bbox: it.bbox, zoom: 14 })
    } else if (it.point) {
      s.fly({ center: it.point, zoom: 16.5 })
      s.set({ selectedFeature: { layer: it.kind, id: it.id } })
    }
    setOpen(false)
    setQ(it.label)
  }

  return (
    <div className="search" role="combobox" aria-expanded={open} aria-haspopup="listbox">
      <input
        value={q}
        placeholder="Tìm xã/phường (cả tên cũ), POI, doanh nghiệp…"
        aria-label="Tìm kiếm"
        onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onKeyDown={(e) => {
          if (!items?.length) return
          if (e.key === 'ArrowDown') { setActive((a) => Math.min(items.length - 1, a + 1)); e.preventDefault() }
          if (e.key === 'ArrowUp') { setActive((a) => Math.max(0, a - 1)); e.preventDefault() }
          if (e.key === 'Enter') choose(items[active])
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      {open && items && (
        <ul className="search-list" role="listbox">
          {items.length === 0 && <li className="empty">Không tìm thấy kết quả cho “{q}”</li>}
          {items.map((it, i) => (
            <li key={it.kind + it.id} role="option" aria-selected={i === active} className={i === active ? 'active' : ''} onMouseDown={() => choose(it)}>
              <span className={`kind k-${it.kind}`}>{it.kind === 'ward' ? 'Xã/P' : it.kind === 'poi' ? 'POI' : 'DN'}</span>
              <span className="lbl">{it.label}</span>
              <span className="sub">{it.subtitle}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
