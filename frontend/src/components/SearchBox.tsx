import { Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, isAbort } from '../api/client'
import type { SearchItem } from '../api/types'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import { CompanyIcon, PlaceIcon, WardsIcon } from './LayerIcon'

const KIND = { ward: { Icon: WardsIcon, name: 'Địa bàn' }, poi: { Icon: PlaceIcon, name: 'Điểm quan tâm' }, site: { Icon: CompanyIcon, name: 'Công ty' } }

export default function SearchBox({ onChoose }: { onChoose?: () => void }) {
  const [q, setQ] = useState('')
  const [items, setItems] = useState<SearchItem[] | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const meta = useData((s) => s.meta)
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !(event.target as HTMLElement).matches('input:not([type=checkbox]),select,textarea,[contenteditable=true]') && !useApp.getState().sourcesOpen) {
        event.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (open) document.getElementById('result-' + active)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  useEffect(() => {
    if (!open || !meta || q.trim().length < 2) return
    const c = new AbortController()
    const t = setTimeout(() => {
      api.get<{ items: SearchItem[] }>('/search', { release_id: meta.release_id, q: q.trim(), page_size: 12 }, c.signal)
        .then((r) => { setItems(r.items); setActive(0) })
        .catch((e) => { if (!isAbort(e)) setError(true) })
    }, 280)
    return () => { clearTimeout(t); c.abort() }
  }, [q, meta, open])

  const choose = (it: SearchItem) => {
    const s = useApp.getState()
    if (it.kind === 'ward') {
      s.set({ activeTab: 'overview', pickSlot: null, focusWard: it.id, selectedWardCodes: [it.id], selectedFeature: null })
      if (it.bbox) s.fly({ bbox: it.bbox, zoom: 14 })
    } else if (it.point) {
      const layer = it.kind === 'poi' ? 'pois' : 'company_sites'
      s.set({ selectedFeature: { layer: it.kind, id: it.id }, pickSlot: null,
        visibleLayers: [...new Set([...s.visibleLayers, layer] as const)] })
    }
    setOpen(false)
    setItems(null); setQ(it.label)
    onChoose?.()
  }

  return (
    <div className="search">
      <Search size={18} />
      <input ref={input} maxLength={80} role="combobox" aria-expanded={open && !!items} aria-controls="results" aria-autocomplete="list"
        aria-activedescendant={open && items?.length ? 'result-' + active : undefined}
        value={q}
        placeholder="Tìm địa bàn, điểm, công ty"
        aria-label="Tìm kiếm"
        onChange={(e) => { setItems(null); setError(false); setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); input.current?.blur(); return }
          if (!items?.length || !open) return
          if (e.key === 'ArrowDown') { setActive((a) => Math.min(items.length - 1, a + 1)); e.preventDefault() }
          if (e.key === 'ArrowUp') { setActive((a) => Math.max(0, a - 1)); e.preventDefault() }
          if (e.key === 'Enter') choose(items[active])
        }}
      />
      {q ? <button className="clear-query icon-btn" aria-label="Xóa từ khóa" onClick={() => { setItems(null); setError(false); setQ(''); input.current?.focus() }}><X /></button> : <kbd>/</kbd>}
      {open && error && <div className="search-list" role="alert">Lỗi tìm kiếm. Thử nhập lại.</div>}
      {open && items && (
        <ul id="results" className="search-list" role="listbox">
          {items.length === 0 && <li className="empty">Không tìm thấy kết quả cho “{q}”</li>}
          {items.map((it, i) => {
            const { Icon, name } = KIND[it.kind]
            return (
              <li id={'result-' + i} key={it.kind + it.id} role="option" aria-selected={i === active} className={i === active ? 'active' : ''} onMouseDown={(e) => e.preventDefault()} onPointerMove={() => setActive(i)} onClick={() => choose(it)}>
                <span className={`kind k-${it.kind}`} title={name}><Icon size={18} aria-hidden="true" /><span className="sr">{name}</span></span>
                <span className="lbl">{it.label}</span>
                <span className="sub">{it.subtitle}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
