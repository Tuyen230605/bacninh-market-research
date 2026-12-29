import { ChevronLeft, ChevronRight, LayoutGrid, MapPin, Pause, Play } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { TourScene } from '../../map/TourScene'
import { clamp, easeBack, easeOut, lerp } from '../../stage/view'
import { inline, picture } from './prints'
import { DISHES, STOPS, wipeOf, type Dish } from './dishes'
import { anchorOf, gridSize, printSize } from './frame'
import { spread, type Box, type Spot } from './spread'
import { CUT, type Wipe } from './wipes'
import './film.css'

/** Time on screen after the cut has opened, in milliseconds: the overview, then every dish. */
const HOLD = [4400, 6200]
const stay = (stop: number) => HOLD[stop ? 1 : 0] + CUT.open

interface Props {
  scene: TourScene | null
  /** 0 is the overview, n is dish n. */
  i: number
  set: (stop: number) => void
  playing: boolean
  play: (on: boolean) => void
  still: boolean
  cut: (wipe: Wipe, swap: () => void) => void
  /** The route switch, shared with the other two routes. */
  children: ReactNode
}

export default function Film({ scene, i, set, playing, play, still, cut, children }: Props) {
  // Where the film is heading while a cut still runs, so that two quick presses move two pictures.
  const aim = useRef(i)
  useEffect(() => { aim.current = i }, [i])
  const go = useCallback((n: number) => {
    if (n === aim.current || n < 0 || n >= STOPS) return
    aim.current = n
    cut(wipeOf(i), () => set(n))
  }, [cut, i, set])
  const pick = useCallback((n: number) => { play(false); go(n) }, [play, go])

  // Waits while the tab is hidden. After the last dish the film closes on the overview.
  useEffect(() => {
    if (!playing) return
    let timer = 0, left = stay(i), from = 0
    const next = () => { if (i + 1 < STOPS) go(i + 1); else { play(false); go(0) } }
    const run = () => { from = performance.now(); timer = window.setTimeout(next, left) }
    const pause = () => { clearTimeout(timer); if (document.hidden) left -= performance.now() - from; else run() }
    if (!document.hidden) run()
    document.addEventListener('visibilitychange', pause)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', pause) }
  }, [playing, i, go, play])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select')) return
      const d = e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'PageUp' ? -1 : 0
      if (d) { e.preventDefault(); pick(aim.current + d) }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [pick])
  // On a phone the strip is wider than its window and moves along with the film.
  const strip = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const ol = strip.current
    const li = ol?.children[i]
    if (ol && li instanceof HTMLElement) ol.scrollTo({ left: li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' })
  }, [i, still])
  const toggle = () => {
    if (playing) { play(false); return }
    play(true)
    if (!i) go(1)
  }

  const dish = DISHES[i - 1]
  return (
    <>
      <div className={'film-stage' + (dish ? ' on-dish' : '')} aria-live={dish ? 'polite' : undefined}>
        {dish ? <Shot key={dish.id} dish={dish} scene={scene} />
          : <Overview scene={scene} still={still} go={pick} start={toggle} playing={playing} />}
      </div>
      <nav className="rail film-rail" aria-label="Phim đặc sản">
        <button className="round" onClick={toggle} disabled={still} aria-label={playing ? 'Tạm dừng' : 'Phát phim'} title={still ? 'Đang tắt hiệu ứng chuyển động' : undefined}>
          {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
        </button>
        <button className="step" disabled={!i} onClick={() => pick(aim.current - 1)} aria-label="Đặc sản trước"><ChevronLeft size={20} /></button>
        <ol ref={strip}>
          {[null, ...DISHES].map((d, n) => (
            <li key={d?.id ?? 'all'}>
              <button onClick={() => pick(n)} aria-current={n === i ? 'step' : undefined} aria-label={d?.name ?? 'Tất cả đặc sản'} title={d?.name ?? 'Tất cả đặc sản'} className={n < i ? 'past' : n === i ? 'now' : ''}>
                {d ? <img src={picture(d.id)} alt="" width="42" height="42" /> : <LayoutGrid size={22} aria-hidden="true" />}
                <span className="leg" aria-hidden="true"><i className={n === i && playing ? 'run' : ''} style={{ animationDuration: stay(n) + 'ms' }} /></span>
              </button>
            </li>
          ))}
        </ol>
        <button className="step" disabled={i === STOPS - 1} onClick={() => pick(aim.current + 1)} aria-label="Đặc sản sau"><ChevronRight size={20} /></button>
        {children}
      </nav>
    </>
  )
}

/** Every word is pressed on in two plates, colour first. */
function Printed({ text }: { text: string }) {
  return <>{text.split(' ').map((word, n) => <span key={n} style={{ '--n': n } as CSSProperties}>{word} </span>)}</>
}

function Shot({ dish, scene }: { dish: Dish; scene: TourScene | null }) {
  const print = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = print.current
    if (!el) return
    const put = (x: number, y: number) => {
      const size = printSize(innerWidth, innerHeight)
      el.style.width = el.style.height = size + 'px'
      el.style.transform = `translate(${(x - size / 2).toFixed(1)}px,${(y - size * 0.955).toFixed(1)}px)`
    }
    put(...anchorOf(innerWidth, innerHeight))
    return scene?.ride(dish.at, dish.code, put)
  }, [scene, dish])
  return (
    <>
      <div className="film-print" ref={print} aria-hidden="true">
        <i className="fp-ring" /><i className="fp-ring" /><i className="fp-shade" />
        <div className={'fp-art art-' + dish.id} dangerouslySetInnerHTML={{ __html: inline(dish.id) }} />
      </div>
      <section className="film-text">
        <h2 aria-label={dish.name}><Printed text={dish.name} /></h2>
        <p>{dish.line}</p>
        <div className="film-at">
          <span><MapPin size={18} aria-hidden="true" />{dish.ward}</span>
          <a href={dish.source} target="_blank" rel="noreferrer">Nguồn: {new URL(dish.source).hostname.replace(/^www\./, '')}</a>
        </div>
      </section>
    </>
  )
}

function Overview({ scene, still, go, start, playing }: { scene: TourScene | null; still: boolean; go: (n: number) => void; start: () => void; playing: boolean }) {
  const title = useRef<HTMLElement>(null)
  const prints = useRef<(HTMLButtonElement | null)[]>([])
  const stems = useRef<(SVGPathElement | null)[]>([])
  useLayoutEffect(() => {
    if (!scene) return
    const spots: Spot[] = DISHES.map(() => ({ ax: 0, ay: 0, x: 0, y: 0 }))
    const drawn = DISHES.map(() => [0, 0])
    const born = performance.now()
    let solved = ''
    let solvedAt = 0
    const lay = (now: number) => {
      const w = innerWidth, h = innerHeight
      const size = gridSize(w, h)
      const t = title.current
      const wall: Box = t ? { l: t.offsetLeft, t: t.offsetTop, r: t.offsetLeft + t.offsetWidth, b: t.offsetTop + t.offsetHeight } : { l: w, t: h, r: w, b: h }
      const key = [w, h, wall.l, wall.t, ...spots.map((s) => s.ax.toFixed(0) + ' ' + s.ay.toFixed(0))].join()
      const first = !solvedAt
      if (key !== solved && now - solvedAt > 90) {
        // While the camera still flies in, every layout starts afresh, so it ends the same wherever it came from.
        const fresh = now - born < 5000
        if (fresh) spots.forEach((s) => { s.x = s.ax; s.y = s.ay })
        const phone = w < 760
        spread(spots, size, phone ? { l: 6, t: 70, r: w - 6, b: h - 160 } : { l: 24, t: 74, r: w - 24, b: h - 112 }, [wall], fresh ? 320 : 70)
        if (first) spots.forEach((s, n) => { drawn[n] = [s.x, s.y] })
        solved = key
        solvedAt = now
      }
      spots.forEach((s, n) => {
        const d = drawn[n]
        for (const [k, to] of [s.x, s.y].entries()) d[k] += (to - d[k]) * (still ? 1 : 0.12)
        // Out of its village, one after the other.
        const out = still ? 1 : clamp((now - born - 420 - n * 75) / 720)
        const x = lerp(s.ax, d[0], easeOut(out)), y = lerp(s.ay, d[1], easeOut(out))
        const el = prints.current[n]
        if (el) {
          el.style.width = el.style.height = size + 'px'
          el.style.transform = `translate(${(x - size / 2).toFixed(1)}px,${(y - size / 2).toFixed(1)}px) scale(${Math.max(0, easeBack(out)).toFixed(3)})`
        }
        stems.current[n]?.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${s.ax.toFixed(1)} ${s.ay.toFixed(1)}`)
      })
    }
    const offs = DISHES.map((d, n) => scene.ride(d.at, d.code, (x, y) => {
      spots[n].ax = x
      spots[n].ay = y
      if (n === DISHES.length - 1) lay(performance.now())
    }))
    return () => offs.forEach((off) => off())
  }, [scene, still])
  return (
    <>
      <svg className="film-stems" aria-hidden="true">{DISHES.map((d, n) => <path key={d.id} ref={(el) => { stems.current[n] = el }} />)}</svg>
      <div className="film-all" role="group" aria-label="12 đặc sản trên bản đồ">
        {DISHES.map((d, n) => (
          <button key={d.id} ref={(el) => { prints.current[n] = el }} onClick={() => go(n + 1)} aria-label={d.name}>
            <img src={picture(d.id)} alt="" style={{ animationDelay: -n * 0.61 + 's' }} /><span>{d.short}</span>
          </button>
        ))}
      </div>
      <section className="film-title" ref={title}>
        <h2 aria-label="Đặc sản Bắc Ninh"><Printed text="Đặc sản Bắc Ninh" /></h2>
        <p>Mười hai món ngon và nghề cũ, đứng ngay trên nơi làm ra chúng.</p>
        {!playing && <button className="cta" onClick={still ? () => go(1) : start}><Play size={17} fill="currentColor" aria-hidden="true" />{still ? 'Xem từng món' : 'Phát phim'}</button>}
      </section>
    </>
  )
}
