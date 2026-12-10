import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { LocateFixed, Share2 } from 'lucide-react'
import { actions } from '../lib/store'
import { memberById } from '../data/members'
import { FlipPortrait } from './FlipPortrait'
import { Sheet } from './Sheet'
import { firstName } from '../lib/util'
import { share } from '../lib/share'
import { easeOut } from '../lib/motion'
import { flight } from '../lib/transition'

export function PersonSheet({ id }: { id: string }) {
  const p = memberById.get(id)
  const photoRef = useRef<HTMLDivElement>(null)
  // opened from a card? then the photo flies in and the panel just fades around it
  const [morph] = useState(() => flight.state.id === id && flight.state.phase === 'opening')
  if (!p) return null
  const name = p.nickname ?? firstName(p.name)

  const close = () => {
    flight.close(p.id, photoRef.current) // fly back into the card if we came from one
    actions.close()
  }

  const rise = (i: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.55, ease: easeOut, delay: (morph ? 0.22 : 0.08) + i * 0.06 } },
    exit: { opacity: 0, y: 6, transition: { duration: 0.12 } },
  })

  return (
    <Sheet onClose={close} label={p.name} className="max-w-2xl" morph={morph}>
      <div className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[20px] border-t-[1.5px] border-[color:var(--edge)] bg-card sm:rounded-[20px] sm:border-[1.5px] sm:shadow-[6px_6px_0_var(--hard)]">
        <div className="relative grid gap-6 p-6 pt-9 sm:grid-cols-[220px_1fr] sm:p-8">
          <div className="mx-auto w-[200px] sm:mx-0 sm:w-[220px]">
            <FlipPortrait member={p} photoRef={photoRef} />
          </div>
          <div className="flex flex-col justify-center text-center sm:text-left">
            <motion.p {...rise(0)} className="eyebrow">
              {p.regd ?? 'Yearbook'}
            </motion.p>
            <motion.h2 {...rise(1)} className="font-serif text-[40px] italic leading-none sm:text-5xl">
              {p.name}
            </motion.h2>
            <motion.p {...rise(2)} className="mt-3 text-[15px] text-ink-soft">
              Goes by <span className="marker">{name}</span>
            </motion.p>
            <motion.div {...rise(3)} className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
              <button
                className="btn-ghost"
                onClick={() => {
                  flight.close(p.id, null) // the wall is about to fly somewhere else; just drop back
                  actions.flyTo(p.id)
                }}
              >
                <LocateFixed size={15} /> Find on wall
              </button>
              <button className="btn-ghost" onClick={() => share(`#/person/${p.id}`, p.name)}>
                <Share2 size={15} /> Share
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
