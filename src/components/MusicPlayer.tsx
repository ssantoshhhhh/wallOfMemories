import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { music, playlist, useMusic } from '../lib/music'
import { mascot } from '../lib/mascot'
import { site } from '../data/config'

const subtitle = (i: number) => playlist[i]?.film || playlist[i]?.artist || `${site.batch} mixtape`
const fmt = (t: number) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00')

/** The record in the dock: spins while music plays (notes float out of it) and opens the player. */
export function MusicButton({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const playing = useMusic((s) => s.playing)
  const index = useMusic((s) => s.index)
  const song = playlist[index]
  if (!song) return null
  return (
    <button
      onClick={onOpen}
      data-music
      className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full"
      aria-label={`Music player: ${playing ? 'playing' : 'paused'}, ${song.title}`}
      aria-expanded={open}
      title={playing ? `Now playing: ${song.title}` : 'Music'}
    >
      <span className={`vinyl absolute inset-0.5 rounded-full ${playing ? 'is-spinning' : ''}`} />
      {playing && <Notes />}
      <span className="relative text-white">{playing ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" className="ml-px" />}</span>
    </button>
  )
}

/**
 * The record player: a turntable whose tonearm swings onto the record while it plays,
 * a seek bar, back / play / next, and the whole song list to pick from.
 */
export function MusicPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* tap anywhere else to close (no dimming: the site stays visible behind) */}
          <div key="scrim" className="fixed inset-0 z-[54]" onClick={onClose} aria-hidden />
          <motion.section
            key="player"
            role="dialog"
            aria-label="Music player"
            className="player glass fixed left-1/2 z-[55] w-[min(92vw,360px)] rounded-[22px] p-3"
            style={{ bottom: 'calc(76px + env(safe-area-inset-bottom))', x: '-50%', originY: 1 }}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          >
            <Player onClose={onClose} />
          </motion.section>
        </>
      )}
    </AnimatePresence>
  )
}

function Player({ onClose }: { onClose: () => void }) {
  // separate primitive selectors: an object selector would be "new" on every read and loop
  const index = useMusic((s) => s.index)
  const playing = useMusic((s) => s.playing)
  const song = playlist[index]
  return (
    <>
      <div className="flex items-center justify-between px-1 pb-2.5 pt-0.5">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">Now playing</span>
        <button onClick={onClose} className="sheet-close !static !h-9 !w-9" aria-label="Close music player">
          <ChevronDown size={17} />
        </button>
      </div>

      {/* the deck */}
      <div className="deck flex items-center gap-4 rounded-2xl p-3.5">
        <div className="relative h-[104px] w-[104px] shrink-0">
          <div className={`vinyl absolute inset-0 rounded-full ${playing ? 'is-spinning' : ''}`}>
            <span className="record-label">
              <span>{site.batch}</span>
            </span>
          </div>
          <svg className={`tonearm ${playing ? 'is-on' : ''}`} viewBox="0 0 40 90" aria-hidden>
            <circle cx="30" cy="10" r="7" fill="#d7d2c6" stroke="#1a1917" strokeWidth="2" />
            <path d="M30 10 L30 58 Q30 66 22 72" fill="none" stroke="#1a1917" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="14" y="68" width="12" height="9" rx="2" transform="rotate(-38 20 72)" fill="#1a1917" />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-serif text-[24px] italic leading-[1.05] text-ink">{song?.title}</div>
          <div className="mt-1 truncate text-[12px] text-ink-soft">{subtitle(index)}</div>
          <div className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">
            Track {index + 1} / {playlist.length}
          </div>
        </div>
      </div>

      <Seek />

      <div className="mt-1 flex items-center justify-center gap-3">
        <button className="ctrl-btn" onClick={music.prev} aria-label="Previous song">
          <SkipBack size={17} />
        </button>
        <button
          className="play-big"
          onClick={() => {
            if (!playing) mascot.say('music')
            music.toggle()
          }}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
        </button>
        <button className="ctrl-btn" onClick={music.next} aria-label="Next song">
          <SkipForward size={17} />
        </button>
      </div>

      <div className="my-3 border-t-[1.5px] border-dashed border-[color:var(--edge)] opacity-40" />
      <ol className="max-h-[34vh] space-y-0.5 overflow-y-auto overscroll-contain" aria-label="Songs">
        {playlist.map((sg, i) => {
          const current = i === index
          return (
            <li key={sg.src ?? sg.title}>
              <button
                onClick={() => (current ? music.toggle() : music.select(i))}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left transition-colors ${current ? 'bg-[color:var(--tint-sun)]' : 'hover:bg-[color:var(--paper-2)]'}`}
                aria-current={current}
              >
                <span className="grid w-5 shrink-0 place-items-center font-mono text-[11px] tabular-nums text-ink-faint">
                  {current && playing ? <Eq /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold text-ink">{sg.title}</span>
                  <span className="block truncate text-[11.5px] text-ink-soft">{subtitle(i)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** seek bar + times; its own component so only it re-renders as the song plays */
function Seek() {
  const progress = useMusic((s) => s.progress)
  const time = useMusic((s) => s.time)
  const duration = useMusic((s) => s.duration)
  return (
    <div className="px-1 pt-3.5">
      <input
        type="range"
        className="seek"
        min={0}
        max={1000}
        value={Math.round(progress * 1000)}
        onChange={(e) => music.seek(Number(e.target.value) / 1000)}
        style={{ ['--p' as string]: `${progress * 100}%` }}
        aria-label="Seek"
      />
      <div className="mt-1 flex justify-between font-mono text-[10.5px] tabular-nums text-ink-soft">
        <span>{fmt(time)}</span>
        <span>{fmt(duration)}</span>
      </div>
    </div>
  )
}

function Eq() {
  return (
    <span className="eq" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  )
}

/** little music notes drifting up out of the record while a song plays (CSS transform/opacity only) */
function Notes() {
  return (
    <span className="notes" aria-hidden>
      <svg className="note n0" viewBox="0 0 12 16">
        <ellipse cx="4.2" cy="12.6" rx="3.2" ry="2.4" transform="rotate(-20 4.2 12.6)" />
        <rect x="6.4" y="1" width="1.6" height="11.8" rx=".5" />
        <path d="M7.9 1c.5 3 3.4 3.6 2.9 7-.4-1.6-1.4-2.4-2.9-2.6Z" />
      </svg>
      <svg className="note n1" viewBox="0 0 16 16">
        <ellipse cx="3.6" cy="12.8" rx="3.1" ry="2.3" transform="rotate(-20 3.6 12.8)" />
        <ellipse cx="11.8" cy="11.2" rx="3.1" ry="2.3" transform="rotate(-20 11.8 11.2)" />
        <path d="M5.6 12.6V3.2L15 1v10h-1.5V3.2L7.1 4.7v7.9Z" />
      </svg>
      <svg className="note n2" viewBox="0 0 12 16">
        <ellipse cx="4.2" cy="12.6" rx="3.2" ry="2.4" transform="rotate(-20 4.2 12.6)" />
        <rect x="6.4" y="1" width="1.6" height="11.8" rx=".5" />
        <path d="M7.9 1c.5 3 3.4 3.6 2.9 7-.4-1.6-1.4-2.4-2.9-2.6Z" />
      </svg>
    </span>
  )
}
