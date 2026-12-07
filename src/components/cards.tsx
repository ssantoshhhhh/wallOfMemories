import { memo } from 'react'
import type { Member, Memory, Note } from '../data/types'
import { Avatar } from './Avatar'
import { firstName, monthYear } from '../lib/util'
import { thumb } from '../lib/img'

export const PORTRAIT = { w: 180, photoH: 196, pad: 8, foot: 48 }
export const portraitSize = () => ({ w: PORTRAIT.w, h: PORTRAIT.pad + PORTRAIT.photoH + PORTRAIT.foot })

export const memorySize = (m: Memory) => {
  const pw = m.aspect >= 1.05 ? 264 : 204
  const ph = Math.round(pw / m.aspect)
  return { w: pw + 16, h: 8 + ph + 58, pw, ph }
}
export const NOTE_SIZE = { w: 200, h: 190 }

const imgProps = { draggable: false, loading: 'lazy' as const, decoding: 'async' as const }

export const PortraitCard = memo(function PortraitCard({ m }: { m: Member }) {
  return (
    <div className="frame flex h-full w-full flex-col p-2 pb-0">
      <div className="photo" style={{ height: PORTRAIT.photoH }}>
        <Avatar member={m} />
      </div>
      <div className="flex flex-1 flex-col justify-center px-1 leading-none">
        <span className="truncate font-serif text-[19px] italic text-ink">{m.nickname ?? firstName(m.name)}</span>
        <span className="mt-1 truncate text-[11px] text-ink-faint">{m.name}</span>
      </div>
    </div>
  )
})

export const MemoryCard = memo(function MemoryCard({ m }: { m: Memory }) {
  const { ph } = memorySize(m)
  return (
    <div className="frame flex h-full w-full flex-col p-2 pb-0">
      <div className="photo" style={{ height: ph }}>
        <img src={thumb(m.image, 560)} alt={m.title} {...imgProps} />
      </div>
      <div className="flex flex-1 flex-col justify-center px-1">
        <span className="truncate text-[14px] font-medium leading-tight tracking-[-0.01em] text-ink">{m.title}</span>
        <span className="mt-1 truncate text-[11px] text-ink-faint">
          {monthYear(m.date)}
          {m.place ? ` · ${m.place}` : ''}
        </span>
      </div>
    </div>
  )
})

const noteBg: Record<Note['color'], string> = {
  sun: 'var(--tint-sun)',
  sage: 'var(--tint-sage)',
  sky: 'var(--tint-sky)',
  rose: 'var(--tint-rose)',
}

export const NoteCard = memo(function NoteCard({ n }: { n: Note }) {
  return (
    <div className="note flex h-full w-full flex-col justify-between p-5" style={{ background: noteBg[n.color] }}>
      <p className="font-serif text-[21px] italic leading-[1.15] text-ink">“{n.text}”</p>
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-faint">{n.author}</p>
    </div>
  )
})
