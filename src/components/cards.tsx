import { memo } from 'react'
import type { Member } from '../data/types'
import { Avatar } from './Avatar'
import { firstName } from '../lib/util'

export const PORTRAIT = { w: 180, photoH: 196, pad: 8, foot: 48 }
export const portraitSize = () => ({ w: PORTRAIT.w, h: PORTRAIT.pad + PORTRAIT.photoH + PORTRAIT.foot })

export const PortraitCard = memo(function PortraitCard({ m }: { m: Member }) {
  return (
    <div className="lift-frame h-full w-full">
      <div className="frame flex h-full w-full flex-col p-2 pb-0">
        <div className="photo" style={{ height: PORTRAIT.photoH }}>
          <Avatar member={m} />
        </div>
        <div className="flex flex-1 flex-col justify-center px-1 leading-none">
          <span className="truncate font-serif text-[19px] italic text-ink">{m.nickname ?? firstName(m.name)}</span>
          <span className="mt-1 truncate text-[11px] text-ink-faint">{m.name}</span>
        </div>
      </div>
    </div>
  )
})
