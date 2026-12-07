import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ListMusic, Pause, Play, SkipForward } from 'lucide-react'
import { songs } from '../data/config'
import { music, useMusic } from '../lib/music'
import { mascot } from '../lib/mascot'

export function MusicPlayer() {
  const { index, playing } = useMusic()
  const [open, setOpen] = useState(false)
  const song = songs[index]
  if (!song) return null

  return (
    <div className="fixed bottom-6 left-6 z-40 hidden sm:block">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            className="glass mb-2 w-72 overflow-hidden rounded-2xl p-2"
          >
            <div className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Our soundtrack</div>
            {songs.map((sg, i) => (
              <button
                key={sg.title}
                onClick={() => music.select(i)}
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-ink/5 ${i === index ? 'bg-ink/5' : ''}`}
              >
                <span className="w-4 text-center font-mono text-xs text-ink-faint">{i === index && playing ? <Eq /> : i + 1}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{sg.title}</span>
                  <span className="block truncate text-xs text-ink-faint">{sg.artist}</span>
                </span>
              </button>
            ))}
            <p className="px-2 pb-1 pt-2 text-[11px] leading-snug text-ink-faint">Add your batch songs in <code className="font-mono">src/data/config.ts</code></p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass flex items-center gap-2 rounded-full p-1.5 pr-2">
        <button onClick={() => { if (!playing) mascot.say('music'); music.toggle() }} className="relative h-10 w-10 shrink-0" aria-label={playing ? 'Pause music' : 'Play music'}>
          <span className={`vinyl absolute inset-0 rounded-full ${playing ? 'is-spinning' : ''}`} />
          <span className="absolute inset-0 grid place-items-center text-white">{playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}</span>
        </button>
        <div className="hidden w-32 min-w-0 sm:block">
          <div className="truncate text-[13px] font-semibold leading-tight">{song.title}</div>
          <div className="truncate text-[11px] leading-tight text-ink-faint">{playing ? 'Now playing' : song.artist}</div>
        </div>
        {songs.length > 1 && (
          <button onClick={music.next} className="ctrl-btn-flat" aria-label="Next song">
            <SkipForward size={15} />
          </button>
        )}
        <button onClick={() => setOpen((o) => !o)} className="ctrl-btn-flat" aria-label="Song list" aria-expanded={open}>
          <ListMusic size={15} />
        </button>
      </div>
    </div>
  )
}

function Eq() {
  return (
    <span className="eq inline-flex h-3 items-end gap-[2px]">
      <i />
      <i />
      <i />
    </span>
  )
}

/** Compact play/pause for the mobile header (the floating player is desktop-only). */
export function MiniMusicButton() {
  const { playing } = useMusic()
  if (!songs.length) return null
  return (
    <button onClick={() => { if (!playing) mascot.say('music'); music.toggle() }} className="glass relative grid h-11 w-11 place-items-center rounded-full sm:hidden" aria-label={playing ? 'Pause music' : 'Play music'}>
      <span className={`vinyl absolute inset-[7px] rounded-full ${playing ? 'is-spinning' : ''}`} />
      <span className="relative text-white">{playing ? <Pause size={11} fill="currentColor" /> : <Play size={11} fill="currentColor" className="ml-px" />}</span>
    </button>
  )
}
