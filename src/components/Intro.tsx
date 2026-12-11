import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { members } from '../data/members'
import { site } from '../data/config'
import { music } from '../lib/music'
import { firstName } from '../lib/util'

const DEVELOP_MS = 720
const SHUFFLE_MS = 85

/**
 * Opening sequence: four film frames flick through the batch like a slot machine,
 * then each one "develops" and locks onto a face.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  const faces = useMemo(() => [...members.filter((m) => m.thumb)].sort(() => Math.random() - 0.5).slice(0, 16), [])
  const finals = faces.slice(0, 4)
  const [dev, setDev] = useState(0)
  const [tick, setTick] = useState(0)
  const [withMusic, setWithMusic] = useState(true)
  const ready = dev >= 4
  const total = members.length
  const found = Math.min(total, Math.round((total * Math.min(tick * SHUFFLE_MS, DEVELOP_MS * 4)) / (DEVELOP_MS * 4)))

  useEffect(() => {
    faces.forEach((f) => (new Image().src = f.thumb!))
    const d = setInterval(() => setDev((x) => (x >= 4 ? x : x + 1)), DEVELOP_MS)
    const t = setInterval(() => setTick((x) => x + 1), SHUFFLE_MS)
    return () => {
      clearInterval(d)
      clearInterval(t)
    }
  }, [faces])

  const enter = () => {
    if (withMusic) void music.play()
    onDone()
  }

  return (
    <motion.div className="intro fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-4" exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <button onClick={enter} className="absolute right-3 top-3 h-11 rounded-full px-4 text-sm font-medium text-ink opacity-60 hover:opacity-100" style={{ marginTop: 'env(safe-area-inset-top)' }}>
        Skip →
      </button>

      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 font-mono text-[11px] uppercase tracking-[0.3em] text-ink opacity-60">
        {site.batch}
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 24, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} className="filmstrip">
        <div className="sprockets" />
        <div className="flex gap-2 px-3 sm:gap-3">
          {[0, 1, 2, 3].map((i) => {
            const developed = dev > i
            const face = developed ? finals[i] : faces[(tick + i * 5) % faces.length]
            return (
              <div key={i} className="relative">
                <motion.div
                  className={`film-frame ${developed ? 'is-developed' : ''}`}
                  animate={developed ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                  transition={{ duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
                >
                  {face && <img src={face.thumb} alt="" className="h-full w-full object-cover object-[50%_28%]" style={{ objectPosition: face.focus }} />}
                  {developed && <span key="flash" className="lens-flash absolute inset-0 bg-white" />}
                </motion.div>
                <div className="mt-1 truncate font-mono text-[9px] uppercase tracking-wider text-white/45" style={{ maxWidth: 'min(19vw, 140px)' }}>
                  {developed ? (finals[i].nickname ?? firstName(finals[i].name)) : `${String(i + 1).padStart(2, '0')}A`}
                </div>
              </div>
            )
          })}
        </div>
        <div className="sprockets" />
      </motion.div>

      <div className="mt-10 h-44 text-center">
        {!ready ? (
          <motion.div key="dev" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-ink">
            <p className="font-serif text-3xl italic">
              Finding faces… <span className="tabular-nums">{found}</span>
            </p>
            <div className="mx-auto mt-4 h-[2px] w-40 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full origin-left rounded-full bg-ink transition-transform duration-500 ease-out" style={{ transform: `scaleX(${dev / 4})` }} />
            </div>
          </motion.div>
        ) : (
          <motion.div key="ready" initial="hidden" animate="show" className="text-ink">
            <h1 className="font-serif text-6xl italic leading-none sm:text-7xl" aria-label={site.name}>
              {site.name.split('').map((ch, k) => (
                <motion.span
                  key={k}
                  className="inline-block"
                  variants={{ hidden: { opacity: 0, y: 24, rotate: 8 }, show: { opacity: 1, y: 0, rotate: 0 } }}
                  transition={{ type: 'spring', stiffness: 380, damping: 20, delay: k * 0.035 }}
                  aria-hidden
                >
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              ))}
            </h1>
            <motion.p variants={{ hidden: { opacity: 0 }, show: { opacity: 0.7 } }} transition={{ delay: 0.45 }} className="mt-3">
              <span className="marker">{total} faces</span>, one batch.
            </motion.p>
            <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} transition={{ delay: 0.6, duration: 0.5 }} className="mt-6 flex flex-col items-center gap-3">
              <button onClick={enter} className="btn-primary h-11 px-6" autoFocus>
                Step inside
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-sm opacity-70">
                <input type="checkbox" checked={withMusic} onChange={(e) => setWithMusic(e.target.checked)} className="accent-[var(--ink)]" />
                with music
              </label>
            </motion.div>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}
