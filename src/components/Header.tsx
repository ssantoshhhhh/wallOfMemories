import { useCallback, useState } from 'react'
import { motion } from 'motion/react'
import { Baby, BookUser, LayoutGrid } from 'lucide-react'
import { actions, useStore } from '../lib/store'
import type { ViewId } from '../data/types'
import { MusicButton, MusicPanel } from './MusicPlayer'

const TABS: { id: ViewId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'wall', label: 'Wall', icon: LayoutGrid },
  { id: 'people', label: 'Yearbook', icon: BookUser },
  { id: 'guess', label: 'Guess', icon: Baby },
]

/** The only navigation: one small dock at the bottom (Wall / Yearbook / Guess + the record that opens the music player). */
export function Header() {
  const view = useStore((s) => s.view)
  const [player, setPlayer] = useState(false)
  const closePlayer = useCallback(() => setPlayer(false), [])

  return (
    <>
    <MusicPanel open={player} onClose={closePlayer} />
    <nav
      className="glass fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full p-1 sm:bottom-6"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Views"
    >
      {TABS.map((t) => (
        <button
          key={t.id}
          onClick={() => actions.setView(t.id)}
          className={`relative flex h-10 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors sm:px-4 sm:text-sm ${view === t.id ? 'text-paper' : 'text-ink-soft hover:text-ink'}`}
          aria-current={view === t.id}
        >
          {view === t.id && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
          <span className="relative flex items-center gap-1.5">
            <t.icon size={15} className="hidden sm:block" /> {t.label}
          </span>
        </button>
      ))}
      <span className="mx-0.5 h-6 w-px bg-line" aria-hidden />
      <MusicButton open={player} onOpen={() => setPlayer((o) => !o)} />
    </nav>
    </>
  )
}
