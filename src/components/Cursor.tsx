import { useEffect, useRef } from 'react'
import { useMedia } from '../lib/motion'

/**
 * Viewfinder cursor (mouse / trackpad only).
 *  • idle: four focus brackets around a dot, gliding after the pointer
 *  • over a card / button: the brackets spring out and lock onto its edges ("focus")
 *    with a tiny ● REC-style tag for labelled things ([data-cursor="View"])
 *  • click: brackets squeeze + shutter flash · dragging the wall: brackets tighten
 *  • buttons are gently magnetic
 * Springs run in one rAF loop that sleeps once everything has settled.
 */
const INTERACTIVE = 'button, a, [role="button"], label, summary, [data-cursor]'
const MAGNETIC = 'button.btn-primary, button.btn-ghost, button.ctrl-btn, header button, nav button, [data-magnetic]'
const IDLE = 26
const DRAG = 16
const MAX_LOCK = 520 // don't wrap huge things (e.g. the replay tap zones)

type Mode = 'idle' | 'lock' | 'text' | 'drag'

export function Cursor() {
  const fine = useMedia('(hover: hover) and (pointer: fine)')
  const reduce = useMedia('(prefers-reduced-motion: reduce)')
  const boxRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const tagRef = useRef<HTMLDivElement>(null)
  const tagTextRef = useRef<HTMLSpanElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!fine) return
    const root = document.documentElement
    root.classList.add('has-cursor')
    const box = boxRef.current!
    const dot = dotRef.current!
    const tag = tagRef.current!
    const tagText = tagTextRef.current!
    const flash = flashRef.current!

    const p = { x: innerWidth / 2, y: innerHeight / 2 }
    // spring state for the bracket box: position + size
    const s = { x: p.x - IDLE / 2, y: p.y - IDLE / 2, w: IDLE, h: IDLE, vx: 0, vy: 0, vw: 0, vh: 0 }
    let squeeze = 1 // shutter squeeze while pressed (scaled about the box centre)
    let mode: Mode = 'idle'
    let target: Element | null = null // element the brackets lock onto
    let pad = 8
    let down = false
    let lastOver: Element | null = null
    let raf = 0
    let magnet: { el: HTMLElement; x: number; y: number; tx: number; ty: number } | null = null
    const releasing: { el: HTMLElement; x: number; y: number }[] = []

    const goal = () => {
      if (mode === 'lock' && target?.isConnected) {
        const r = target.getBoundingClientRect()
        return { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 }
      }
      const size = mode === 'drag' ? DRAG : IDLE
      return { x: p.x - size / 2, y: p.y - size / 2, w: size, h: size }
    }

    const spring = (k: 'x' | 'y' | 'w' | 'h', to: number, stiff: number, damp: number) => {
      const v = ('v' + k) as 'vx' | 'vy' | 'vw' | 'vh'
      s[v] = (s[v] + (to - s[k]) * stiff) * damp
      s[k] += s[v]
      return Math.abs(to - s[k]) + Math.abs(s[v])
    }

    const loop = () => {
      raf = 0
      const g = goal()
      const locked = mode === 'lock'
      // locking on feels like autofocus: a touch of overshoot. Idle tracking is smooth and tight.
      const [k, d] = reduce ? [1, 0] : locked ? [0.2, 0.68] : [0.3, 0.58]
      let rest = spring('x', g.x, k, d) + spring('y', g.y, k, d) + spring('w', g.w, k, d) + spring('h', g.h, k, d)
      if (reduce) rest = 0
      const sq = down ? 0.88 : 1
      squeeze += (sq - squeeze) * (reduce ? 1 : 0.35)
      rest += Math.abs(sq - squeeze)
      // scale is part of the transform (after the translate) so it shrinks around the box centre
      box.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${squeeze.toFixed(3)})`
      box.style.width = `${s.w.toFixed(2)}px`
      box.style.height = `${s.h.toFixed(2)}px`
      dot.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
      tag.style.transform = `translate3d(${s.x.toFixed(2)}px, ${(s.y - 24).toFixed(2)}px, 0)`

      if (magnet) {
        magnet.x += (magnet.tx - magnet.x) * 0.22
        magnet.y += (magnet.ty - magnet.y) * 0.22
        magnet.el.style.translate = `${magnet.x.toFixed(2)}px ${magnet.y.toFixed(2)}px`
        rest += Math.abs(magnet.tx - magnet.x) + Math.abs(magnet.ty - magnet.y)
      }
      for (let i = releasing.length - 1; i >= 0; i--) {
        const m = releasing[i]
        m.x *= 0.8
        m.y *= 0.8
        if (Math.abs(m.x) + Math.abs(m.y) < 0.1) {
          m.el.style.translate = ''
          releasing.splice(i, 1)
        } else {
          m.el.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`
          rest += 1
        }
      }
      // keep running while locked (the target may be lifting/tilting) or until everything settles
      if (rest > 0.08 || (locked && target)) raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop)
    }

    const render = () => {
      box.dataset.mode = mode
      dot.dataset.mode = mode
      box.dataset.down = String(down)
      const label = mode === 'lock' ? (target as HTMLElement | null)?.dataset?.cursor : undefined
      if (label) tagText.textContent = label
      tag.dataset.show = String(!!label)
    }

    const pick = (t: Element) => {
      if (down && mode === 'drag') return
      if (t.closest('input:not([type=checkbox]), textarea, [contenteditable]')) {
        mode = 'text'
        target = null
        return
      }
      const hit = t.closest<HTMLElement>(INTERACTIVE)
      if (!hit) {
        mode = 'idle'
        target = null
        return
      }
      // lock onto the card's photo frame when there is one, else the element itself
      const lockEl = hit.matches('[data-card]') ? (hit.querySelector('.frame') ?? hit) : hit
      const r = lockEl.getBoundingClientRect()
      if (r.width > MAX_LOCK || r.height > MAX_LOCK) {
        mode = 'idle'
        target = null
        return
      }
      mode = 'lock'
      target = lockEl
      pad = hit.dataset.cursor ? 10 : 6
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      p.x = e.clientX
      p.y = e.clientY
      if (root.dataset.cursorHidden) delete root.dataset.cursorHidden
      if (magnet && !reduce) {
        const b = magnet.el.getBoundingClientRect()
        magnet.tx = (p.x - (b.left + b.width / 2)) * 0.28
        magnet.ty = (p.y - (b.top + b.height / 2)) * 0.32
      }
      kick()
    }

    const onOver = (e: { target: EventTarget | null }) => {
      const t = e.target as Element
      if (!t?.closest) return
      // while a button is held, pointer capture (e.g. the wall) reports bogus "over" targets:
      // keep the current lock until release
      if (down) return
      lastOver = t
      pick(t)
      const mag = reduce ? null : t.closest<HTMLElement>(MAGNETIC)
      if (mag !== magnet?.el) {
        if (magnet) releasing.push({ el: magnet.el, x: magnet.x, y: magnet.y })
        magnet = mag ? { el: mag, x: 0, y: 0, tx: 0, ty: 0 } : null
        const i = mag ? releasing.findIndex((m) => m.el === mag) : -1
        if (magnet && i >= 0) {
          magnet.x = releasing[i].x
          magnet.y = releasing[i].y
          releasing.splice(i, 1)
        }
      }
      render()
      kick()
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      down = true
      const t = e.target as Element
      if (t.closest?.('.wall-root') && !t.closest('button, [data-open]')) {
        mode = 'drag'
        target = null
      }
      render()
      kick()
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      down = false
      // shutter flash
      flash.classList.remove('is-on')
      void flash.offsetWidth
      flash.classList.add('is-on')
      // capture is released now: look at what's really under the pointer
      if (mode === 'drag') mode = 'idle'
      const under = document.elementFromPoint(p.x, p.y)
      if (under) onOver({ target: under })
      render()
      kick()
    }
    const onLeave = () => (root.dataset.cursorHidden = '1')
    // things move under a still pointer (modals opening, wall flying): re-check what's underneath
    const recheck = () => {
      const el = document.elementFromPoint(p.x, p.y)
      if (el && el !== lastOver) onOver({ target: el })
    }
    const recheckTimer = setInterval(recheck, 400)

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    render()
    kick()
    return () => {
      root.classList.remove('has-cursor')
      cancelAnimationFrame(raf)
      clearInterval(recheckTimer)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseleave', onLeave)
      if (magnet) magnet.el.style.translate = ''
      releasing.forEach((m) => (m.el.style.translate = ''))
    }
  }, [fine, reduce])

  if (!fine) return null
  return (
    <>
      <div ref={boxRef} className="vf" aria-hidden>
        <i className="vf-c tl" />
        <i className="vf-c tr" />
        <i className="vf-c bl" />
        <i className="vf-c br" />
        <div ref={flashRef} className="vf-flash" />
      </div>
      {/* the tag lives outside the brackets so it isn't colour-inverted with them */}
      <div ref={tagRef} className="vf-tag" data-show="false" aria-hidden>
        <span className="vf-rec" />
        <span ref={tagTextRef} />
      </div>
      <div ref={dotRef} className="vf-dot" aria-hidden />
    </>
  )
}
