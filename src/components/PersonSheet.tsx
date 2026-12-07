import { useMemo } from 'react'
import { Cake, Feather, LocateFixed, Quote, Share2 } from 'lucide-react'
import { actions, selectMemories, selectWhispers, useStore } from '../lib/store'
import { WhisperCard } from './WhisperCard'
import { memberById } from '../data/members'
import { FlipPortrait } from './FlipPortrait'
import { Sheet } from './Sheet'
import { Signatures } from './Signatures'
import { firstName } from '../lib/util'
import { share } from '../lib/share'
import { thumb } from '../lib/img'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function PersonSheet({ id }: { id: string }) {
  const p = memberById.get(id)
  const memories = useStore(selectMemories)
  const seen = useMemo(() => memories.filter((m) => m.people.includes(id)), [memories, id])
  const allWhispers = useStore(selectWhispers)
  const whispers = useMemo(() => allWhispers.filter((w) => w.to === id), [allWhispers, id])
  if (!p) return null
  const name = p.nickname ?? firstName(p.name)

  return (
    <Sheet onClose={actions.close} label={p.name} className="max-w-4xl">
      <div className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[20px] bg-card sm:rounded-[20px]">
        <div className="relative grid gap-6 p-6 pt-9 sm:grid-cols-[200px_1fr] sm:p-8">
          <div className="mx-auto w-[190px] sm:mx-0 sm:w-[200px]">
            <FlipPortrait member={p} />
          </div>
          <div className="flex flex-col justify-center">
            <p className="eyebrow">{p.regd ?? 'Yearbook'}</p>
            <h2 className="font-serif text-[40px] italic leading-none sm:text-5xl">{p.name}</h2>
            {p.superlative && (
              <div className="mt-3 text-[14px] text-ink-soft">
                {p.superlative}
              </div>
            )}
            {p.quote && (
              <p className="mt-4 flex gap-2 font-serif text-[22px] italic leading-snug text-ink">
                <Quote size={16} className="mt-1.5 shrink-0 text-ink-faint" /> {p.quote}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {p.birthday && (
                <span className="btn-ghost pointer-events-none">
                  <Cake size={15} /> {MONTHS[Number(p.birthday.slice(0, 2)) - 1]} {Number(p.birthday.slice(3))}
                </span>
              )}
              <button className="btn-ghost" onClick={() => actions.flyTo(p.id)}>
                <LocateFixed size={15} /> Find on wall
              </button>
              <button className="btn-ghost" onClick={() => actions.open({ kind: 'whisper', to: p.id })}>
                <Feather size={15} /> Whisper anonymously
              </button>
              <button className="btn-ghost" onClick={() => share(`#/person/${p.id}`, p.name)}>
                <Share2 size={15} /> Share
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-8 border-t border-line p-6 sm:p-8 md:grid-cols-[1fr_1fr]">
          <div>
            <h3 className="mb-3 flex items-baseline justify-between text-sm font-semibold">
              Spotted in <span className="font-mono text-[11px] font-normal text-ink-faint">{seen.length} photos</span>
            </h3>
            {seen.length === 0 ? (
              <p className="text-[14px] text-ink-faint">Not tagged in any photos yet.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {seen.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => actions.open({ kind: 'memory', id: m.id, list: seen.map((x) => x.id) })}
                    className="photo zoom-img aspect-square rounded-lg"
                    title={m.title}
                  >
                    <img src={thumb(m.image, 300)} alt={m.title} loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <Signatures target={p.id} prompt={`Leave ${name} a note they’ll read in 10 years…`} />
        </div>

        <div className="border-t border-line p-6 sm:p-8">
          <h3 className="mb-4 flex items-baseline justify-between text-sm font-semibold">
            Anonymous whispers for {name}
            <span className="font-mono text-[11px] font-normal text-ink-faint">{whispers.length}</span>
          </h3>
          {whispers.length === 0 ? (
            <button className="btn-ghost" onClick={() => actions.open({ kind: 'whisper', to: p.id })}>
              <Feather size={15} /> Be the first to whisper something kind
            </button>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {whispers.map((w) => (
                <WhisperCard key={w.id} w={w} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Sheet>
  )
}
