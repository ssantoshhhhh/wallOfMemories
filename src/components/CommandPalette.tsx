import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookUser, CornerDownLeft, Layers, LayoutGrid, MoonStar, Play, Search } from 'lucide-react'
import { actions, setState, useStore } from '../lib/store'
import { members } from '../data/members'
import { flight } from '../lib/transition'
import { Avatar } from './Avatar'

type Row = { key: string; group: string; label: string; sub?: string; icon: React.ReactNode; run: (alt: boolean) => void }

export function CommandPalette() {
  const open = useStore((s) => s.palette)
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
      { key: 'v-people', group: 'Actions', label: 'Open the yearbook', icon: <BookUser size={16} />, run: () => close(() => actions.setView('people')) },
      { key: 'a-replay', group: 'Actions', label: 'Replay everyone', icon: <Play size={16} />, run: () => actions.open({ kind: 'replay' }) },
      { key: 'a-pile', group: 'Actions', label: 'Stack the wall into a pile', icon: <Layers size={16} />, run: () => close(actions.toggleStack) },
      { key: 'v-wall', group: 'Actions', label: 'Go to the wall', icon: <LayoutGrid size={16} />, run: () => close(() => actions.setView('wall')) },
      { key: 'a-theme', group: 'Actions', label: 'Toggle dark mode', icon: <MoonStar size={16} />, run: () => close(actions.toggleTheme) },
    ].filter((r) => match(r.label))
    const ppl: Row[] = members
      .filter((m) => match(m.name, m.nickname, m.regd))
      .slice(0, s ? 10 : 5)
      .map((m) => ({
        key: `p-${m.id}`,
        group: 'People',
        label: m.name,
        sub: [m.nickname, m.regd].filter(Boolean).join(' · '),
        icon: (
          <span className="block h-7 w-7 overflow-hidden rounded-full">
            <Avatar member={m} />
          </span>
        ),
        run: (alt) => {
          flight.begin(m.id, null)
          if (alt) actions.flyTo(m.id)
          else actions.open({ kind: 'person', id: m.id })
        },
      }))
    return s ? [...ppl, ...go] : [...go.slice(0, 2), ...ppl, ...go.slice(2)]
  }, [q])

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
                placeholder="Find a classmate by name or number…"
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
