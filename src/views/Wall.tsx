import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Home } from 'lucide-react'
import { members } from '../data/members'
import { site } from '../data/config'
import { actions, getState, useStore } from '../lib/store'
import { buildTile, type Placed } from '../lib/layout'
import { PortraitCard } from '../components/cards'
import { revealSoon } from '../components/RevealImg'
import { hashString, mulberry32 } from '../lib/random'
import { mascot } from '../lib/mascot'
import { flight } from '../lib/transition'
import { StickerArt } from '../components/Stickers'
import { firstName } from '../lib/util'

/** swallow the synthetic click a mobile browser fires right after a tap (see onPointerUp) */
function swallowNextClick() {
  const stop = (ev: Event) => {
    ev.stopPropagation()
    ev.preventDefault()
    window.removeEventListener('click', stop, true)
  }
  window.addEventListener('click', stop, true)
  setTimeout(() => window.removeEventListener('click', stop, true), 700)
}

type Offsets = Record<string, { x: number; y: number }>
const STICKER_KEY = 'ml-stickers'
function loadStickers(): Offsets {
  try {
    return JSON.parse(localStorage.getItem(STICKER_KEY) ?? '{}') as Offsets
  } catch {
    return {}
  }
}
function saveStickers(o: Offsets) {
  try {
    localStorage.setItem(STICKER_KEY, JSON.stringify(o))
  } catch {
    /* storage blocked: stickers just won't be remembered */
  }
}

type Cam = { x: number; y: number; z: number }
const MIN_Z = 0.35
const MAX_Z = 2.2
const BUCKET = 480
/** dot-grid spacing at 100% zoom, and how far the dot layer overhangs the viewport (see .wall-dots) */
const DOT = 28
const DOT_PAD = 72
/** iOS-like momentum: velocity decays with this time constant (ms) */
const FRICTION_MS = 325
/** wheel glide: time constant of the ease toward the scrolled-to position (ms) */
const WHEEL_TAU = 130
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
  // the wall's first photos focus in once the site has loaded
  useState(() => revealSoon(800))
  const focus = useStore((s) => s.focus)
  const tile = useMemo(() => buildTile(members), [])

  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const dotsRef = useRef<HTMLDivElement>(null)
  const size = useRef({ w: typeof innerWidth === 'number' ? innerWidth : 1000, h: typeof innerHeight === 'number' ? innerHeight : 800 })
  const [entering, setEntering] = useState(true)
  const dotSize = useRef(0)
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
    // the dot grid pans with the wall (transform only); its spacing follows the zoom
    const dots = dotsRef.current
    if (dots) {
      const g = DOT * z
      if (Math.abs(g - dotSize.current) > 0.01) {
        dotSize.current = g
        dots.style.backgroundSize = `${g}px ${g}px`
      }
      const ox = (((x + DOT_PAD) % g) + g) % g - g
      const oy = (((y + DOT_PAD) % g) + g) % g - g
      dots.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`
    }
    // cached size: reading clientWidth here would force a style/layout flush every frame
    const vw = size.current.w
    const vh = size.current.h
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

  /* wheel / trackpad input eases toward a target instead of jumping (Lenis-style glide) */
  const wheelTo = useRef<Cam | null>(null)
  const wheelRaf = useRef(0)
  const stopWheel = () => {
    cancelAnimationFrame(wheelRaf.current)
    wheelRaf.current = 0
    wheelTo.current = null
  }
  const stop = () => {
    if (anim.current) cancelAnimationFrame(anim.current)
    anim.current = null
    stopWheel()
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
    const root = rootRef.current!
    size.current = { w: root.clientWidth, h: root.clientHeight }
    home(0)
    const ro = new ResizeObserver(() => {
      size.current = { w: root.clientWidth, h: root.clientHeight }
      schedule()
    })
    ro.observe(root)
    const t = setTimeout(() => setEntering(false), 1500)
    return () => {
      ro.disconnect()
      clearTimeout(t)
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

  /* ───── wheel: pan; ctrl/⌘ + wheel or trackpad pinch: zoom — both glide to a stop ───── */
  useEffect(() => {
    const root = rootRef.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let last = 0
    const glide = (t: number) => {
      const to = wheelTo.current
      if (!to) return
      const dt = Math.min(48, t - last)
      last = t
      const k = 1 - Math.exp(-dt / WHEEL_TAU)
      const c = cam.current
      c.x += (to.x - c.x) * k
      c.y += (to.y - c.y) * k
      c.z += (to.z - c.z) * k
      const done = Math.abs(to.x - c.x) < 0.2 && Math.abs(to.y - c.y) < 0.2 && Math.abs(to.z - c.z) < 0.0005
      if (done) cam.current = { ...to }
      apply()
      if (done) {
        wheelTo.current = null
        wheelRaf.current = 0
      } else wheelRaf.current = requestAnimationFrame(glide)
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      // a running fly-to / fling stops, but an in-flight wheel glide just gets a new target
      if (anim.current) cancelAnimationFrame(anim.current)
      anim.current = null
      const r = root.getBoundingClientRect()
      const to = wheelTo.current ?? { ...cam.current }
      if (e.ctrlKey || e.metaKey) {
        const px = e.clientX - r.left
        const py = e.clientY - r.top
        const nz = clampZ(to.z * Math.exp(-e.deltaY * 0.0085))
        to.x = px - (px - to.x) * (nz / to.z)
        to.y = py - (py - to.y) * (nz / to.z)
        to.z = nz
      } else {
        const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? root.clientHeight : 1
        to.x -= e.deltaX * k
        to.y -= e.deltaY * k
      }
      if (reduce.matches) {
        cam.current = to
        wheelTo.current = null
        schedule()
      } else {
        wheelTo.current = to
        if (!wheelRaf.current) {
          last = performance.now()
          wheelRaf.current = requestAnimationFrame(glide)
        }
      }
      hideHint()
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => root.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule, apply])

  /* ───── keyboard ───── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = getState()
      if (s.modal || s.view !== 'wall') return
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
    if (!prev) return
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
        // a tap: the browser follows it with a synthetic click at the same spot, which would land
        // on whatever just opened there (e.g. the profile's flip button). Swallow that one click.
        if (e.pointerType !== 'mouse') swallowNextClick()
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
          data-cursor={p.item.kind === 'person' ? (p.item.member.nickname ?? firstName(p.item.member.name)) : undefined}
          className={`wall-item absolute ${highlight === p.item.id ? 'is-highlight' : ''} ${p.item.kind === 'hero' ? 'is-hero' : ''}`}
          style={{
            // 2D on purpose: a 3D transform would give every card its own GPU layer
            transform: `translate(${px}px, ${py}px)`,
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

  /* ───── stickers: drag them anywhere, tap one to make it wiggle. Positions are remembered. ───── */
  const [moved, setMoved] = useState<Offsets>(loadStickers)
  const visibleStickers = useMemo(() => {
    const [bx0, by0, bx1, by1] = bucket
    const x0 = (bx0 - 1) * BUCKET
    const y0 = (by0 - 1) * BUCKET
    const x1 = (bx1 + 2) * BUCKET
    const y1 = (by1 + 2) * BUCKET
    const out: { id: string; X: number; Y: number; w: number; h: number; rot: number; key: string }[] = []
    for (let i = Math.floor(x0 / tile.W) - 1; i <= Math.floor(x1 / tile.W); i++) {
      for (let j = Math.floor(y0 / tile.H) - 1; j <= Math.floor(y1 / tile.H); j++) {
        for (const s of tile.stickers) {
          const off = moved[s.id]
          const X = s.x + i * tile.W + (off?.x ?? 0)
          const Y = s.y + j * tile.H + (off?.y ?? 0)
          if (X + s.w < x0 || X > x1 || Y + s.h < y0 || Y > y1) continue
          out.push({ id: s.id, X, Y, w: s.w, h: s.h, rot: s.rot, key: `${s.id}:${i}:${j}` })
        }
      }
    }
    return out
  }, [bucket, tile, moved])

  const held = useRef<{ id: string; pid: number; el: HTMLElement; inner: HTMLElement; sx: number; sy: number; X: number; Y: number; lastX: number; dist: number } | null>(null)
  const told = useRef(false)

  const onStickerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (held.current) return
    e.stopPropagation() // the wall must not pan
    stop()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    held.current = {
      id: el.dataset.sticker!,
      pid: e.pointerId,
      el,
      inner: el.firstElementChild as HTMLElement,
      sx: e.clientX,
      sy: e.clientY,
      X: Number(el.dataset.x),
      Y: Number(el.dataset.y),
      lastX: e.clientX,
      dist: 0,
    }
    el.classList.add('is-held')
  }
  const onStickerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const h = held.current
    if (!h || e.pointerId !== h.pid) return
    e.stopPropagation()
    h.dist = Math.max(h.dist, Math.hypot(e.clientX - h.sx, e.clientY - h.sy))
    if (h.dist < 5) return
    const z = cam.current.z
    h.el.style.transform = `translate3d(${h.X + (e.clientX - h.sx) / z}px, ${h.Y + (e.clientY - h.sy) / z}px, 0)`
    // lean into the direction it's being dragged
    const lean = Math.max(-12, Math.min(12, (e.clientX - h.lastX) * 0.9))
    h.lastX = e.clientX
    h.inner.style.setProperty('--lean', `${lean.toFixed(1)}deg`)
  }
  const onStickerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const h = held.current
    if (!h || e.pointerId !== h.pid) return
    e.stopPropagation()
    held.current = null
    h.el.classList.remove('is-held')
    h.inner.style.removeProperty('--lean')
    const replay = (cls: string) => {
      h.inner.classList.remove('wiggle', 'drop')
      void h.inner.offsetWidth
      h.inner.classList.add(cls)
    }
    if (h.dist < 5) {
      replay('wiggle')
      if (Math.random() < 0.3) mascot.say('sticker')
      return
    }
    replay('drop')
    const z = cam.current.z
    const dx = (e.clientX - h.sx) / z
    const dy = (e.clientY - h.sy) / z
    setMoved((m) => {
      const prev = m[h.id] ?? { x: 0, y: 0 }
      const next = { ...m, [h.id]: { x: prev.x + dx, y: prev.y + dy } }
      saveStickers(next)
      return next
    })
    if (!told.current) {
      told.current = true
      mascot.say('sticker')
    }
  }

  const stickers = useMemo(
    () =>
      visibleStickers.map((s) => (
        <div
          key={s.key}
          data-sticker={s.id}
          data-x={s.X}
          data-y={s.Y}
          data-cursor="drag me"
          className="sticker absolute left-0 top-0"
          style={{ transform: `translate(${s.X}px, ${s.Y}px)`, width: s.w, height: s.h }}
          onPointerDown={onStickerDown}
          onPointerMove={onStickerMove}
          onPointerUp={onStickerUp}
          onPointerCancel={onStickerUp}
        >
          <div className="sticker-inner" style={{ ['--rot' as string]: `${s.rot.toFixed(1)}deg` }}>
            <StickerArt id={s.id} />
          </div>
        </div>
      )),
    // handlers only touch refs + setState, so they never go stale
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleStickers],
  )

  return (
    <div
      ref={rootRef}
      className={`wall-root absolute inset-0 cursor-grab touch-none overflow-hidden ${mode !== 'spread' ? 'is-shuffling' : ''} ${entering ? 'is-entering' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="application"
      aria-label="Memory wall. Drag to explore, arrow keys to move, plus and minus to zoom."
    >
      <div ref={dotsRef} className="wall-dots" aria-hidden />
      <div ref={worldRef} className="wall-world absolute left-0 top-0 origin-top-left">
        {items}
        {stickers}
      </div>

      {/* hint */}
      <div ref={hintRef} className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 transition-opacity duration-500" style={{ marginTop: 'env(safe-area-inset-top)' }}>
        <div className="chip whitespace-nowrap px-4 py-2 text-[13px]">
          Drag to explore<span className="hidden sm:inline"> · ⌘-scroll to zoom</span>
          <span className="sm:hidden"> · pinch to zoom</span>
        </div>
      </div>

      {/* the one control the infinite wall really needs: a way back */}
      <button
        className="ctrl-btn absolute bottom-[76px] right-3 sm:bottom-6 sm:right-6"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => home()}
        aria-label="Back to start"
        title="Back to start"
      >
        <Home size={17} />
      </button>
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
