import { useId, useLayoutEffect, useState, type RefObject } from 'react'
import { motion } from 'motion/react'
import { Baby, RotateCcw } from 'lucide-react'
import type { Member } from '../data/types'
import { childhoodFocus, DEFAULT_FOCUS } from '../data/childhood'
import { firstName } from '../lib/util'
import { Avatar } from './Avatar'
import { mascot } from '../lib/mascot'
import { confettiFrom } from '../lib/confetti'
import { flight, useFlight } from '../lib/transition'

/** Frame is drawn in a 100 × 114 coordinate space (same ratio as every portrait). */
const FW = 100
const FH = 114
const HEAD_IN_FRAME = 40 // target head width in frame units
const FACE_Y = 66 // where the face centre should sit (lower → room for the cap)
/** never zoom in more than this (photo width in frame units): tiny faces in wide shots would turn blurry */
const MAX_W = 260

/**
 * Profile photo that flips over, on tap, to the person's childhood photo,
 * now wearing a graduation cap.
 */
export function FlipPortrait({ member, photoRef }: { member: Member; photoRef?: RefObject<HTMLDivElement> }) {
  const [flipped, setFlipped] = useState(false)
  const kid = member.childhood
  const name = member.nickname ?? firstName(member.name)
  // while the photo is flying in/out from a card, the real one waits invisibly underneath
  const f = useFlight()
  const inFlight = f.id === member.id && (f.phase === 'opening' || f.phase === 'closing')
  useLayoutEffect(() => {
    if (photoRef?.current) flight.target(member.id, photoRef.current)
  }, [member.id, photoRef])
  const hide = { visibility: inFlight ? ('hidden' as const) : undefined }

  if (!kid) {
    return (
      <div className="frame p-1.5">
        <div ref={photoRef} className="photo aspect-[100/114]" style={hide}>
          <Avatar member={member} full />
        </div>
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={(e) => {
          const el = e.currentTarget
          if (!flipped) {
            setTimeout(() => {
              confettiFrom(el, { count: 34, spread: 0.7 })
              mascot.say('kid')
            }, 650)
          }
          setFlipped((f) => !f)
        }}
        className="relative block w-full [perspective:1200px]"
        aria-label={flipped ? `Show ${name} now` : `Show ${name} as a kid`}
        aria-pressed={flipped}
        data-cursor={flipped ? 'flip back' : 'flip me'}
      >
        <motion.div
          className="relative w-full [transform-style:preserve-3d]"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 140, damping: 20, mass: 1 }}
        >
          {/* front: now */}
          <div className="frame p-1.5 [backface-visibility:hidden]">
            <div ref={photoRef} className="photo aspect-[100/114]" style={hide}>
              <Avatar member={member} full />
            </div>
          </div>
          {/* back: then, with a cap */}
          <div className="frame absolute inset-0 p-1.5 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <ChildhoodWithCap member={member} show={flipped} />
          </div>
        </motion.div>
      </button>
      <div className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-ink-faint sm:justify-start">
        {flipped ? <RotateCcw size={13} /> : <Baby size={14} />}
        {flipped ? 'Tap to go back' : `Tap to see little ${name}`}
      </div>
    </div>
  )
}

function ChildhoodWithCap({ member, show }: { member: Member; show: boolean }) {
  const clip = useId()
  const kid = member.childhood!
  const f = (member.regd && childhoodFocus[member.regd]) || DEFAULT_FOCUS

  // scale the photo so the head is a consistent size, then make sure it still covers the frame
  let w = Math.min(HEAD_IN_FRAME / f.head, MAX_W)
  let h = w / kid.aspect
  const cover = Math.max(1, FW / w, FH / h)
  w *= cover
  h *= cover
  const x = Math.min(0, Math.max(FW - w, FW / 2 - f.cx * w))
  const y = Math.min(0, Math.max(FH - h, FACE_Y - f.cy * h))

  // where the head actually ended up
  const fx = x + f.cx * w
  const fy = y + f.cy * h
  const headW = f.head * w
  const hairTop = f.top != null ? y + f.top * h : fy - (headW * 1.25) / 2

  // cap sits on the crown; it may poke out above the frame, which reads nicely
  const capW = headW * 1.45
  const k = capW / 100
  const capX = fx - capW / 2
  const capY = hairTop + headW * 0.38 - 46 * k

  return (
    <svg viewBox={`0 0 ${FW} ${FH}`} className="block h-auto w-full overflow-visible" role="img" aria-label={`${member.name} as a kid, in a graduation cap`}>
      <defs>
        <clipPath id={clip}>
          <rect width={FW} height={FH} rx="1.5" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width={FW} height={FH} fill="var(--paper-2)" />
        <image href={kid.src} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />
      </g>
      <motion.g
        initial={false}
        animate={show ? { y: 0, opacity: 1 } : { y: -18, opacity: 0 }}
        transition={show ? { type: 'spring', stiffness: 260, damping: 16, delay: 0.38 } : { duration: 0.15 }}
      >
        <g transform={`translate(${capX} ${capY}) scale(${k}) rotate(${f.tilt ?? 0} 50 30)`}>
          <GradCap />
        </g>
      </motion.g>
    </svg>
  )
}

/** Mortarboard in a 100 × 64 box; the band's lower edge is at y≈46. */
function GradCap() {
  return (
    <g>
      {/* soft shadow on the head */}
      <ellipse cx="50" cy="45" rx="22" ry="2.6" fill="#000" opacity=".14" />
      {/* skull cap */}
      <path d="M23 22 L23 40 Q50 51 77 40 L77 22 Z" fill="#141413" />
      <path d="M23 36 Q50 47 77 36" stroke="#2b2a28" strokeWidth="1.2" fill="none" />
      {/* board */}
      <path d="M50 4 L98 18 L50 32 L2 18 Z" fill="#1f1e1c" />
      <path d="M50 4 L98 18 L50 32 L2 18 Z" fill="none" stroke="#34322f" strokeWidth=".8" />
      <path d="M2 18 L50 32 L98 18 L98 20.5 L50 34.5 L2 20.5 Z" fill="#0d0d0c" />
      {/* tassel */}
      <circle cx="50" cy="18" r="2.2" fill="#E0B44C" />
      <path d="M50 18 Q70 19 85 23 L86 41" stroke="#E0B44C" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M83.4 40 L88.6 40 L89.6 52 L82.4 52 Z" fill="#E0B44C" />
      <path d="M84.5 44 V52 M86 44 V52 M87.5 44 V52" stroke="#b98d2c" strokeWidth=".6" />
    </g>
  )
}
