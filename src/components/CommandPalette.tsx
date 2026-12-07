import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookUser, Camera, Clock3, CornerDownLeft, Feather, Images, LayoutGrid, Mail, MoonStar, PenLine, Pin, Play, Search } from 'lucide-react'
import { actions, selectMemories, setState, useStore } from '../lib/store'
import { members } from '../data/members'
import { Avatar } from './Avatar'
import { formatDate } from '../lib/util'
import { thumb } from '../lib/img'

type Row = { key: string; group: string; label: string; sub?: string; icon: React.ReactNode; run: (alt: boolean) => void }

export function CommandPalette() {
  const open = useStore((s) => s.palette)
  const memories = useStore(selectMemories)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setState((s) => ({ palette: !s.palette }))
      } else if (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea')) {
        e.preventDefault()
        setState({ palette: true })
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  useEffect(() => {
    if (open) {
      setQ('')
      setSel(0)
      setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [open])

  const rows = useMemo<Row[]>(() => {
    const s = q.trim().toLowerCase()
    const match = (...t: (string | undefined)[]) => !s || t.some((x) => x?.toLowerCase().includes(s))
    const go: Row[] = [
      { key: 'a-add', group: 'Actions', label: 'Pin a new memory', icon: <Pin size={16} />, run: () => actions.open({ kind: 'add' }) },
      { key: 'a-replay', group: 'Actions', label: 'Replay the four years', icon: <Play size={16} />, run: () => actions.open({ kind: 'replay' }) },
      { key: 'a-whisper', group: 'Actions', label: 'Write an anonymous whisper', icon: <Feather size={16} />, run: () => actions.open({ kind: 'whisper' }) },
      { key: 'a-lens', group: 'Actions', label: 'Sign Signature Day with your photo', icon: <Camera size={16} />, run: () => actions.open({ kind: 'lens' }) },
      { key: 'v-wall', group: 'Actions', label: 'Go to the wall', icon: <LayoutGrid size={16} />, run: () => close(() => actions.setView('wall')) },
      { key: 'v-gallery', group: 'Actions', label: 'Open the archive', icon: <Images size={16} />, run: () => close(() => actions.setView('gallery')) },
      { key: 'v-timeline', group: 'Actions', label: 'Open the timeline', icon: <Clock3 size={16} />, run: () => close(() => actions.setView('timeline')) },
      { key: 'v-people', group: 'Actions', label: 'Open the yearbook', icon: <BookUser size={16} />, run: () => close(() => actions.setView('people')) },
      { key: 'v-whispers', group: 'Actions', label: 'Read the whispers', icon: <Mail size={16} />, run: () => close(() => actions.setView('whispers')) },
      { key: 'v-signday', group: 'Actions', label: 'Open Signature Day', icon: <PenLine size={16} />, run: () => close(() => actions.setView('signday')) },
      { key: 'a-theme', group: 'Actions', label: 'Toggle dark mode', icon: <MoonStar size={16} />, run: () => close(actions.toggleTheme) },
    ].filter((r) => match(r.label))
    const ppl: Row[] = members
      .filter((m) => match(m.name, m.nickname, m.superlative))
      .slice(0, s ? 8 : 4)
      .map((m) => ({
        key: `p-${m.id}`,
        group: 'People',
        label: m.name,
        sub: m.nickname ? `“${m.nickname}” · ${m.superlative ?? ''}` : m.superlative,
        icon: (
          <span className="block h-7 w-7 overflow-hidden rounded-full">
            <Avatar member={m} />
          </span>
        ),
        run: (alt) => (alt ? actions.flyTo(m.id) : actions.open({ kind: 'person', id: m.id })),
      }))
    const mems: Row[] = memories
      .filter((m) => match(m.title, m.caption, m.place, m.tag))
      .slice(0, s ? 8 : 4)
      .map((m) => ({
        key: `m-${m.id}`,
        group: 'Memories',
        label: m.title,
        sub: `${formatDate(m.date)}${m.place ? ` · ${m.place}` : ''}`,
        icon: (
          <span className="relative block h-7 w-7 overflow-hidden rounded-md">
            <img src={thumb(m.image, 80)} alt="" className="h-full w-full object-cover" decoding="async" />
          </span>
        ),
        run: (alt) => (alt ? actions.flyTo(m.id) : actions.open({ kind: 'memory', id: m.id })),
      }))
    return s ? [...ppl, ...mems, ...go] : [...go.slice(0, 2), ...ppl, ...mems, ...go.slice(2)]
  }, [q, memories])

  const close = (then?: () => void) => {
    setState({ palette: false })
    then?.()
  }

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSel((v) => Math.min(rows.length - 1, v + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSel((v) => Math.max(0, v - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      rows[sel]?.run(e.shiftKey)
    } else if (e.key === 'Escape') close()
  }

  let lastGroup = ''
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="absolute inset-0 bg-black/35" onClick={() => close()} />
          <motion.div
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-card shadow-2xl will-change-transform"
            initial={{ y: -10, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -6, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Search"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search size={18} className="text-ink-faint" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setSel(0)
                }}
                onKeyDown={onKey}
                autoFocus
                placeholder="Find a classmate, a memory, a place…"
                className="h-14 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-faint"
              />
              <kbd className="kbd">esc</kbd>
            </div>
            <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
              {rows.length === 0 && <p className="py-10 text-center text-[14px] text-ink-faint">Nothing found. Try a nickname?</p>}
              {rows.map((r, i) => {
                const header = r.group !== lastGroup ? (lastGroup = r.group) : null
                return (
                  <div key={r.key}>
                    {header && <div className="px-2.5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">{header}</div>}
                    <button
                      data-i={i}
                      onMouseMove={() => setSel(i)}
                      onClick={(e) => r.run(e.shiftKey)}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left ${sel === i ? 'bg-ink/[0.06]' : ''}`}
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center text-ink-soft">{r.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.label}</span>
                        {r.sub && <span className="block truncate text-xs text-ink-faint">{r.sub}</span>}
                      </span>
                      {sel === i && <CornerDownLeft size={14} className="text-ink-faint" />}
                    </button>
                  </div>
                )
              })}
            </div>
            <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-ink-faint">
              <span>
                <kbd className="kbd">↵</kbd> open
              </span>
              <span>
                <kbd className="kbd">⇧ ↵</kbd> find on wall
              </span>
              <span className="ml-auto">
                <kbd className="kbd">⌘K</kbd> anywhere
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
