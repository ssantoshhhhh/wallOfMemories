import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { members } from '../data/members'
import { site } from '../data/config'
import { music } from '../lib/music'

/** Opening sequence: four film frames (one per year) develop from negative to colour. */
export function Intro({ onDone }: { onDone: () => void }) {
  const frames = useMemo(() => {
    const withPhoto = members.filter((m) => m.thumb)
    const pick = [...withPhoto].sort(() => Math.random() - 0.5).slice(0, 4)
    return pick.map((m) => ({ image: m.thumb!, name: m.name }))
  }, [])
  const [dev, setDev] = useState(0)
  const [withMusic, setWithMusic] = useState(true)
  const ready = dev >= 4

  useEffect(() => {
    frames.forEach((f) => (new Image().src = f.image))
    const id = setInterval(() => setDev((d) => (d >= 4 ? d : d + 1)), 520)
    return () => clearInterval(id)
  }, [frames])

  const enter = () => {
    if (withMusic) music.play()
    onDone()
  }

  return (
    <motion.div className="intro fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-4" exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <button onClick={onDone} className="absolute right-5 top-5 text-sm font-medium text-ink opacity-60 hover:opacity-100">
        Skip →
      </button>

      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 font-mono text-[11px] uppercase tracking-[0.3em] text-ink opacity-60">
        {site.college} · {site.batch}
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="filmstrip">
        <div className="sprockets" />
        <div className="flex gap-2 px-3 sm:gap-3">
          {frames.map((f, i) => (
            <div key={i} className="relative">
              <div className={`film-frame ${dev > i ? 'is-developed' : ''}`}>
                <img src={f.image} alt="" className="h-full w-full object-cover object-[50%_28%]" />
              </div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-white/40">{String(i + 1).padStart(2, '0')}A</div>
            </div>
          ))}
        </div>
        <div className="sprockets" />
      </motion.div>

      <div className="mt-10 h-40 text-center">
        {!ready ? (
          <motion.div key="dev" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-ink">
            <p className="font-serif text-3xl italic">Developing {Math.min(dev + 1, 4)} of 4</p>
            <div className="mx-auto mt-4 h-[2px] w-40 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full origin-left rounded-full bg-ink transition-transform duration-500 ease-out" style={{ transform: `scaleX(${dev / 4})` }} />
            </div>
          </motion.div>
        ) : (
          <motion.div key="ready" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="text-ink">
            <h1 className="font-serif text-6xl italic leading-none sm:text-7xl">{site.name}</h1>
            <p className="mt-2 opacity-70">{site.tagline}</p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <button onClick={enter} className="btn-primary h-11 px-6" autoFocus>
                Step inside
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-sm opacity-70">
                <input type="checkbox" checked={withMusic} onChange={(e) => setWithMusic(e.target.checked)} className="accent-[var(--ink)]" />
                with music
              </label>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}
