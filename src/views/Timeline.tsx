import { useMemo } from 'react'
import { motion } from 'motion/react'
import { actions, selectMemories, useStore } from '../lib/store'
import type { Memory } from '../data/types'
import { monthYear, parseDate } from '../lib/util'
import { easeOut } from '../lib/motion'
import { thumb } from '../lib/img'

export function Timeline() {
  const memories = useStore(selectMemories)
  const groups = useMemo(() => {
    const by = new Map<number, Memory[]>()
    memories.forEach((m) => {
      const y = parseDate(m.date).getFullYear()
      by.set(y, [...(by.get(y) ?? []), m])
    })
    return [...by.entries()].sort((a, b) => a[0] - b[0])
  }, [memories])
  const ids = memories.map((m) => m.id)
  let side = 0

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-5xl px-4 pb-40 pt-24 sm:px-8">
        <header className="mb-16 text-center">
          <p className="eyebrow">Timeline</p>
          <h2 className="font-serif text-[44px] italic leading-none sm:text-7xl">One story, in order</h2>
        </header>

        {memories.length === 0 ? (
          <div className="mx-auto max-w-sm py-24 text-center">
            <p className="font-serif text-3xl italic">No memories yet.</p>
            <p className="mt-2 text-[14px] text-ink-soft">Pin a photo and it lands here, in the order it happened.</p>
            <button onClick={() => actions.open({ kind: 'add' })} className="btn-primary mx-auto mt-6 h-11 px-5">
              Pin a memory
            </button>
          </div>
        ) : (
          <div className="relative">
            <div className="timeline-spine" />
            {groups.map(([year, items]) => (
              <section key={year} className="relative mb-10">
                <div className="sticky top-[74px] z-20 mb-10 flex justify-start pl-8 sm:justify-center sm:pl-0">
                  <div className="year-pill">
                    <span className="font-serif text-[22px] italic leading-none">{year}</span>
                  </div>
                </div>
                {items.map((m) => {
                  const left = side++ % 2 === 0
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 28 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                      transition={{ duration: 0.7, ease: easeOut }}
                      className={`relative mb-8 flex pl-10 sm:pl-0 ${left ? 'sm:justify-start' : 'sm:justify-end'}`}
                    >
                      <span className="timeline-dot" />
                      <button onClick={() => actions.open({ kind: 'memory', id: m.id, list: ids })} className="lift zoom-img w-full text-left sm:w-[calc(50%-40px)]">
                        <div className="photo rounded-[12px]" style={{ aspectRatio: Math.max(m.aspect, 1.25) }}>
                          <img src={thumb(m.image, 720)} alt={m.title} loading="lazy" decoding="async" />
                        </div>
                        <div className="px-0.5 pt-3">
                          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
                            {monthYear(m.date)}
                            {m.place ? ` · ${m.place}` : ''}
                          </div>
                          <div className="mt-1 text-[17px] font-medium leading-tight tracking-[-0.01em]">{m.title}</div>
                          {m.caption && <p className="mt-1 text-[14px] leading-snug text-ink-soft">{m.caption}</p>}
                        </div>
                      </button>
                    </motion.div>
                  )
                })}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
