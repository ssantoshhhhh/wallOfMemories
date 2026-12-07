import { motion } from 'motion/react'
import { BookUser, LayoutGrid, Moon, Play, Search, Sun } from 'lucide-react'
import { actions, setState, useStore } from '../lib/store'
import type { ViewId } from '../data/types'
import { site } from '../data/config'
import { MiniMusicButton } from './MusicPlayer'

const TABS: { id: ViewId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'wall', label: 'Wall', icon: LayoutGrid },
  { id: 'people', label: 'Yearbook', icon: BookUser },
]

export function Header() {
  const view = useStore((s) => s.view)
  const theme = useStore((s) => s.theme)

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
            <button key={t.id} onClick={() => actions.setView(t.id)} className={`relative rounded-full px-4 py-2 text-sm font-medium transition ${view === t.id ? 'text-paper' : 'text-ink-soft hover:text-ink'}`} aria-current={view === t.id}>
              {view === t.id && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative flex items-center gap-1.5">
                <t.icon size={15} /> {t.label}
              </span>
            </button>
          ))}
        </nav>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button onClick={() => setState({ palette: true })} className="glass hidden h-11 items-center gap-2 rounded-full px-3.5 text-sm text-ink-soft hover:text-ink sm:flex" aria-label="Search">
            <Search size={15} /> <span className="hidden lg:inline">Search</span>
            <kbd className="kbd hidden lg:inline">⌘K</kbd>
          </button>
          <button onClick={() => actions.open({ kind: 'replay' })} className="glass hidden h-11 w-11 place-items-center rounded-full sm:grid" title="Replay everyone" aria-label="Replay everyone">
            <Play size={16} />
          </button>
          <MiniMusicButton />
          <button onClick={actions.toggleTheme} className="glass grid h-11 w-11 place-items-center rounded-full" aria-label="Toggle theme" title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* mobile tab bar */}
      <nav className="glass fixed inset-x-3 bottom-3 z-50 flex items-center justify-around rounded-2xl p-1.5 md:hidden" style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }} aria-label="Views">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => actions.setView(t.id)} className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium ${view === t.id ? 'text-ink' : 'text-ink-faint'}`}>
            {view === t.id && <motion.span layoutId="mtab" className="absolute inset-0 rounded-xl bg-ink/[0.07]" />}
            <t.icon size={19} className="relative" />
            <span className="relative">{t.label}</span>
          </button>
        ))}
        <button onClick={() => setState({ palette: true })} className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[10px] font-medium text-ink-faint">
          <Search size={19} />
          Search
        </button>
        <button onClick={() => actions.open({ kind: 'replay' })} className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[10px] font-medium text-ink-faint">
          <Play size={19} />
          Replay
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
