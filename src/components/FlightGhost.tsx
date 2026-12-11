import { motion } from 'motion/react'
import { flight, useFlight } from '../lib/transition'
import { memberById } from '../data/members'
import { Avatar } from './Avatar'

/**
 * The photo that physically travels between a card and the profile sheet.
 * Opening: lifts off with a little tilt, glides in. Closing: glides back and settles.
 *
 * The ghost is always laid out at the profile photo's size and only ever moved and scaled
 * (transform), never resized, so the flight stays on the GPU and never triggers layout.
 * Card and profile photos have almost the same aspect ratio, so the scale is near-uniform.
 */
export function FlightGhost() {
  const f = useFlight()
  if ((f.phase !== 'opening' && f.phase !== 'closing') || !f.from || !f.to || !f.id) return null
  const m = memberById.get(f.id)
  if (!m) return null
  const opening = f.phase === 'opening'
  const big = f.to // the profile photo (f.from is the card's photo in both directions)
  const a = opening ? f.from : f.to
  const b = opening ? f.to : f.from
  const at = (r: typeof a) => ({ x: r.left, y: r.top, scaleX: r.width / big.width, scaleY: r.height / big.height })

  return (
    <motion.div
      key={f.nonce}
      className="flight-ghost pointer-events-none fixed left-0 top-0 z-[65] overflow-hidden"
      style={{ width: big.width, height: big.height, originX: 0, originY: 0 }}
      initial={{ ...at(a), rotate: 0 }}
      animate={{ ...at(b), rotate: opening ? [0, -4, 0] : [0, 3, 0] }}
      transition={
        opening
          ? { type: 'spring', stiffness: 210, damping: 26, mass: 1, rotate: { duration: 0.6, ease: 'easeInOut' } }
          : { type: 'spring', stiffness: 260, damping: 30, mass: 0.9, rotate: { duration: 0.5, ease: 'easeInOut' } }
      }
      onAnimationComplete={() => (opening ? flight.landed() : flight.done())}
    >
      <div className="photo h-full w-full">
        <Avatar member={m} develop={false} />
      </div>
    </motion.div>
  )
}
