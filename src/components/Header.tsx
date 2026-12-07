import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookUser, Clock3, Feather, Images, LayoutGrid, Menu, Moon, PenLine, Play, Plus, Search, Sun } from 'lucide-react'
import { actions, setState, useStore } from '../lib/store'
import type { ViewId } from '../data/types'
import { site } from '../data/config'
import { MiniMusicButton } from './MusicPlayer'

const TABS: { id: ViewId; label: string; icon: typeof Images }[] = [
  { id: 'wall', label: 'Wall', icon: LayoutGrid },
  { id: 'gallery', label: 'Archive', icon: Images },
  { id: 'timeline', label: 'Timeline', icon: Clock3 },
  { id: 'people', label: 'Yearbook', icon: BookUser },
  { id: 'whispers', label: 'Whispers', icon: Feather },
  { id: 'signday', label: 'Signature Day', icon: PenLine },
]
const MOBILE_MAIN: ViewId[] = ['wall', 'gallery', 'whispers', 'signday']
const MOBILE_LABEL: Partial<Record<ViewId, string>> = { signday: 'Sign Day' }

export function Header() {
  const view = useStore((s) => s.view)
  const theme = useStore((s) => s.theme)
  const [more, setMore] = useState(false)
  const inMore = !MOBILE_MAIN.includes(view)
  useEffect(() => setMore(false), [view])
  useEffect(() => {
    if (!more) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [more])

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 p-3 sm:p-4">
        <button onClick={() => actions.setView('wall')} className="glass pointer-events-auto flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4">
          <Logo />
          <span className="text-left leading-none">
            <span className="block font-serif text-[19px] italic">{site.name}</span>
            <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-ink-faint">{site.batch}</span>
          </span>
        </button>

        <nav className="glass pointer-events-auto hidden items-center gap-0.5 rounded-full p-1 md:flex" aria-label="Views">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => actions.setView(t.id)} title={t.label} className={`relative rounded-full px-3 py-2 text-sm font-medium transition xl:px-4 ${view === t.id ? 'text-paper' : 'text-ink-soft hover:text-ink'}`} aria-current={view === t.id}>
              {view === t.id && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative flex items-center gap-1.5">
                <t.icon size={15} /> <span className={view === t.id ? 'inline' : 'hidden xl:inline'}>{t.label}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button onClick={() => setState({ palette: true })} className="glass hidden h-11 items-center gap-2 rounded-full px-3.5 text-sm text-ink-soft hover:text-ink sm:flex" aria-label="Search">
            <Search size={15} /> <span className="hidden 2xl:inline">Search</span>
            <kbd className="kbd hidden lg:inline">⌘K</kbd>
          </button>
          <button onClick={() => actions.open({ kind: 'replay' })} className="glass hidden h-11 w-11 place-items-center rounded-full sm:grid" title="Replay the years" aria-label="Replay the years">
            <Play size={16} />
          </button>
          <MiniMusicButton />
          <button onClick={actions.toggleTheme} className="glass grid h-11 w-11 place-items-center rounded-full" aria-label="Toggle theme" title={theme === 'dark' ? 'Paper mode' : 'Darkroom mode'}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button onClick={() => actions.open({ kind: 'add' })} className="btn-primary h-11 gap-1.5 rounded-full px-4" aria-label="Pin a memory">
            <Plus size={17} /> <span className="hidden lg:inline">Pin a memory</span>
          </button>
        </div>
      </header>

      {/* mobile tab bar */}
      <AnimatePresence>
        {more && (
          <>
            <div className="fixed inset-0 z-50 md:hidden" onClick={() => setMore(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className="fixed bottom-[84px] right-3 z-50 w-56 rounded-2xl border border-line bg-card p-1.5 shadow-2xl md:hidden"
            >
              {TABS.filter((t) => !MOBILE_MAIN.includes(t.id)).map((t) => (
                <button key={t.id} onClick={() => { actions.setView(t.id); setMore(false) }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${view === t.id ? 'bg-ink/[0.07] text-ink' : 'text-ink-soft'}`}>
                  <t.icon size={17} /> {t.label}
                </button>
              ))}
              <button onClick={() => { setMore(false); setState({ palette: true }) }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft">
                <Search size={17} /> Search
              </button>
              <button onClick={() => { setMore(false); actions.open({ kind: 'replay' }) }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft">
                <Play size={17} /> Replay the years
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <nav className="glass fixed inset-x-3 bottom-3 z-50 flex items-center justify-around rounded-2xl p-1.5 md:hidden" style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }} aria-label="Views">
        {TABS.filter((t) => MOBILE_MAIN.includes(t.id)).map((t) => (
          <button key={t.id} onClick={() => actions.setView(t.id)} className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium ${view === t.id ? 'text-ink' : 'text-ink-faint'}`}>
            {view === t.id && <motion.span layoutId="mtab" className="absolute inset-0 rounded-xl bg-ink/[0.07]" />}
            <t.icon size={19} className="relative" />
            <span className="relative">{MOBILE_LABEL[t.id] ?? t.label}</span>
          </button>
        ))}
        <button onClick={() => setMore((m) => !m)} className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium ${inMore || more ? 'text-ink' : 'text-ink-faint'}`} aria-expanded={more}>
          {inMore && <motion.span layoutId="mtab" className="absolute inset-0 rounded-xl bg-ink/[0.07]" />}
          <Menu size={19} className="relative" />
          <span className="relative">{inMore ? TABS.find((t) => t.id === view)?.label : 'More'}</span>
        </button>
      </nav>
    </>
  )
}

function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden>
      <circle cx="32" cy="32" r="32" fill="var(--ink)" />
      <rect x="20" y="16" width="24" height="30" rx="2.5" fill="var(--paper)" />
      <rect x="23" y="19" width="18" height="17" rx="1" fill="var(--ink)" opacity=".85" />
    </svg>
  )
}
