import { memo } from 'react'
import { Heart, Undo2 } from 'lucide-react'
import type { Whisper } from '../data/types'
import { memberById } from '../data/members'
import { PAPERS, timeAgo } from '../lib/community'
import { actions, useStore } from '../lib/store'
import { firstName } from '../lib/util'

export const WhisperCard = memo(function WhisperCard({ w }: { w: Whisper }) {
  const to = w.to === 'everyone' ? null : memberById.get(w.to)
  const liked = useStore((s) => s.mine[`w:${w.id}`]?.includes('❤️') ?? false)

  return (
    <article className="whisper" style={{ background: PAPERS[w.paper].bg }}>
      <header className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">
        <span>
          To{' '}
          {to ? (
            <button className="text-ink-soft underline-offset-2 hover:underline" onClick={() => actions.open({ kind: 'person', id: to.id })}>
              {to.nickname ?? firstName(to.name)}
            </button>
          ) : (
            <span className="text-ink-soft">everyone</span>
          )}
        </span>
        <span>{timeAgo(w.at)}</span>
      </header>
      <p className="font-serif text-[22px] italic leading-[1.2] text-ink">{w.message}</p>
      <footer className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0 text-[12px] leading-snug text-ink-faint">
          Anonymous
          {w.hint && <span className="block truncate">{w.hint}</span>}
        </div>
        <div className="-mr-2 flex shrink-0 items-center">
          {w.mine && (
            <button
              className="whisper-act"
              title="Unsend (only you can see this)"
              aria-label="Unsend"
              onClick={() => {
                actions.removeWhisper(w.id)
                actions.toast('Whisper unsent')
              }}
            >
              <Undo2 size={13} />
            </button>
          )}
          <button className={`whisper-act ${liked ? 'is-on' : ''}`} onClick={() => actions.react(`w:${w.id}`, '❤️')} aria-pressed={liked} aria-label="Heart this whisper">
            <Heart key={String(liked)} size={13} fill={liked ? 'currentColor' : 'none'} className={liked ? 'reaction-pop' : ''} />
            
          </button>
        </div>
      </footer>
    </article>
  )
})
