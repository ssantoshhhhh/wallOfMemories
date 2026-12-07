import { memo } from 'react'
import type { LensPost } from '../data/types'
import { LENS_FILTERS, timeAgo } from '../lib/community'
import { thumb } from '../lib/img'

/** A signed photo: the picture, a marker signature across it, and a line underneath. */
export const LensCard = memo(function LensCard({ p, onClick }: { p: LensPost; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="lift zoom-img block w-full text-left">
      <div className="frame p-1.5">
        <div className="photo aspect-[4/5]">
          <img src={thumb(p.image, 600)} alt={`${p.name} on Signature Day`} loading="lazy" decoding="async" draggable={false} style={{ filter: LENS_FILTERS[p.filter].css }} />
          <span className="signature-mark absolute bottom-3 left-3 right-3 truncate" style={{ color: p.ink }}>
            {p.name}
          </span>
          {p.mine && <span className="absolute right-2 top-2 rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-ink">You</span>}
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2 px-0.5 pt-2.5">
        <p className="min-w-0 truncate text-[13px] text-ink-soft">{p.message || '\u00A0'}</p>
        <span className="shrink-0 font-mono text-[10px] text-ink-faint">{timeAgo(p.at)}</span>
      </div>
    </button>
  )
})
