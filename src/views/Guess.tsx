import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, RotateCcw, X } from 'lucide-react'
import { members } from '../data/members'
import type { Member } from '../data/types'
import { childhoodFocus, DEFAULT_FOCUS } from '../data/childhood'
import { Avatar } from '../components/Avatar'
import { RevealImg, revealSoon } from '../components/RevealImg'
import { firstName } from '../lib/util'
import { confettiFrom } from '../lib/confetti'
import { mascot } from '../lib/mascot'

/**
 * "Who's that kid?": every childhood photo in a shuffled grid.
 * Tap one → it grows into a big card. Tap the big card → it flips over to the person today.
 * Guessed kids keep their name in the grid (remembered for this browser session).
 */
const KEY = 'ml-guessed'
const kids = members.filter((m) => m.childhood)

function loadGuessed(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}
function saveGuessed(s: Set<string>) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...s]))
  } catch {
    /* private mode: progress just isn't remembered */
  }
}

/** a stable shuffle for this session, so the grid doesn't reorder every visit */
function shuffled(): Member[] {
  let seed = 0
  try {
    seed = Number(sessionStorage.getItem('ml-guess-seed'))
    if (!seed) {
      seed = Math.floor(Math.random() * 1e9) + 1
      sessionStorage.setItem('ml-guess-seed', String(seed))
    }
  } catch {
    seed = 20270
  }
  const a = [...kids]
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647
    const j = seed % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** crop the childhood photo around the child's face */
const facePos = (m: Member) => {
  const f = (m.regd && childhoodFocus[m.regd]) || DEFAULT_FOCUS
  return `${Math.round(f.cx * 100)}% ${Math.round(Math.min(1, f.cy) * 100)}%`
}
const nick = (m: Member) => m.nickname ?? firstName(m.name)

/** `from` is the tapped tile's rect, or null to simply fade/scale in at the centre */
type Open = { id: string; from: DOMRect | null }

export function Guess() {
  // the grid's photos focus in as the page opens (read during the first render, so it's set first)
  useState(() => revealSoon(700, 200))
  const order = useMemo(shuffled, [])
  const [guessed, setGuessed] = useState(loadGuessed)
  const [open, setOpen] = useState<Open | null>(null)

  const reveal = useCallback((id: string) => {
    setGuessed((g) => {
      if (g.has(id)) return g
      const n = new Set(g).add(id)
      saveGuessed(n)
      return n
    })
  }, [])

  const reset = () => {
    const n = new Set<string>()
    saveGuessed(n)
    setGuessed(n)
  }

  const openCard = (id: string, el: HTMLElement) => setOpen({ id, from: el.getBoundingClientRect() })
  const next = () => {
    if (!open) return
    const i = order.findIndex((m) => m.id === open.id)
    const rest = [...order.slice(i + 1), ...order.slice(0, i)]
    const n = rest.find((m) => !guessed.has(m.id)) ?? rest[0]
    const r = document.querySelector(`[data-guess="${n.id}"] .frame`)?.getBoundingClientRect()
    // only grow out of the tile if it's on screen; otherwise just appear in the middle
    const visible = r && r.bottom > 0 && r.top < innerHeight
    setOpen({ id: n.id, from: visible ? r : null })
  }

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-[1400px] px-4 pb-36 pt-12 sm:px-8 sm:pb-32 sm:pt-16">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Guess who</p>
            <h2 className="font-serif text-[44px] italic leading-none sm:text-6xl">
              Who's that <span className="marker">kid</span>?
            </h2>
            <p className="mt-3 text-[15px] text-ink-soft">Tap a photo to look closer, tap again to find out.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="chip px-4 py-2 text-[13px] tabular-nums">
              <b className="font-semibold text-ink">{guessed.size}</b> of {kids.length} found
            </span>
            {guessed.size > 0 && (
              <button className="btn-ghost" onClick={reset} title="Hide everyone again">
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {order.map((m, i) => {
            const known = guessed.has(m.id)
            return (
              <button
                key={m.id}
                data-guess={m.id}
                data-cursor={known ? nick(m) : 'guess'}
                onClick={(e) => openCard(m.id, e.currentTarget.querySelector('.frame') as HTMLElement)}
                className={`rise lift cv-auto text-left ${open?.id === m.id ? 'invisible' : ''}`}
                style={{ animationDelay: `${Math.min(i, 18) * 25}ms` }}
                aria-label={known ? `${m.name} as a kid` : 'Who is this? Tap to look closer'}
              >
                <div className="lift-frame">
                  <div className="frame p-1.5">
                    <div className="photo aspect-[100/114]">
                      <RevealImg src={m.childhood!.thumb} alt="" className="h-full w-full object-cover" position={facePos(m)} />
                    </div>
                  </div>
                </div>
                <div className="mt-3 px-0.5">
                  {known ? (
                    <>
                      <div className="font-serif text-[20px] italic leading-none">{nick(m)}</div>
                      <div className="mt-1 truncate text-[12px] text-ink-soft">{m.name}</div>
                    </>
                  ) : (
                    <div className="font-serif text-[20px] italic leading-none text-ink-faint">Who's this?</div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* portalled to <body> so it sits above the dock and everything else */}
      {createPortal(
        <AnimatePresence>
          {open && <BigCard key={open.id} open={open} known={guessed.has(open.id)} onReveal={reveal} onClose={() => setOpen(null)} onNext={next} />}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  )
}

/** The enlarged card: grows out of the grid tile, flips to reveal the person. Transform-only motion. */
function BigCard({ open, known, onReveal, onClose, onNext }: { open: Open; known: boolean; onReveal: (id: string) => void; onClose: () => void; onNext: () => void }) {
  const m = members.find((x) => x.id === open.id)!
  const [flipped, setFlipped] = useState(false)
  const cardRef = useRef<HTMLButtonElement>(null)
  // where the big card sits, so it can start exactly on top of the tapped tile
  const [start, setStart] = useState<{ x: number; y: number; s: number } | null>(null)

  // measured before the first paint, so the card never flashes at the wrong place
  useLayoutEffect(() => {
    const r = cardRef.current?.getBoundingClientRect()
    if (!r) return
    const f = open.from
    setStart(f ? { x: f.left + f.width / 2 - (r.left + r.width / 2), y: f.top + f.height / 2 - (r.top + r.height / 2), s: f.width / r.width } : { x: 0, y: 24, s: 0.9 })
  }, [open])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        flip()
      } else if (e.key === 'ArrowRight' && flipped) onNext()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const flip = () => {
    if (!flipped) {
      onReveal(m.id)
      if (!known) {
        setTimeout(() => confettiFrom(cardRef.current, { count: 36, spread: 0.7 }), 420)
        if (Math.random() < 0.4) mascot.say('kid')
      }
    }
    setFlipped((f) => !f)
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-6" role="dialog" aria-modal="true" aria-label="Guess who">
      <motion.div className="absolute inset-0 bg-black/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />

      <button className="sheet-close !fixed" style={{ top: 'max(12px, env(safe-area-inset-top))' }} onClick={onClose} aria-label="Close">
        <X size={17} />
      </button>

      <motion.button
        ref={cardRef}
        type="button"
        onClick={flip}
        data-cursor={flipped ? 'flip back' : 'reveal'}
        className="relative w-[min(78vw,340px)] [perspective:1400px] sm:w-[360px]"
        style={{ visibility: start ? 'visible' : 'hidden' }}
        initial={false}
        animate={start ? { x: [start.x, 0], y: [start.y, 0], scale: [start.s, 1] } : undefined}
        exit={start ? { x: start.x, y: start.y, scale: start.s, opacity: [1, 1, 0], transition: { duration: 0.32, ease: [0.4, 0, 0.2, 1] } } : { opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        aria-label={flipped ? `${m.name}. Tap to flip back` : 'Tap to reveal who this is'}
      >
        <motion.div className="relative [transform-style:preserve-3d]" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: 'spring', stiffness: 150, damping: 20 }}>
          {/* front: the kid */}
          <div className="frame p-2 [backface-visibility:hidden]">
            <div className="photo aspect-[100/114]">
              <img src={m.childhood!.src} alt="A classmate as a kid" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: facePos(m) }} />
            </div>
          </div>
          {/* back: today */}
          <div className="frame absolute inset-0 p-2 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="photo aspect-[100/114]">
              <Avatar member={m} full develop={false} />
            </div>
          </div>
        </motion.div>
      </motion.button>

      {/* caption under the card */}
      <div className="relative mt-6 flex min-h-[92px] flex-col items-center text-center text-white">
        <AnimatePresence mode="wait" initial={false}>
          {flipped ? (
            <motion.div key="who" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.25 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="flex flex-col items-center">
              <div className="font-serif text-[40px] italic leading-none">{nick(m)}</div>
              <div className="mt-1.5 text-[13px] text-white/75">{m.name}</div>
              <button onClick={onNext} className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full border-[1.5px] border-white/80 px-4 text-[13px] font-semibold">
                Next kid <ArrowRight size={15} />
              </button>
            </motion.div>
          ) : (
            <motion.p key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="font-serif text-[26px] italic text-white/90">
              Who's this? <span className="font-sans text-[13px] not-italic text-white/65">· tap to reveal</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
