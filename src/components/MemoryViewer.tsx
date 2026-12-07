import { useCallback, useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Download, MapPin, Share2, Trash2, LocateFixed } from 'lucide-react'
import { actions, REACTIONS, selectMemories, useStore } from '../lib/store'
import { memberById } from '../data/members'
import { firstName, formatDate } from '../lib/util'
import { easeOut } from '../lib/motion'
import { Avatar } from './Avatar'
import { Sheet } from './Sheet'
import { Signatures } from './Signatures'
import { share } from '../lib/share'

export function MemoryViewer({ id, list }: { id: string; list?: string[] }) {
  const memories = useStore(selectMemories)
  const mine = useStore((s) => s.mine[id]) ?? []
  const ids = useMemo(() => list ?? memories.map((m) => m.id), [list, memories])
  const m = memories.find((x) => x.id === id)
  const idx = ids.indexOf(id)
  const dir = useRef(0)

  const go = useCallback(
    (d: number) => {
      if (ids.length < 2) return
      dir.current = d
      const next = ids[(idx + d + ids.length) % ids.length]
      actions.open({ kind: 'memory', id: next, list })
    },
    [ids, idx, list],
  )

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [go])

  // preload neighbours so swiping feels instant
  useEffect(() => {
    ;[-1, 1].forEach((d) => {
      const n = memories.find((x) => x.id === ids[(idx + d + ids.length) % ids.length])
      if (n) new Image().src = n.image
    })
  }, [idx, ids, memories])

  if (!m) return null

  return (
    <Sheet onClose={actions.close} label={m.title} dark className="max-w-6xl">
      <div className="flex max-h-[94dvh] flex-col overflow-hidden rounded-t-[20px] bg-card sm:max-h-[90dvh] sm:rounded-[20px] lg:grid lg:grid-cols-[1fr_380px]">
        <div className="relative flex h-[46dvh] shrink-0 items-center justify-center overflow-hidden bg-[#0e0e0d] lg:h-auto lg:min-h-[80dvh]">
          <AnimatePresence initial={false} custom={dir.current} mode="popLayout">
            <motion.img
              key={m.id}
              src={m.image}
              alt={m.title}
              decoding="async"
              draggable={false}
              custom={dir.current}
              variants={{
                enter: (d: number) => ({ x: d * 60, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d * -60, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: easeOut }}
              drag={ids.length > 1 ? 'x' : false}
              dragSnapToOrigin
              dragElastic={0.5}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -400) go(1)
                else if (info.offset.x > 70 || info.velocity.x > 400) go(-1)
              }}
              className="max-h-full w-full touch-pan-y select-none object-contain will-change-transform"
            />
          </AnimatePresence>
          {ids.length > 1 && (
            <>
              <button onClick={() => go(-1)} className="viewer-nav left-3 !hidden sm:!grid" aria-label="Previous">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => go(1)} className="viewer-nav right-3 !hidden sm:!grid" aria-label="Next">
                <ChevronRight size={20} />
              </button>
            </>
          )}
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2.5 py-1 font-mono text-[10px] text-white/80">
            {idx + 1} / {ids.length}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7">
          <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">
            {m.tag}
          </div>
          <h2 className="pr-10 font-serif text-[34px] italic leading-[1.02]">{m.title}</h2>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-ink-faint">
            <span>{formatDate(m.date)}</span>
            {m.place && (
              <span className="flex items-center gap-1">
                <MapPin size={12} /> {m.place}
              </span>
            )}
          </div>
          {m.caption && <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{m.caption}</p>}

          {m.people.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-[12px] font-medium text-ink-faint">In this photo</div>
              <div className="flex flex-wrap gap-1.5">
                {m.people.map((pid) => {
                  const p = memberById.get(pid)
                  if (!p) return null
                  return (
                    <button key={pid} onClick={() => actions.open({ kind: 'person', id: pid })} className="person-chip">
                      <span className="block h-6 w-6 overflow-hidden rounded-full">
                        <Avatar member={p} />
                      </span>
                      {p.nickname ?? firstName(p.name)}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-1.5">
            {REACTIONS.map((r) => {
              const on = mine.includes(r)
              return (
                <button key={r} onClick={() => actions.react(m.id, r)} className={`reaction ${on ? 'is-on' : ''}`} aria-pressed={on}>
                  <span key={on ? 'on' : 'off'} className={on ? 'reaction-pop' : ''}>
                    {r}
                  </span>
                  {on && <span className="font-mono text-xs tabular-nums">1</span>}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => share(`#/memory/${m.id}`, m.title)}>
              <Share2 size={14} /> Share
            </button>
            <a className="btn-ghost" href={m.image} download={`${m.title}.jpg`} target="_blank" rel="noreferrer">
              <Download size={14} /> Save
            </a>
            <button className="btn-ghost" onClick={() => actions.flyTo(m.id)}>
              <LocateFixed size={14} /> Find on wall
            </button>
            {m.local && (
              <button
                className="btn-ghost !text-red-600"
                onClick={() => {
                  actions.removeMemory(m.id)
                  actions.close()
                  actions.toast('Memory unpinned')
                }}
              >
                <Trash2 size={14} /> Unpin
              </button>
            )}
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <Signatures target={`memory:${m.id}`} title="Comments" prompt="Write what you remember about this day…" />
          </div>
        </div>
      </div>
    </Sheet>
  )
}
