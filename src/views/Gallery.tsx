import { useMemo, useState } from 'react'
import { ArrowDownUp } from 'lucide-react'
import { actions, selectMemories, useStore } from '../lib/store'
import { tagMeta } from '../data/config'
import type { Tag } from '../data/types'
import { cx, formatDate } from '../lib/util'
import { thumb } from '../lib/img'

export function Gallery() {
  const memories = useStore(selectMemories)
  const [tag, setTag] = useState<Tag | 'All'>('All')
  const [newest, setNewest] = useState(false)

  const counts = useMemo(() => {
    const c: Partial<Record<Tag, number>> = {}
    memories.forEach((m) => (c[m.tag] = (c[m.tag] ?? 0) + 1))
    return c
  }, [memories])

  const list = useMemo(() => {
    const l = memories.filter((m) => tag === 'All' || m.tag === tag)
    return newest ? [...l].reverse() : l
  }, [memories, tag, newest])

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-[1400px] px-4 pb-36 pt-24 sm:px-8 sm:pb-24">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Archive</p>
            <h2 className="font-serif text-[44px] italic leading-none sm:text-6xl">Every frame we kept</h2>
          </div>
          <div className="flex items-center gap-2">
            <button className="ctrl-btn !shadow-none" onClick={() => setNewest((n) => !n)} title={newest ? 'Newest first' : 'Oldest first'} aria-label="Toggle sort order">
              <ArrowDownUp size={16} />
            </button>
          </div>
        </header>

        {memories.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <button className={cx('filter-chip', tag === 'All' && 'is-on')} onClick={() => setTag('All')}>
            All <span className="opacity-50">{memories.length}</span>
          </button>
          {(Object.keys(tagMeta) as Tag[])
            .filter((t) => counts[t])
            .map((t) => (
              <button key={t} className={cx('filter-chip', tag === t && 'is-on')} onClick={() => setTag(t)}>
                {t} <span className="opacity-50">{counts[t]}</span>
              </button>
            ))}
        </div>

        )}

        {list.length === 0 ? (
          memories.length === 0 ? (
          <div className="mx-auto max-w-sm py-24 text-center">
            <p className="font-serif text-3xl italic">No memories yet.</p>
            <p className="mt-2 text-[14px] text-ink-soft">Be the first to pin a photo from the last four years.</p>
            <button onClick={() => actions.open({ kind: 'add' })} className="btn-primary mx-auto mt-6 h-11 px-5">
              Pin a memory
            </button>
          </div>
        ) : (
          <p className="py-24 text-center text-ink-faint">Nothing matches these filters.</p>
        )
        ) : (
          <div key={`${tag}-${newest}`} className="columns-2 gap-3 sm:gap-5 md:columns-3 xl:columns-4">
            {list.map((m, i) => (
              <button
                key={m.id}
                onClick={() => actions.open({ kind: 'memory', id: m.id, list: list.map((x) => x.id) })}
                className="rise lift zoom-img mb-4 block w-full break-inside-avoid text-left sm:mb-6"
                style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
              >
                <div className="photo rounded-[10px]" style={{ aspectRatio: m.aspect }}>
                  <img src={thumb(m.image, 640)} alt={m.title} loading="lazy" decoding="async" />
                  {m.local && <span className="absolute right-2.5 top-2.5 rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-ink">Yours</span>}
                </div>
                <div className="px-0.5 pt-2.5">
                  <div className="text-[14px] font-medium leading-tight tracking-[-0.01em]">{m.title}</div>
                  <div className="mt-0.5 text-[12px] text-ink-faint">{formatDate(m.date)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
