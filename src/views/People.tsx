import { useState } from 'react'
import { Search } from 'lucide-react'
import { members } from '../data/members'
import { actions } from '../lib/store'
import { flight } from '../lib/transition'
import { Avatar } from '../components/Avatar'
import { firstName } from '../lib/util'

/** subtle 3D tilt that follows the mouse (no-op for touch) */
function tilt(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  el.classList.add('is-tilting')
  el.style.setProperty('--ry', `${(x * 14).toFixed(2)}deg`)
  el.style.setProperty('--rx', `${(-y * 14).toFixed(2)}deg`)
  el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
  el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
}
function untilt(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  el.classList.remove('is-tilting')
  el.style.setProperty('--ry', '0deg')
  el.style.setProperty('--rx', '0deg')
}

export function People() {
  const [q, setQ] = useState('')
  const s = q.trim().toLowerCase()
  const list = members.filter((m) => !s || m.name.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s) || m.regd?.toLowerCase().includes(s))

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-[1400px] px-4 pb-36 pt-24 sm:px-8 sm:pb-24">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Yearbook</p>
            <h2 className="font-serif text-[44px] italic leading-none sm:text-6xl">
              <span className="marker">{members.length} faces</span>, one batch
            </h2>
          </div>
          <label className="search-field w-full sm:w-72">
            <Search size={16} className="text-ink-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a classmate…" />
          </label>
        </header>

        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {list.map((m, i) => (
            <button
              key={m.id}
              data-card
              data-cursor="View"
              onClick={(e) => {
                flight.begin(m.id, e.currentTarget)
                actions.open({ kind: 'person', id: m.id })
              }}
              className="rise lift text-left"
              style={{ animationDelay: `${Math.min(i, 18) * 25}ms` }}
            >
              <div className="frame tilt p-1.5" onPointerMove={tilt} onPointerLeave={untilt}>
                <div className="photo aspect-[100/114]">
                  <Avatar member={m} />
                </div>
              </div>
              <div className="mt-3 px-0.5">
                <div className="font-serif text-[20px] italic leading-none">
                  <span className="name-line">{m.nickname ?? firstName(m.name)}</span>
                </div>
                <div className="mt-1 truncate text-[12px] text-ink-soft">{m.name}</div>
                {m.regd && <div className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-faint">{m.regd}</div>}
              </div>
            </button>
          ))}
        </div>
        {list.length === 0 && <p className="py-20 text-center text-ink-faint">No one by that name.</p>}
      </div>
    </div>
  )
}
