import { LocateFixed, Share2 } from 'lucide-react'
import { actions } from '../lib/store'
import { memberById } from '../data/members'
import { FlipPortrait } from './FlipPortrait'
import { Sheet } from './Sheet'
import { firstName } from '../lib/util'
import { share } from '../lib/share'

export function PersonSheet({ id }: { id: string }) {
  const p = memberById.get(id)
  if (!p) return null
  const name = p.nickname ?? firstName(p.name)

  return (
    <Sheet onClose={actions.close} label={p.name} className="max-w-2xl">
      <div className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[20px] bg-card sm:rounded-[20px]">
        <div className="relative grid gap-6 p-6 pt-9 sm:grid-cols-[220px_1fr] sm:p-8">
          <div className="mx-auto w-[200px] sm:mx-0 sm:w-[220px]">
            <FlipPortrait member={p} />
          </div>
          <div className="flex flex-col justify-center text-center sm:text-left">
            <p className="eyebrow">{p.regd ?? 'Yearbook'}</p>
            <h2 className="font-serif text-[40px] italic leading-none sm:text-5xl">{p.name}</h2>
            <p className="mt-3 text-[15px] text-ink-soft">
              Goes by <span className="marker">{name}</span>
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
              <button className="btn-ghost" onClick={() => actions.flyTo(p.id)}>
                <LocateFixed size={15} /> Find on wall
              </button>
              <button className="btn-ghost" onClick={() => share(`#/person/${p.id}`, p.name)}>
                <Share2 size={15} /> Share
              </button>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
