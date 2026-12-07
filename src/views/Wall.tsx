import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Dices, Home, Layers, Minus, Plus } from 'lucide-react'
import { members } from '../data/members'
import { site } from '../data/config'
import { actions, getState, useStore } from '../lib/store'
import { buildTile, type Placed } from '../lib/layout'
import { PortraitCard } from '../components/cards'
import { hashString, mulberry32 } from '../lib/random'
import { mascot } from '../lib/mascot'
import { flight } from '../lib/transition'

type Cam = { x: number; y: number; z: number }
const MIN_Z = 0.35
const MAX_Z = 2.2
const BUCKET = 480
/** iOS-like momentum: velocity decays with this time constant (ms) */
const FRICTION_MS = 325
const clampZ = (z: number) => Math.min(MAX_Z, Math.max(MIN_Z, z))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * The infinite wall.
 * Performance notes: the camera lives in a ref and is written straight to the DOM once per
 * animation frame; React only re-renders when the camera crosses a 480px bucket (and even
 * then as a low-priority transition), so dragging and pinching never wait on React.
 */
export function Wall() {
  const focus = useStore((s) => s.focus)
  const tile = useMemo(() => buildTile(members), [])

  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const zoomLabel = useRef<HTMLButtonElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const cam = useRef<Cam>({ x: 0, y: 0, z: 1 })
  const anim = useRef<number | null>(null)
  const frame = useRef<number | null>(null)
  const lastBucket = useRef('')
  const [bucket, setBucket] = useState<[number, number, number, number]>([0, 0, 0, 0])
  const [highlight, setHighlight] = useState<string | null>(null)

  /* ───── camera → DOM (never through React) ───── */
  const apply = useCallback(() => {
    const root = rootRef.current
    const world = worldRef.current
    if (!root || !world) return
    const { x, y, z } = cam.current
    world.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`
    if (zoomLabel.current) zoomLabel.current.textContent = `${Math.round(z * 100)}%`
    const vw = root.clientWidth
    const vh = root.clientHeight
    const b: [number, number, number, number] = [
      Math.floor(-x / z / BUCKET),
      Math.floor(-y / z / BUCKET),
      Math.floor((vw - x) / z / BUCKET),
      Math.floor((vh - y) / z / BUCKET),
    ]
    const key = b.join(',')
    if (key !== lastBucket.current) {
      lastBucket.current = key
      startTransition(() => setBucket(b))
    }
  }, [])

  /** coalesce many input events into one DOM write per frame */
  const schedule = useCallback(() => {
    if (frame.current != null) return
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      apply()
    })
  }, [apply])

  const stop = () => {
    if (anim.current) cancelAnimationFrame(anim.current)
    anim.current = null
  }

  const explored = useRef(false)
  const hideHint = () => {
    hintRef.current?.classList.add('opacity-0', 'pointer-events-none')
    if (!explored.current) {
      explored.current = true
      setTimeout(() => mascot.say('explore'), 600)
    }
  }

  const animateTo = useCallback(
    (target: Cam, ms = 900, arc = 0) => {
      stop()
      const from = { ...cam.current }
      const t0 = performance.now()
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / ms)
        const k = arc ? easeInOut(p) : easeOut(p)
        const dip = arc ? 1 - Math.sin(Math.PI * p) * arc : 1
        cam.current = {
          x: from.x + (target.x - from.x) * k,
          y: from.y + (target.y - from.y) * k,
          z: (from.z + (target.z - from.z) * k) * dip,
        }
        if (p >= 1) cam.current = target
        apply()
        anim.current = p < 1 ? requestAnimationFrame(step) : null
      }
      anim.current = requestAnimationFrame(step)
    },
    [apply],
  )

  const camFor = useCallback((wx: number, wy: number, w: number, h: number, z: number): Cam => {
    const root = rootRef.current!
    return { z, x: root.clientWidth / 2 - (wx + w / 2) * z, y: root.clientHeight / 2 - (wy + h / 2) * z }
  }, [])

  const homeZoom = () => ((rootRef.current?.clientWidth ?? 1000) < 640 ? 0.78 : 1)

  const home = useCallback(
    (ms = 800) => {
      if (!rootRef.current) return
      const h = tile.hero
      const target = camFor(h.x, h.y, h.w, h.h, homeZoom())
      if (ms === 0) {
        cam.current = target
        apply()
      } else {
        animateTo(target, ms)
        mascot.say('home')
      }
    },
    [tile, apply, animateTo, camFor],
  )

  useLayoutEffect(() => {
    home(0)
    const onResize = () => schedule()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      stop()
      if (frame.current) cancelAnimationFrame(frame.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ───── fly to a searched item (nearest repeated copy) ───── */
  const flyToId = useCallback(
    (id: string) => {
      const root = rootRef.current
      if (!root) return
      const p = tile.items.find((it) => it.item.id === id)
      if (!p) return
      const { x, y, z } = cam.current
      const cx = (root.clientWidth / 2 - x) / z
      const cy = (root.clientHeight / 2 - y) / z
      const i = Math.round((cx - p.x - p.w / 2) / tile.W)
      const j = Math.round((cy - p.y - p.h / 2) / tile.H)
      const targetZ = Math.max(0.9, Math.min(1.2, (root.clientHeight * 0.6) / p.h))
      const dist = Math.hypot(p.x + i * tile.W - cx, p.y + j * tile.H - cy)
      animateTo(camFor(p.x + i * tile.W, p.y + j * tile.H, p.w, p.h, targetZ), Math.min(1400, 700 + dist * 0.25), dist > 600 ? 0.22 : 0)
      hideHint()
      setHighlight(null)
      window.setTimeout(() => setHighlight(id), 700)
      window.setTimeout(() => setHighlight((h) => (h === id ? null : h)), 3800)
    },
    [tile, animateTo, camFor],
  )

  useEffect(() => {
    if (focus) flyToId(focus.id)
  }, [focus, flyToId])

  const shuffleJump = useCallback(() => {
    const pool = tile.items.filter((p) => p.item.kind === 'person')
    flyToId(pool[Math.floor(Math.random() * pool.length)].item.id)
  }, [tile, flyToId])

  const zoomAt = useCallback(
    (factor: number, sx?: number, sy?: number, ms = 0) => {
      const root = rootRef.current!
      const px = sx ?? root.clientWidth / 2
      const py = sy ?? root.clientHeight / 2
      const { x, y, z } = cam.current
      const nz = clampZ(z * factor)
      const target = { z: nz, x: px - (px - x) * (nz / z), y: py - (py - y) * (nz / z) }
      if (ms) animateTo(target, ms)
      else {
        cam.current = target
        schedule()
      }
    },
    [schedule, animateTo],
  )

  /* ───── wheel: pan; ctrl/⌘ + wheel or trackpad pinch: zoom ───── */
  useEffect(() => {
    const root = rootRef.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      stop()
      const r = root.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) {
        zoomAt(Math.exp(-e.deltaY * 0.0085), e.clientX - r.left, e.clientY - r.top)
      } else {
        const k = e.deltaMode === 1 ? 32 : 1
        cam.current.x -= e.deltaX * k
        cam.current.y -= e.deltaY * k
        schedule()
      }
      hideHint()
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => root.removeEventListener('wheel', onWheel)
  }, [schedule, zoomAt])

  /* ───── keyboard ───── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = getState()
      if (s.modal || s.palette || s.view !== 'wall') return
      if ((e.target as HTMLElement).closest('input, textarea, [contenteditable]')) return
      const step = 160
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [step, 0],
        ArrowRight: [-step, 0],
        ArrowUp: [0, step],
        ArrowDown: [0, -step],
      }
      if (moves[e.key]) {
        e.preventDefault()
        const { x, y, z } = cam.current
        animateTo({ x: x + moves[e.key][0], y: y + moves[e.key][1], z }, 380)
      } else if (e.key === '+' || e.key === '=') zoomAt(1.25, undefined, undefined, 320)
      else if (e.key === '-') zoomAt(1 / 1.25, undefined, undefined, 320)
      else if (e.key === '0') home()
      else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) actions.toggleStack()
      else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) shuffleJump()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [animateTo, zoomAt, home, shuffleJump])

  /* ───── pointer: drag with momentum, pinch, tap to open, double-tap to zoom ───── */
  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const drag = useRef({ moved: 0, multi: false, samples: [] as { t: number; x: number; y: number }[] })
  const pinch = useRef<{ d: number; mx: number; my: number; cam: Cam } | null>(null)
  const lastTap = useRef({ t: 0, x: 0, y: 0 })

  const pinchInfo = () => {
    const [a, b] = [...ptrs.current.values()]
    const r = rootRef.current!.getBoundingClientRect()
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top }
  }

  /* ───── hover: 3D tilt + glare that follow the mouse (one style write per frame) ───── */
  const hoverEl = useRef<HTMLElement | null>(null)
  const hoverPt = useRef({ x: 0, y: 0 })
  const hoverRaf = useRef(0)
  const clearHover = () => {
    const el = hoverEl.current
    if (el) {
      el.classList.remove('is-tilting')
      for (const k of ['--tx', '--ty', '--mx', '--my']) el.style.removeProperty(k)
    }
    hoverEl.current = null
  }
  const trackHover = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    hoverPt.current = { x: e.clientX, y: e.clientY }
    const el = (e.target as Element).closest<HTMLElement>('.wall-item[data-open]')
    if (el !== hoverEl.current) {
      clearHover()
      hoverEl.current = el
      if (el) setTimeout(() => hoverEl.current === el && el.classList.add('is-tilting'), 380)
    }
    if (!el || hoverRaf.current) return
    hoverRaf.current = requestAnimationFrame(() => {
      hoverRaf.current = 0
      const h = hoverEl.current
      if (!h) return
      const r = h.getBoundingClientRect()
      const x = (hoverPt.current.x - r.left) / r.width
      const y = (hoverPt.current.y - r.top) / r.height
      h.style.setProperty('--tx', `${((x - 0.5) * 14).toFixed(2)}deg`)
      h.style.setProperty('--ty', `${(-(y - 0.5) * 14).toFixed(2)}deg`)
      h.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
      h.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
    })
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    stop()
    rootRef.current!.setPointerCapture(e.pointerId)
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 1) {
      drag.current = { moved: 0, multi: false, samples: [{ t: performance.now(), x: e.clientX, y: e.clientY }] }
      rootRef.current!.classList.add('cursor-grabbing')
    } else if (ptrs.current.size === 2) {
      drag.current.multi = true
      pinch.current = { ...pinchInfo(), cam: { ...cam.current } }
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = ptrs.current.get(e.pointerId)
    if (!prev) {
      trackHover(e)
      return
    }
    if (hoverEl.current && drag.current.moved > 8) clearHover()
    const dx = e.clientX - prev.x
    const dy = e.clientY - prev.y
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (ptrs.current.size === 2 && pinch.current) {
      const p = pinch.current
      const n = pinchInfo()
      const nz = clampZ(p.cam.z * (n.d / p.d))
      const wx = (p.mx - p.cam.x) / p.cam.z
      const wy = (p.my - p.cam.y) / p.cam.z
      cam.current = { z: nz, x: n.mx - wx * nz, y: n.my - wy * nz }
      schedule()
      return
    }
    if (ptrs.current.size !== 1) return
    const d = drag.current
    d.moved += Math.abs(dx) + Math.abs(dy)
    const now = performance.now()
    d.samples.push({ t: now, x: e.clientX, y: e.clientY })
    while (d.samples.length > 2 && now - d.samples[0].t > 90) d.samples.shift()
    cam.current.x += dx
    cam.current.y += dy
    schedule()
    if (d.moved > 8) hideHint()
  }

  const onPointerUp = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return
    ptrs.current.delete(e.pointerId)
    if (ptrs.current.size === 1) {
      // pinch → pan with the remaining finger
      pinch.current = null
      const [rest] = [...ptrs.current.values()]
      drag.current.samples = [{ t: performance.now(), x: rest.x, y: rest.y }]
      return
    }
    if (ptrs.current.size > 0) return
    rootRef.current!.classList.remove('cursor-grabbing')
    pinch.current = null
    const d = drag.current

    if (d.moved < 8 && !d.multi) {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-open]')
      if (el) {
        openTarget(el.dataset.open!, el)
        return
      }
      // double-tap on empty space → zoom in / back out
      const now = performance.now()
      const lt = lastTap.current
      if (now - lt.t < 320 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 30) {
        const r = rootRef.current!.getBoundingClientRect()
        const z = cam.current.z
        zoomAt(z < 1.3 ? 1.7 : homeZoom() / z, e.clientX - r.left, e.clientY - r.top, 420)
        lastTap.current = { t: 0, x: 0, y: 0 }
      } else lastTap.current = { t: now, x: e.clientX, y: e.clientY }
      return
    }

    // momentum from the last ~90ms of movement
    const s = d.samples
    const first = s[0]
    const last = s[s.length - 1]
    const dt = last.t - first.t
    if (!dt || performance.now() - last.t > 60) return
    let vx = (last.x - first.x) / dt
    let vy = (last.y - first.y) / dt
    const speed = Math.hypot(vx, vy)
    const maxV = 4
    if (speed > maxV) {
      vx *= maxV / speed
      vy *= maxV / speed
    }
    let prev = performance.now()
    const glide = (t: number) => {
      const step = Math.min(32, t - prev)
      prev = t
      cam.current.x += vx * step
      cam.current.y += vy * step
      const f = Math.exp(-step / FRICTION_MS)
      vx *= f
      vy *= f
      apply()
      anim.current = Math.hypot(vx, vy) > 0.012 ? requestAnimationFrame(glide) : null
    }
    anim.current = requestAnimationFrame(glide)
  }

  const openTarget = (target: string, el?: Element) => {
    const [kind, id] = target.split(':')
    if (kind === 'person') {
      clearHover()
      flight.begin(id, el ?? null)
      actions.open({ kind: 'person', id })
    }
    else if (kind === 'action' && id === 'people') actions.setView('people')
    else if (kind === 'action' && id === 'replay') actions.open({ kind: 'replay' })
  }

  /* ───── visible instances across repeated tiles ───── */
  const visible = useMemo(() => {
    const [bx0, by0, bx1, by1] = bucket
    const x0 = (bx0 - 1) * BUCKET
    const y0 = (by0 - 1) * BUCKET
    const x1 = (bx1 + 2) * BUCKET
    const y1 = (by1 + 2) * BUCKET
    const out: { p: Placed; X: number; Y: number; key: string }[] = []
    for (let i = Math.floor(x0 / tile.W) - 1; i <= Math.floor(x1 / tile.W); i++) {
      for (let j = Math.floor(y0 / tile.H) - 1; j <= Math.floor(y1 / tile.H); j++) {
        for (const p of tile.items) {
          const X = p.x + i * tile.W
          const Y = p.y + j * tile.H
          if (X + p.w < x0 || X > x1 || Y + p.h < y0 || Y > y1) continue
          out.push({ p, X, Y, key: `${p.item.kind}:${p.item.id}:${i}:${j}` })
        }
      }
    }
    return out
  }, [bucket, tile])

  /* ───── pile mode: Snap sweeps one copy of the wall into a messy stack ───── */
  const stacked = useStore((s) => s.stacked)
  const [mode, setMode] = useState<'spread' | 'stack' | 'spreading'>('spread')
  const pile = useRef({ i: 0, j: 0, cx: 0, cy: 0 })
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (stacked) {
      const { x, y, z } = cam.current
      const cx = (root.clientWidth / 2 - x) / z
      const cy = (root.clientHeight / 2 - y) / z
      pile.current = { i: Math.floor(cx / tile.W), j: Math.floor(cy / tile.H), cx, cy }
      setMode('stack')
      const tz = homeZoom()
      animateTo({ z: tz, x: root.clientWidth / 2 - cx * tz, y: root.clientHeight / 2 - cy * tz }, 700)
      explored.current = true // Snap is already talking about the pile
      hideHint()
    } else if (mode === 'stack') {
      setMode('spreading')
      const t = setTimeout(() => setMode('spread'), 1300)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stacked])

  const pileOffsets = useMemo(() => {
    const m = new Map<string, { dx: number; dy: number; rot: number; delay: number }>()
    tile.items.forEach((p, k) => {
      const r = mulberry32(hashString(p.item.id))
      const g = () => (r() + r() + r()) / 3 - 0.5 // bunch towards the middle
      m.set(p.item.id, { dx: g() * 380, dy: g() * 300, rot: (r() - 0.5) * 40, delay: (k % 24) * 14 + r() * 80 })
    })
    return m
  }, [tile])

  const rendered = useMemo(() => {
    if (mode === 'spread') return visible.map((v) => ({ ...v, stack: false }))
    const { i, j } = pile.current
    const pileItems = tile.items
      .map((p) => ({ p, X: p.x + i * tile.W, Y: p.y + j * tile.H, key: `${p.item.kind}:${p.item.id}:${i}:${j}`, stack: mode === 'stack' }))
      .sort((a, b) => (a.p.item.kind === 'hero' ? 1 : 0) - (b.p.item.kind === 'hero' ? 1 : 0))
    if (mode === 'stack') return pileItems
    const keys = new Set(pileItems.map((x) => x.key))
    return [...visible.filter((v) => !keys.has(v.key)).map((v) => ({ ...v, stack: false })), ...pileItems]
  }, [mode, visible, tile])

  const items = useMemo(
    () =>
      rendered.map(({ p, X, Y, key, stack }) => {
        const o = pileOffsets.get(p.item.id)!
        const px = stack ? pile.current.cx + o.dx - p.w / 2 : X
        const py = stack ? pile.current.cy + o.dy - p.h / 2 : Y
        return (
        <div
          key={key}
          data-open={p.item.kind === 'hero' ? undefined : `${p.item.kind}:${p.item.id}`}
          data-cursor={p.item.kind === 'hero' ? undefined : 'View'}
          className={`wall-item absolute ${highlight === p.item.id ? 'is-highlight' : ''} ${p.item.kind === 'hero' ? 'is-hero' : ''}`}
          style={{
            transform: `translate3d(${px}px, ${py}px, 0)`,
            width: p.w,
            height: p.h,
            ['--r' as string]: `${stack ? o.rot : p.rot}deg`,
            ['--d' as string]: `${o.delay}ms`,
          }}
        >
          <div className="wall-card relative h-full w-full">
            {p.item.kind === 'person' && <PortraitCard m={p.item.member} />}
            {p.item.kind === 'hero' && <HeroCard />}
          </div>
        </div>
        )
      }),
    [rendered, highlight, pileOffsets],
  )

  return (
    <div
      ref={rootRef}
      className={`wall-root absolute inset-0 cursor-grab touch-none overflow-hidden ${mode !== 'spread' ? 'is-shuffling' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={clearHover}
      role="application"
      aria-label="Memory wall. Drag to explore, arrow keys to move, plus and minus to zoom."
    >
      <div ref={worldRef} className="wall-world absolute left-0 top-0 origin-top-left">
        {items}
      </div>

      {/* hint */}
      <div ref={hintRef} className="pointer-events-none absolute left-1/2 top-[76px] -translate-x-1/2 transition-opacity duration-500 sm:bottom-8 sm:top-auto">
        <div className="chip whitespace-nowrap px-4 py-2 text-[13px]">
          Drag to explore<span className="hidden sm:inline"> · ⌘-scroll to zoom</span>
          <span className="sm:hidden"> · pinch to zoom</span>
        </div>
      </div>

      {/* controls */}
      <div className="absolute bottom-[96px] right-4 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6" onPointerDown={(e) => e.stopPropagation()}>
        <button className={`ctrl-btn ${stacked ? '!bg-ink !text-paper' : ''}`} onClick={() => actions.toggleStack()} title={stacked ? 'Spread out (S)' : 'Make a pile (S)'} aria-label={stacked ? 'Spread the photos out' : 'Stack the photos into a pile'} aria-pressed={stacked}>
          <Layers size={17} />
        </button>
        <button className="ctrl-btn" onClick={shuffleJump} title="Random memory (R)" aria-label="Fly to a random memory">
          <Dices size={17} />
        </button>
        <button className="ctrl-btn sm:!hidden" onClick={() => home()} aria-label="Back to start">
          <Home size={17} />
        </button>
        <div className="ctrl-group !hidden sm:!flex">
          <button className="ctrl-btn-flat" onClick={() => zoomAt(1 / 1.25, undefined, undefined, 320)} aria-label="Zoom out">
            <Minus size={16} />
          </button>
          <button ref={zoomLabel} className="w-12 text-center font-mono text-[11px] tabular-nums text-ink-soft" onClick={() => home()} title="Reset (0)">
            100%
          </button>
          <button className="ctrl-btn-flat" onClick={() => zoomAt(1.25, undefined, undefined, 320)} aria-label="Zoom in">
            <Plus size={16} />
          </button>
          <span className="mx-0.5 h-5 w-px bg-line" />
          <button className="ctrl-btn-flat" onClick={() => home()} aria-label="Back to start" title="Back to start (0)">
            <Home size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

function HeroCard() {
  return (
    <div className="frame flex h-full w-full flex-col justify-between p-7">
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">{site.batch}</div>
      <div>
        <h1 className="font-serif text-[58px] italic leading-[0.9] tracking-tight text-ink">{site.name}</h1>
        <p className="mt-3 max-w-[30ch] text-[15px] leading-snug text-ink-soft">
          <span className="marker">{members.length} faces</span>, one batch, a thousand stories.
        </p>
      </div>
      <div className="flex gap-2">
        <button data-open="action:people" className="btn-primary h-9 px-4 text-[13px]">
          Meet everyone
        </button>
        <button data-open="action:replay" className="btn-ghost h-9">
          Replay
        </button>
      </div>
    </div>
  )
}
