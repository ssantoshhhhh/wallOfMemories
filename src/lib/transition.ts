import { useSyncExternalStore } from 'react'

/**
 * Shared-element "photo flight" between a card (wall / yearbook) and the profile sheet.
 *   open:  the card's photo lifts off (its slot goes empty) and flies into the sheet
 *   close: it flies back and drops into its slot again
 * A single fixed-position ghost does the flying, so nothing inside the sheet has to
 * be transformed and the wall never re-renders.
 */
export interface Rect {
  left: number
  top: number
  width: number
  height: number
}
export type Phase = 'idle' | 'opening' | 'open' | 'closing'

interface T {
  phase: Phase
  id: string | null
  from: Rect | null // the card's photo
  to: Rect | null // the photo inside the sheet
  nonce: number
}

let t: T = { phase: 'idle', id: null, from: null, to: null, nonce: 0 }
let source: HTMLElement | null = null
const subs = new Set<() => void>()
const set = (p: Partial<T>) => {
  t = { ...t, ...p }
  subs.forEach((f) => f())
}
const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect()
  return { left: r.left, top: r.top, width: r.width, height: r.height }
}
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function restoreSource() {
  source?.classList.remove('is-lifted')
  source = null
}

export const flight = {
  /** call right before opening a person from a card; `cardEl` is any element inside the card */
  begin(id: string, cardEl: Element | null) {
    restoreSource()
    const photo = cardEl?.closest('.wall-item, [data-card]')?.querySelector<HTMLElement>('.photo') ?? null
    if (!photo || reduced()) {
      set({ phase: 'idle', id: null, from: null, to: null })
      return
    }
    source = photo
    photo.classList.add('is-lifted')
    set({ phase: 'opening', id, from: rectOf(photo), to: null, nonce: t.nonce + 1 })
  },
  /** the sheet reports where its portrait ended up */
  target(id: string, el: Element) {
    if (t.id === id && t.phase === 'opening' && !t.to) set({ to: rectOf(el) })
  },
  landed() {
    if (t.phase === 'opening') set({ phase: 'open' })
  },
  /** returns true if a fly-back will run (caller closes the sheet either way) */
  close(id: string, el: Element | null) {
    if (t.id !== id || !t.from || !el || !source?.isConnected) {
      restoreSource()
      set({ phase: 'idle', id: null, from: null, to: null })
      return false
    }
    // the card may have moved (e.g. the wall flew elsewhere): re-measure its slot
    set({ phase: 'closing', to: rectOf(el), from: rectOf(source), nonce: t.nonce + 1 })
    return true
  },
  /** fly-back finished: drop the photo back into its slot */
  done() {
    restoreSource()
    set({ phase: 'idle', id: null, from: null, to: null })
  },
  get state() {
    return t
  },
}

export function useFlight() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => t,
  )
}

/* last click position, used by reveal animations (e.g. Replay grows out of the button) */
export const lastPointer = { x: typeof innerWidth !== 'undefined' ? innerWidth / 2 : 0, y: 0 }
if (typeof window !== 'undefined') {
  lastPointer.y = innerHeight / 2
  window.addEventListener(
    'pointerdown',
    (e) => {
      lastPointer.x = e.clientX
      lastPointer.y = e.clientY
    },
    { capture: true, passive: true },
  )
}
