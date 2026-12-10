import { useSyncExternalStore } from 'react'
import type { ViewId } from '../data/types'

/** Tiny UI store: which view is open, modals, and the wall's pile mode. */
export type Modal = { kind: 'person'; id: string } | { kind: 'replay' } | null

interface State {
  view: ViewId
  modal: Modal
  /** wall gathered into one pile (Snap toggles it) */
  stacked: boolean
  /** wall focus request: item id to fly to */
  focus: { id: string; nonce: number } | null
  toast: { text: string; nonce: number } | null
}

let state: State = {
  view: 'wall',
  modal: null,
  stacked: false,
  focus: null,
  toast: null,
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...p }
  emit()
}
export const getState = () => state

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => sel(state),
  )
}

/* ───────── actions ───────── */
export const actions = {
  setView(view: ViewId) {
    setState({ view })
  },
  toggleStack() {
    setState((s) => ({ stacked: !s.stacked, view: 'wall' }))
  },

  open(modal: Modal) {
    setState({ modal })
  },
  close() {
    setState({ modal: null })
  },
  toast(text: string) {
    setState({ toast: { text, nonce: Date.now() } })
  },
  flyTo(id: string) {
    setState({ view: 'wall', modal: null, stacked: false, focus: { id, nonce: Date.now() } })
  },
}
