import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, X } from 'lucide-react'
import { actions } from '../lib/store'
import { site } from '../data/config'
import { firstName } from '../lib/util'
import { members } from '../data/members'
import { easeOut } from '../lib/motion'
import { lastPointer } from '../lib/transition'
import { music, useMusic } from '../lib/music'

const DUR = 5200
const TITLE_DUR = 2600

/**
 * Full-screen story mode. The clock runs in a rAF loop that writes progress bars
 * straight to the DOM; React only renders when the slide changes.
 */
type Slide = { id: string; image: string; title: string; kicker: string; caption?: string; year: number; portrait?: boolean; focus?: string }

export function Replay() {
  const [origin] = useState(() => ({ ...lastPointer }))
  // a roll call of everyone's portrait
  const memories = useMemo<Slide[]>(() => {
    const faces = members.filter((m) => m.photo)
    return faces.map((m) => ({ id: m.id, image: m.photo!, title: m.nickname ?? firstName(m.name), kicker: m.regd ?? '', caption: m.name, year: 1, portrait: true, focus: m.focus }))
  }, [])
  const isRollCall = true
  const { playing: musicOn } = useMusic()
  const [i, setI] = useState(-1) // -1 = title card, -2 = end card
  const [paused, setPaused] = useState(false)
  const elapsed = useRef(0)
  const bars = useRef<(HTMLDivElement | null)[]>([])
  const startedMusic = useRef(false)

  // one continuous progress bar
  const ranges = [[0, memories.length]]

  useEffect(() => {
    if (!musicOn) {
      music.play()
      startedMusic.current = true
    }
    return () => {
      if (startedMusic.current) music.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const paint = useCallback(() => {
    const pos = i < 0 ? (i === -2 ? memories.length : 0) : i + Math.min(1, elapsed.current / DUR)
    ranges.forEach(([a, b], k) => {
      const el = bars.current[k]
      if (el) el.style.transform = `scaleX(${b > a ? Math.max(0, Math.min(1, (pos - a) / (b - a))) : 0})`
    })
  }, [i, memories.length, ranges])

  useEffect(() => {
    if (i === -2) {
      paint()
      return
    }
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = now - last
      last = now
      if (!paused) {
        elapsed.current += dt
        const limit = i === -1 ? TITLE_DUR : DUR
        if (elapsed.current >= limit) {
          elapsed.current = 0
          setI((x) => (x + 1 >= memories.length ? -2 : x + 1))
          return
        }
      }
      paint()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused, i, memories.length, paint])

  const jump = useCallback(
    (d: number) => {
      elapsed.current = 0
      setI((x) => Math.max(-1, Math.min(memories.length - 1, (x < 0 ? -1 : x) + d)))
    },
    [memories.length],
  )

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') actions.close()
      if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      }
      if (e.key === 'ArrowRight') jump(1)
      if (e.key === 'ArrowLeft') jump(-1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [jump])

  // preload the next frame
  useEffect(() => {
    const n = memories[i + 1]
    if (n) new Image().src = n.image
  }, [i, memories])

  const m = i >= 0 ? memories[i] : null

  return (
    <motion.div
      className="fixed inset-0 z-[80] overflow-hidden bg-[#0b0b0a] text-white"
      // grows out of wherever you clicked, and shrinks back into it on close
      initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
      animate={{ clipPath: `circle(150vmax at ${origin.x}px ${origin.y}px)`, transition: { duration: 0.75, ease: [0.65, 0, 0.35, 1] } }}
      exit={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`, transition: { duration: 0.55, ease: [0.65, 0, 0.35, 1] } }}
    >
      <AnimatePresence initial={false}>
        {m && (
          <motion.div key={m.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1, ease: 'easeInOut' }}>
            <img
              src={m.image}
              alt={m.title}
              decoding="async"
              className={`kenburns-${i % 4} absolute inset-0 h-full w-full ${m.portrait ? 'object-cover object-[50%_28%]' : 'object-cover sm:object-contain'}`}
              style={{ animationPlayState: paused ? 'paused' : 'running', objectPosition: m.portrait ? m.focus : undefined }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* tap zones; long-press pauses, like stories */}
      <button
        className="absolute inset-y-0 left-0 z-10 w-1/3"
        onClick={() => jump(-1)}
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
        aria-label="Previous"
      />
      <button
        className="absolute inset-y-0 right-0 z-10 w-2/3"
        onClick={() => jump(1)}
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
        aria-label="Next"
      />

      <div className="absolute inset-x-0 top-0 z-20 p-4 sm:p-6" style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}>
        <div className="mb-3 flex gap-1">
          {ranges.map((_, k) => (
            <div key={k} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/20">
              <div ref={(el) => (bars.current[k] = el)} className="h-full origin-left bg-white will-change-transform" style={{ transform: 'scaleX(0)' }} />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
            {m ? `${isRollCall ? 'The batch' : 'Memories'} · ${i + 1}/${memories.length}` : site.batch}
          </span>
          <div className="flex gap-2">
            <button onClick={() => setPaused((p) => !p)} className="replay-btn" aria-label={paused ? 'Play' : 'Pause'}>
              {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
            </button>
            <button onClick={actions.close} className="replay-btn" aria-label="Close replay">
              <X size={17} />
            </button>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-6 sm:p-12" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
        <AnimatePresence mode="wait">
          {i === -1 && (
            <motion.div key="intro" className="fixed inset-0 grid place-items-center text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: easeOut }}>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/50">{site.batch}</p>
                <h2 className="mt-3 font-serif text-6xl italic leading-[0.95] sm:text-8xl">
                  Four years,
                  <br />
                  <span className="text-white/50">
                    {memories.length} {isRollCall ? 'faces' : 'frames'}.
                  </span>
                </h2>
              </div>
            </motion.div>
          )}
          {i === -2 && (
            <motion.div key="end" className="pointer-events-auto fixed inset-0 z-30 grid place-items-center bg-[#0b0b0a] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
              <div>
                <h2 className="font-serif text-6xl italic sm:text-8xl">See you soon.</h2>
                <p className="mt-3 text-white/50">Not goodbye. Just the end of the first chapter.</p>
                <div className="mt-8 flex justify-center gap-3">
                  <button
                    className="h-10 rounded-full bg-white px-5 text-sm font-semibold text-black"
                    onClick={() => {
                      elapsed.current = 0
                      setI(-1)
                    }}
                  >
                    Watch again
                  </button>
                  <button className="h-10 rounded-full border border-white/25 px-5 text-sm font-semibold" onClick={actions.close}>
                    Back to the wall
                  </button>
                </div>
              </div>
            </motion.div>
          )}
          {m && (
            <motion.div key={m.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.6, delay: 0.25, ease: easeOut }} className="max-w-3xl">
              <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">
                {m.kicker}
              </div>
              <h3 className="font-serif text-[44px] italic leading-[0.95] sm:text-7xl">{m.title}</h3>
              {m.caption && <p className="mt-3 max-w-xl text-[15px] text-white/70 sm:text-lg">{m.caption}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
