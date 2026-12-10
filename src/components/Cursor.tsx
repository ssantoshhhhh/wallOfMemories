import { useEffect, useRef } from 'react'
import { useMedia } from '../lib/motion'

/**
 * "Multiplayer" pointer (mouse / trackpad only).
 *  • a rounded pointer with a solid offset shadow, sitting exactly on the real pointer
 *    (position is never smoothed, so it can't feel laggy)
 *  • it leans a little in the direction you move, then settles
 *  • over anything clickable it grows and turns accent; things with a [data-cursor] label
 *    (people, stickers, Snap) pop a little name tag out beside it, like a teammate's cursor
 *  • pressing squashes it; dragging the wall or a sticker turns it yellow
 * Only `transform`/`opacity` are written, from one rAF loop that sleeps once settled.
 */
const HOT = 'a, button, [role="button"], label, summary, select, [data-open], [data-cursor], input[type="range"], input[type="checkbox"]'
const TEXT = 'input:not([type="range"]):not([type="checkbox"]), textarea, [contenteditable="true"]'

type State = 'idle' | 'hot' | 'drag' | 'text'

export function Cursor() {
  const fine = useMedia('(hover: hover) and (pointer: fine)')
  const reduce = useMedia('(prefers-reduced-motion: reduce)')
  const posRef = useRef<HTMLDivElement>(null)
  const arrowRef = useRef<HTMLDivElement>(null)
  const tagRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!fine) return
    const root = document.documentElement
    const pos = posRef.current!
    const arrow = arrowRef.current!
    const tag = tagRef.current!
    root.classList.add('has-cursor')

    let x = -100
    let y = -100
    let lastX = 0
    let lean = 0
    let leanTo = 0
    let scale = 1
    let state: State = 'idle'
    let label = ''
    let down = false
    let downAt = { x: 0, y: 0 }
    let maybeDrag = false
    let shown = false
    let raf = 0
    let lastMoveT = 0

    const scaleFor = () => (state === 'drag' ? 0.9 : down ? 0.82 : state === 'hot' ? 1.12 : 1)

    const loop = (t: number) => {
      raf = 0
      if (t - lastMoveT > 70) leanTo = 0
      lean += (leanTo - lean) * (reduce ? 1 : 0.24)
      const s = scaleFor()
      scale += (s - scale) * (reduce ? 1 : 0.3)
      pos.style.transform = `translate3d(${x}px, ${y}px, 0)`
      arrow.style.transform = `rotate(${lean.toFixed(2)}deg) scale(${scale.toFixed(3)})`
      if (Math.abs(leanTo - lean) > 0.05 || Math.abs(s - scale) > 0.002 || leanTo !== 0) raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop)
    }

    const render = () => {
      arrow.dataset.state = state
      const showTag = !!label && state === 'hot' && !down
      if (showTag && tag.textContent !== label) tag.textContent = label
      tag.dataset.show = String(showTag)
    }
    const setState = (s: State, l = label) => {
      if (s === state && l === label) return
      state = s
      label = l
      render()
      kick()
    }

    const classify = (el: Element | null): [State, string] => {
      if (!el?.closest) return ['idle', '']
      if (el.closest(TEXT)) return ['text', '']
      const hot = el.closest<HTMLElement>(HOT)
      if (!hot) return ['idle', '']
      return ['hot', hot.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '']
    }

    const show = (on: boolean) => {
      if (on === shown) return
      shown = on
      pos.style.opacity = on ? '1' : '0'
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        show(false)
        return
      }
      x = e.clientX
      y = e.clientY
      show(true)
      if (!reduce) leanTo = Math.max(-14, Math.min(14, (x - lastX) * 0.9))
      lastX = x
      lastMoveT = performance.now()
      if (maybeDrag && state !== 'drag' && Math.hypot(x - downAt.x, y - downAt.y) > 4) setState('drag', '')
      kick()
    }

    const onOver = (e: PointerEvent) => {
      // pointer capture (wall, stickers) reports the capturing element while a button is held
      if (down) return
      setState(...classify(e.target as Element))
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      down = true
      downAt = { x: e.clientX, y: e.clientY }
      const t = e.target as Element
      maybeDrag = !!t.closest?.('.wall-root') && !t.closest('[data-open], button')
      render()
      kick()
    }

    const recheck = () => {
      if (!down && shown) setState(...classify(document.elementFromPoint(x, y)))
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      down = false
      maybeDrag = false
      if (state === 'drag') state = 'idle'
      recheck()
      render()
      // things often open/move under a still pointer right after a click
      setTimeout(recheck, 60)
      setTimeout(recheck, 450)
      kick()
    }
    const onLeave = () => show(false)
    // the wall glides under a resting pointer while wheel-scrolling: re-check now and then
    let wheelT = 0
    const onWheel = () => {
      clearTimeout(wheelT)
      wheelT = window.setTimeout(recheck, 120)
    }

    // capture phase: stickers and the wall stop propagation, the cursor must still hear everything
    window.addEventListener('pointermove', onMove, { passive: true, capture: true })
    window.addEventListener('pointerover', onOver, { passive: true, capture: true })
    window.addEventListener('pointerdown', onDown, { passive: true, capture: true })
    window.addEventListener('pointerup', onUp, { passive: true, capture: true })
    window.addEventListener('pointercancel', onUp, { passive: true, capture: true })
    window.addEventListener('wheel', onWheel, { passive: true })
    root.addEventListener('mouseleave', onLeave)
    return () => {
      root.classList.remove('has-cursor')
      cancelAnimationFrame(raf)
      clearTimeout(wheelT)
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('pointerover', onOver, true)
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('pointercancel', onUp, true)
      window.removeEventListener('wheel', onWheel)
      root.removeEventListener('mouseleave', onLeave)
    }
  }, [fine, reduce])

  if (!fine) return null
  const d = 'M4.4 3.2 22.5 10.3c1.4.6 1.3 2.5-.1 2.9l-7.3 2.2c-.6.2-1 .6-1.2 1.2l-2.4 7.4c-.4 1.4-2.4 1.4-2.8 0L3.2 4.5c-.3-.9.4-1.6 1.2-1.3Z'
  return (
    <div ref={posRef} className="cur" aria-hidden>
      <div ref={arrowRef} className="cur-arrow" data-state="idle">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path className="cur-shade" d={d} transform="translate(2 2.4)" />
          <path className="cur-fill" d={d} />
        </svg>
      </div>
      <div ref={tagRef} className="cur-tag" data-show="false" />
    </div>
  )
}
