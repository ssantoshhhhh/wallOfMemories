import { Share2, Trash2 } from 'lucide-react'
import { actions, selectLens, useStore } from '../lib/store'
import { LENS_FILTERS, timeAgo } from '../lib/community'
import { share } from '../lib/share'
import { Sheet } from './Sheet'

export function LensViewer({ id }: { id: string }) {
  const p = useStore(selectLens).find((x) => x.id === id)
  if (!p) return null
  return (
    <Sheet onClose={actions.close} label={`${p.name}'s signature`} dark className="max-w-md">
      <div className="frame overflow-hidden rounded-t-[20px] p-3 pb-5 pt-8 sm:rounded-[16px] sm:pt-3">
        <div className="photo aspect-[4/5]">
          <img src={p.image} alt={p.name} className="h-full w-full object-cover" style={{ filter: LENS_FILTERS[p.filter].css }} />
          <span className="signature-mark absolute bottom-4 left-4 right-4 !text-5xl" style={{ color: p.ink }}>
            {p.name}
          </span>
        </div>
        {p.message && <p className="mt-3 px-1 text-[15px] leading-snug text-ink">{p.message}</p>}
        <div className="mt-3 flex items-center gap-2 px-1">
          <span className="mr-auto font-mono text-[10px] uppercase tracking-wider text-ink-faint">
            {LENS_FILTERS[p.filter].label} · {timeAgo(p.at)}
          </span>
          <button className="btn-ghost" onClick={() => share(`#/lens/${p.id}`, `${p.name} on Signature Day`)}>
            <Share2 size={14} /> Share
          </button>
          {p.mine && (
            <button
              className="btn-ghost !text-red-600"
              onClick={() => {
                actions.removeLens(p.id)
                actions.close()
                actions.toast('Signature removed')
              }}
            >
              <Trash2 size={14} /> Remove
            </button>
          )}
        </div>
      </div>
    </Sheet>
  )
}
