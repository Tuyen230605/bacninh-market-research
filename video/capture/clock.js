// A clock that can be stepped by hand: time, timers, animation frames and CSS animations all follow it.
(() => {
  const R = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(window), st: setTimeout.bind(window), si: setInterval.bind(window), D: Date }
  let manual = false, t = 0, id = 1, off = 0, muted = 0
  const rafs = new Map(), timers = new Map(), anims = new Map()
  const now = () => (manual ? t : R.now() - off)
  const wall0 = R.D.now()
  performance.now = now
  const VD = function (...a) { return new.target ? (a.length ? new R.D(...a) : new R.D(wall0 + now())) : new R.D(wall0 + now()).toString() }
  VD.now = () => wall0 + now(); VD.parse = R.D.parse; VD.UTC = R.D.UTC; VD.prototype = R.D.prototype; window.Date = VD
  window.requestAnimationFrame = (f) => { rafs.set(++id, f); return id }
  window.cancelAnimationFrame = (i) => { rafs.delete(i) }
  window.setTimeout = (f, ms = 0, ...a) => { timers.set(++id, { f, at: now() + Math.max(0, +ms || 0), a, ms }); return id }
  window.setInterval = (f, ms = 0, ...a) => { timers.set(++id, { f, at: now() + Math.max(1, +ms || 1), a, every: Math.max(1, +ms || 1) }); return id }
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i) }
  const due = (n) => { for (const [i, q] of [...timers].filter(([, q]) => q.at <= n && (!muted || q.ms !== muted || q.rung)).sort((a, b) => a[1].at - b[1].at)) { if (!timers.has(i)) continue; if (q.every) q.at = n + q.every; else timers.delete(i); try { typeof q.f === 'function' ? q.f(...q.a) : 0 } catch (e) { console.error(e) } } }
  const frame = (n) => { const l = [...rafs]; for (const [i] of l) rafs.delete(i); for (const [, f] of l) { try { f(n) } catch (e) { console.error(e) } } }
  const pump = () => { if (!manual) { frame(now()) } R.raf(pump) }
  R.raf(pump); R.si(() => { if (!manual) due(now()) }, 4)
  const css = (n) => {
    for (const a of document.getAnimations()) {
      let q = anims.get(a)
      if (!q) { q = { at: n - (Number(a.currentTime) || 0) / (a.playbackRate || 1) }; anims.set(a, q); a.pause() }
      if (q.done) continue
      const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity), c = (n - q.at) * (a.playbackRate || 1)
      if (c >= end) { q.done = true; try { a.finish() } catch { a.currentTime = c } } else a.currentTime = c
    }
    for (const a of anims.keys()) if (a.playState === 'idle') anims.delete(a)
  }
  window.__clock = {
    now, get manual() { return manual },
    hold() { if (!manual) { t = now(); manual = true; css(t) } },
    free() { if (manual) { off = R.now() - t; manual = false; for (const [a, q] of anims) if (!q.done) a.play(); anims.clear() } },
    /** Forward by `ms`, in slices no longer than 1/60 s so that springs stay smooth. */
    step(ms) { const k = Math.max(1, Math.round(ms / 16.667)); for (let i = 0; i < k; i++) { t += ms / k; due(t); css(t); window.__cam?.(t); frame(t) } css(t) },
    /** Timers that wait this many milliseconds go off now. */
    ring(ms) { for (const q of timers.values()) if (q.ms === ms) { q.at = t; q.rung = true } },
    /** From now on these timers go off only when they are rung. */
    mute(ms) { muted = ms },
    still() { css(t); frame(t) }, wait: (ms) => new Promise((r) => R.st(r, ms)), real: R,
  }
  delete Document.prototype.startViewTransition
  try { localStorage.setItem('bacninh.motion', 'on') } catch {}
})()
