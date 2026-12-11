import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'motion/react'
import { mascot, useMascot, type Gesture } from '../lib/mascot'
import { actions, getState, useStore } from '../lib/store'
import { confettiFrom } from '../lib/confetti'
import { useIsMobile } from '../lib/motion'

const INK = '#1a1917'
/** outline/limbs adapt to the theme so Snap reads on dark backgrounds too */
const LINE = 'var(--snap-line)'
const BODY = '#fffdf8'
const IDLE_MS = 35_000
const SLEEP_MS = 80_000

/**
 * Snap — a tiny instant camera that lives in the corner, watches your cursor,
 * comments on what you do, naps when you're idle, and stacks the wall when tapped.
 */
export function Mascot() {
  const { text, gesture, nonce, sleeping } = useMascot()
  const view = useStore((s) => s.view)
  const modal = useStore((s) => s.modal)
  const reduce = useReducedMotion()
  const mobile = useIsMobile()
  const body = useAnimationControls()
  const arm = useAnimationControls()
  const rootRef = useRef<HTMLButtonElement>(null)
  const eyesRef = useRef<SVGGElement>(null)
  const [bubble, setBubble] = useState<string[] | null>(null)
  const [blink, setBlink] = useState(false)
  const [wink, setWink] = useState(false)
  const [flash, setFlash] = useState(false)
  const [prints, setPrints] = useState(0)

  /* ── say something ── */
  useEffect(() => {
    if (!text) {
      setBubble(null)
      return
    }
    setBubble(text)
    play(gesture)
    if (sleeping) return
    const t = setTimeout(() => setBubble(null), 2800 + text.join(' ').length * 45)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce])

  const play = (g: Gesture | null) => {
    if (reduce || !g) return
    switch (g) {
      case 'happy':
        body.start({ y: [0, -12, 0, -4, 0], scaleY: [1, 1.05, 0.93, 1.02, 1], transition: { duration: 0.75, ease: 'easeOut' } })
        break
      case 'celebrate':
        body.start({ y: [0, -26, 0], rotate: [0, 360, 360], transition: { duration: 0.85, ease: [0.3, 0.7, 0.4, 1] } }).then(() => body.set({ rotate: 0 }))
        setTimeout(() => confettiFrom(rootRef.current, { count: 40, spread: 0.8 }), 350)
        break
      case 'curious':
        body.start({ rotate: [0, -12, -12, 0], transition: { duration: 1.4, times: [0, 0.2, 0.8, 1] } })
        break
      case 'wake':
        body.start({ x: [0, -4, 4, -3, 3, 0], transition: { duration: 0.45 } })
        break
      case 'flash':
        body.start({ y: [0, -6, 0], transition: { duration: 0.35 } })
        doFlash()
        break
      case 'wave':
        arm.start({ rotate: [0, -50, 5, -50, 5, 0], transition: { duration: 1.3 } })
        break
      case 'point':
        arm.start({ rotate: [0, -80, -80, 0], transition: { duration: 1.6, times: [0, 0.15, 0.85, 1] } })
        break
      case 'wink':
        setWink(true)
        setTimeout(() => setWink(false), 550)
        break
    }
  }

  const doFlash = () => {
    setFlash(true)
    setTimeout(() => setFlash(false), 380)
  }

  /* ── blink every few seconds ── */
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true)
        setTimeout(() => setBlink(false), 130)
        loop()
      }, 2500 + Math.random() * 3500)
    }
    loop()
    return () => clearTimeout(t)
  }, [])

  /* ── eyes follow the pointer (one DOM write per frame, no React) ── */
  useEffect(() => {
    let raf = 0
    let px = 0
    let py = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return // touch has no hover: don't measure on every swipe
      px = e.clientX
      py = e.clientY
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const el = rootRef.current
        const eyes = eyesRef.current
        if (!el || !eyes || mascot.sleeping) return
        const r = el.getBoundingClientRect()
        const dx = px - (r.left + r.width / 2)
        const dy = py - (r.top + r.height / 2)
        const d = Math.hypot(dx, dy) || 1
        const k = Math.min(1, d / 300)
        eyes.setAttribute('transform', `translate(${((dx / d) * 2.2 * k).toFixed(2)} ${((dy / d) * 1.8 * k).toFixed(2)})`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true, capture: true })
    return () => {
      window.removeEventListener('pointermove', onMove, true)
      cancelAnimationFrame(raf)
    }
  }, [])

  /* ── idle → nudge → nap; any activity wakes Snap up ── */
  useEffect(() => {
    let last = Date.now()
    let nudged = false
    const active = () => {
      last = Date.now()
      nudged = false
      mascot.wakeIfSleeping()
    }
    const tick = setInterval(() => {
      const idle = Date.now() - last
      if (getState().modal?.kind === 'replay') return
      if (idle > SLEEP_MS && !mascot.sleeping) mascot.say('sleep')
      else if (idle > IDLE_MS && !nudged) {
        nudged = true
        mascot.say('idle')
      }
    }, 4000)
    const evs = ['pointerdown', 'keydown', 'wheel'] as const
    evs.forEach((e) => window.addEventListener(e, active, { passive: true, capture: true }))
    return () => {
      clearInterval(tick)
      evs.forEach((e) => window.removeEventListener(e, active, true))
    }
  }, [])

  /* ── hello / welcome back ── */
  useEffect(() => {
    let visits = 0
    try {
      visits = Number(localStorage.getItem('ml-visits') ?? 0)
      localStorage.setItem('ml-visits', String(visits + 1))
    } catch {
      /* ignore */
    }
    const t = setTimeout(() => mascot.say(visits ? 'welcomeBack' : 'welcome'), 900)
    return () => clearTimeout(t)
  }, [])

  /* ── react to navigation ── */
  const prevView = useRef(view)
  useEffect(() => {
    if (prevView.current !== view) mascot.say(`view:${view}`)
    prevView.current = view
  }, [view])
  const prevModal = useRef(modal?.kind)
  useEffect(() => {
    if (prevModal.current === 'person' && !modal && Math.random() < 0.6) mascot.say('memberClosed')
    prevModal.current = modal?.kind
  }, [modal])

  const onTap = () => {
    if (getState().view === 'wall') {
      const wasStacked = getState().stacked
      actions.toggleStack()
      mascot.say(wasStacked ? 'spread' : 'stacked')
    } else {
      mascot.say('tap')
    }
    setPrints((n) => n + 1)
  }

  if (modal?.kind === 'replay') return null
  // on phones the yearbook is a dense grid: Snap would sit on top of faces and names
  if (mobile && view !== 'wall') return null
  const eyeScale = blink || sleeping ? 0.12 : 1

  return (
    <>
      {flash && <div className="lens-flash pointer-events-none fixed inset-0 z-[110] bg-white" />}
      <div className="fixed bottom-[76px] left-3 z-[45] sm:bottom-6 sm:left-6" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        <AnimatePresence>
          {bubble && (
            <motion.div
              key={bubble.join('|')}
              initial={{ opacity: 0, scale: 0.6, x: -8, y: 6 }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 26 }}
              style={{ originX: 0, originY: 1 }}
              className="snap-bubble pointer-events-none absolute bottom-[46px] left-[58px] w-max max-w-[190px]"
              aria-live="polite"
            >
              <Typed lines={bubble} instant={!!reduce} />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          ref={rootRef}
          type="button"
          onClick={onTap}
          animate={body}
          whileTap={{ scale: 0.9 }}
          className="relative block h-[64px] w-[64px] touch-manipulation"
          aria-label="Snap, the mascot. Tap me."
          data-cursor="poke"
          title="Tap me"
        >
          {/* bob only while talking: a forever-running animation keeps the GPU redrawing every frame */}
          <div className={bubble && !sleeping && !reduce ? 'snap-bob' : ''}>
            <svg viewBox="0 0 80 80" width="64" height="64" overflow="visible" aria-hidden>
              <ellipse cx="40" cy="74" rx="19" ry="3" fill="#000" opacity=".13" />

              {/* a fresh print slides out of the slot */}
              <AnimatePresence>
                {prints > 0 && (
                  <motion.g
                    key={prints}
                    initial={{ y: -14, opacity: 1 }}
                    animate={{ y: [-14, 8, 8], opacity: [1, 1, 0] }}
                    transition={{ duration: 1.6, times: [0, 0.35, 1] }}
                  >
                    <rect x="29" y="56" width="22" height="20" rx="1.5" fill="#fff" stroke={INK} strokeWidth="1" />
                    <rect x="31.5" y="58.5" width="17" height="12" fill="#f2b544" />
                    <circle cx="40" cy="64" r="3" fill="#df5530" />
                  </motion.g>
                )}
              </AnimatePresence>

              {/* feet */}
              <rect x="23" y="60" width="10" height="7" rx="3.5" fill={LINE} />
              <rect x="47" y="60" width="10" height="7" rx="3.5" fill={LINE} />

              {/* arms */}
              <path d="M13 45 Q5 49 6 57" stroke={LINE} strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <motion.g animate={arm} style={{ originX: 0, originY: 0 }}>
                <path d="M67 45 Q75 49 74 57" stroke={LINE} strokeWidth="3.2" strokeLinecap="round" fill="none" />
              </motion.g>

              {/* body */}
              <rect x="18" y="16" width="14" height="10" rx="3" fill={BODY} stroke={LINE} strokeWidth="2.4" />
              <rect x="49" y="17" width="12" height="8" rx="2" fill={flash ? '#fff4b8' : '#2b2a27'} stroke={LINE} strokeWidth="2" />
              {flash && <circle cx="55" cy="21" r="9" fill="#fff4b8" opacity=".7" />}
              <rect x="12" y="23" width="56" height="41" rx="11" fill={BODY} stroke={LINE} strokeWidth="2.6" />
              {['#df5530', '#f2b544', '#8fae8b', '#7fa7c9'].map((c, i) => (
                <rect key={c} x={20 + i * 10} y="28" width="10" height="2.6" fill={c} />
              ))}

              {/* face */}
              <circle cx="23.5" cy="46" r="3" fill="#f2a1a1" opacity={gesture === 'happy' || gesture === 'celebrate' ? 0.75 : 0.4} />
              <circle cx="56.5" cy="46" r="3" fill="#f2a1a1" opacity={gesture === 'happy' || gesture === 'celebrate' ? 0.75 : 0.4} />
              <g ref={eyesRef} style={{ transition: 'transform .12s' }}>
                <Eye cx={31} scale={eyeScale} />
                <Eye cx={49} scale={wink ? 0.12 : eyeScale} />
              </g>
              <circle cx="40" cy="52" r="8.2" fill={INK} />
              <circle cx="40" cy="52" r="4.6" fill="#3b3a36" />
              <circle cx="37.6" cy="49.6" r="1.6" fill="#fff" opacity=".9" />

              {sleeping && (
                <g className="snap-zzz" fill={LINE} fontFamily="var(--font-hand)" fontSize="11">
                  <text x="64" y="16">z</text>
                  <text x="71" y="8" fontSize="14">
                    z
                  </text>
                </g>
              )}
            </svg>
          </div>
        </motion.button>
      </div>
    </>
  )
}

function Eye({ cx, scale }: { cx: number; scale: number }) {
  return (
    <g style={{ transform: `scaleY(${scale})`, transformOrigin: `${cx}px 39px`, transition: 'transform .08s' }}>
      <ellipse cx={cx} cy="39" rx="3.1" ry="3.6" fill={INK} />
      <circle cx={cx + 1.1} cy="37.6" r="1.1" fill="#fff" />
    </g>
  )
}

/** typewriter: owns its own counter so only the bubble text re-renders, never Snap's SVG */
function Typed({ lines, instant }: { lines: string[]; instant: boolean }) {
  const total = lines.join('').length
  const [n, setN] = useState(instant ? total : 0)
  useEffect(() => {
    if (n >= total) return
    const t = setTimeout(() => setN((k) => k + 2), 40)
    return () => clearTimeout(t)
  }, [n, total])
  let left = n
  return (
    <div className="font-hand text-[19px] leading-[1.1] text-ink">
      {lines.map((l, i) => {
        const shown = l.slice(0, Math.max(0, left))
        left -= l.length
        return (
          <div key={i} className="whitespace-nowrap">
            {shown}
            <span className="invisible">{l.slice(shown.length)}</span>
          </div>
        )
      })}
    </div>
  )
}
