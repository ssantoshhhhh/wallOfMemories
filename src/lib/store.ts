import { useSyncExternalStore } from 'react'
import { get, set } from 'idb-keyval'
import type { LensPost, Memory, Signature, ViewId, Whisper } from '../data/types'
import { seedMemories } from '../data/memories'
import { seedLens, seedWhispers } from '../data/community'

/**
 * Tiny client store. Visitor-created data (pinned memories, signatures,
 * reactions) persists in IndexedDB on this device. Swap `persist()` / `hydrate()`
 * for Supabase/Firebase calls to make it shared across the batch.
 */
export type Reaction = '❤️' | '😂' | '🥹' | '🔥'
export const REACTIONS: Reaction[] = ['❤️', '😂', '🥹', '🔥']

export type Modal =
  | { kind: 'memory'; id: string; list?: string[] }
  | { kind: 'person'; id: string }
  | { kind: 'add' }
  | { kind: 'replay' }
  | { kind: 'whisper'; to?: string }
  | { kind: 'lens' }
  | { kind: 'lensView'; id: string }
  | null

interface State {
  ready: boolean
  view: ViewId
  theme: 'light' | 'dark'
  modal: Modal
  palette: boolean
  localMemories: Memory[]
  signatures: Record<string, Signature[]>
  mine: Record<string, Reaction[]>
  whispers: Whisper[]
  lens: LensPost[]
  /** wall focus request: item id to fly to */
  focus: { id: string; nonce: number } | null
  toast: { text: string; nonce: number } | null
}

const prefersDark =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches

let savedTheme: State['theme'] | null = null
try {
  savedTheme = localStorage.getItem('ml-theme') as State['theme'] | null
} catch {
  /* storage blocked */
}

let state: State = {
  ready: false,
  view: 'wall',
  theme: savedTheme ?? (prefersDark ? 'dark' : 'light'),
  modal: null,
  palette: false,
  localMemories: [],
  signatures: {},
  mine: {},
  whispers: [],
  lens: [],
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

/* ───────── persistence ───────── */
const KEY = 'memory-lane:v1'

export async function hydrate() {
  try {
    const saved = (await get(KEY)) as Partial<State> | undefined
    if (saved) {
      setState({
        localMemories: saved.localMemories ?? [],
        signatures: saved.signatures ?? {},
        mine: saved.mine ?? {},
        whispers: saved.whispers ?? [],
        lens: saved.lens ?? [],
      })
    }
  } catch {
    /* private mode — keep in memory only */
  }
  setState({ ready: true })
}

function persist() {
  const { localMemories, signatures, mine, whispers, lens } = state
  set(KEY, { localMemories, signatures, mine, whispers, lens }).catch(() => {})
}

/* ───────── actions ───────── */
export const actions = {
  setView(view: ViewId) {
    setState({ view })
  },
  toggleTheme() {
    const theme = state.theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem('ml-theme', theme)
    } catch {
      /* ignore */
    }
    setState({ theme })
  },
  open(modal: Modal) {
    setState({ modal, palette: false })
  },
  close() {
    setState({ modal: null })
  },
  toast(text: string) {
    setState({ toast: { text, nonce: Date.now() } })
  },
  flyTo(id: string) {
    setState({ view: 'wall', modal: null, palette: false, focus: { id, nonce: Date.now() } })
  },
  addMemory(m: Memory) {
    setState((s) => ({ localMemories: [...s.localMemories, m] }))
    persist()
  },
  removeMemory(id: string) {
    setState((s) => ({ localMemories: s.localMemories.filter((m) => m.id !== id) }))
    persist()
  },
  sign(targetId: string, sig: Signature) {
    setState((s) => ({
      signatures: { ...s.signatures, [targetId]: [sig, ...(s.signatures[targetId] ?? [])] },
    }))
    persist()
  },
  addWhisper(w: Whisper) {
    setState((s) => ({ whispers: [w, ...s.whispers] }))
    persist()
  },
  removeWhisper(id: string) {
    setState((s) => ({ whispers: s.whispers.filter((w) => w.id !== id) }))
    persist()
  },
  addLens(p: LensPost) {
    setState((s) => ({ lens: [p, ...s.lens] }))
    persist()
  },
  removeLens(id: string) {
    setState((s) => ({ lens: s.lens.filter((p) => p.id !== id) }))
    persist()
  },
  react(memoryId: string, r: Reaction) {
    setState((s) => {
      const cur = s.mine[memoryId] ?? []
      const next = cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r]
      return { mine: { ...s.mine, [memoryId]: next } }
    })
    persist()
  },
}

/* ───────── selectors ───────── */
let cacheKey: Memory[] | null = null
let cacheVal: Memory[] = seedMemories
export function selectMemories(s: State): Memory[] {
  if (s.localMemories !== cacheKey) {
    cacheKey = s.localMemories
    cacheVal = [...seedMemories, ...s.localMemories].sort((a, b) => a.date.localeCompare(b.date))
  }
  return cacheVal
}

let wKey: Whisper[] | null = null
let wVal: Whisper[] = seedWhispers
export function selectWhispers(s: State): Whisper[] {
  if (s.whispers !== wKey) {
    wKey = s.whispers
    wVal = [...s.whispers, ...seedWhispers].sort((a, b) => b.at - a.at)
  }
  return wVal
}

let lKey: LensPost[] | null = null
let lVal: LensPost[] = seedLens
export function selectLens(s: State): LensPost[] {
  if (s.lens !== lKey) {
    lKey = s.lens
    lVal = [...s.lens, ...seedLens].sort((a, b) => b.at - a.at)
  }
  return lVal
}
