import { motion } from 'motion/react'
import { flight, useFlight } from '../lib/transition'
import { memberById } from '../data/members'
import { Avatar } from './Avatar'

/**
 * The photo that physically travels between a card and the profile sheet.
 * Opening: lifts off with a little tilt, glides in. Closing: glides back and settles.
 */
export function FlightGhost() {
  const f = useFlight()
  if ((f.phase !== 'opening' && f.phase !== 'closing') || !f.from || !f.to || !f.id) return null
  const m = memberById.get(f.id)
  if (!m) return null
  const opening = f.phase === 'opening'
  const a = opening ? f.from : f.to
  const b = opening ? f.to : f.from

  return (
    <motion.div
      key={f.nonce}
      className="flight-ghost pointer-events-none fixed left-0 top-0 z-[65] overflow-hidden"
      initial={{ x: a.left, y: a.top, width: a.width, height: a.height, rotate: 0 }}
      animate={{ x: b.left, y: b.top, width: b.width, height: b.height, rotate: opening ? [0, -4, 0] : [0, 3, 0] }}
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
