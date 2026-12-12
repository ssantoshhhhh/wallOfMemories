import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { Search } from 'lucide-react'
import { members } from '../data/members'
import { actions } from '../lib/store'
import { flight } from '../lib/transition'
import { Avatar } from '../components/Avatar'
import { revealSoon } from '../components/RevealImg'
import { firstName } from '../lib/util'

export function People() {
  const [q, setQ] = useState('')
  const s = q.trim().toLowerCase()
  // the yearbook's photos focus in as the page opens (set during the first render, before the cards mount)
  useState(() => revealSoon(700, 200))
  const scrollRef = useRef<HTMLDivElement>(null)

  // smooth, eased wheel scrolling (touch keeps the phone's own native scrolling)
  useEffect(() => {
    const wrapper = scrollRef.current
    // phones keep their own native (already smooth) scrolling; Lenis only eases mouse wheels
    if (!wrapper?.firstElementChild || !matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ wrapper, content: wrapper.firstElementChild, lerp: 0.1, smoothWheel: true, autoRaf: true })
    return () => lenis.destroy()
  }, [])

  const list = members.filter((m) => !s || m.name.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s) || m.regd?.toLowerCase().includes(s))

  return (
    <div ref={scrollRef} className="view-scroll">
      <div className="mx-auto max-w-[1400px] px-4 pb-36 pt-12 sm:px-8 sm:pb-32 sm:pt-16">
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
              data-cursor={m.nickname ?? firstName(m.name)}
              onClick={(e) => {
                flight.begin(m.id, e.currentTarget)
                actions.open({ kind: 'person', id: m.id })
              }}
              className="rise lift cv-auto text-left"
              style={{ animationDelay: `${Math.min(i, 18) * 25}ms` }}
            >
              <div className="lift-frame">
                <div className="frame p-1.5">
                  <div className="photo aspect-[100/114]">
                    <Avatar member={m} />
                  </div>
                </div>
              </div>
              <div className="mt-3 px-0.5">
                <div className="font-serif text-[20px] italic leading-none">
                  {m.nickname ?? firstName(m.name)}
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
