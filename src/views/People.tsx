import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { members } from '../data/members'
import { actions, selectMemories, useStore } from '../lib/store'
import { Avatar } from '../components/Avatar'
import { firstName } from '../lib/util'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function People() {
  const [q, setQ] = useState('')
  const memories = useStore(selectMemories)
  const signatures = useStore((s) => s.signatures)
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const today = `${month}-${String(now.getDate()).padStart(2, '0')}`

  const appearances = useMemo(() => {
    const c = new Map<string, number>()
    memories.forEach((m) => m.people.forEach((p) => c.set(p, (c.get(p) ?? 0) + 1)))
    return c
  }, [memories])

  const list = members.filter((m) => {
    const s = q.trim().toLowerCase()
    return !s || m.name.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s) || m.superlative?.toLowerCase().includes(s)
  })
  const bdays = members.filter((m) => m.birthday?.startsWith(month)).sort((a, b) => a.birthday!.localeCompare(b.birthday!))

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-[1400px] px-4 pb-36 pt-24 sm:pb-24 sm:px-8">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Yearbook</p>
            <h2 className="font-serif text-[44px] italic leading-none sm:text-6xl">{members.length} faces, one batch</h2>
          </div>
          <label className="search-field w-full sm:w-72">
            <Search size={16} className="text-ink-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a classmate or a superlative…" />
          </label>
        </header>

        {bdays.length > 0 && !q && (
          <div className="mb-10 rounded-2xl border border-line bg-card p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              Birthdays in {MONTHS[now.getMonth()]}
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto">
              {bdays.map((m) => (
                <button
                  key={m.id}
                  onClick={() => actions.open({ kind: 'person', id: m.id })}
                  className={`flex shrink-0 items-center gap-2.5 rounded-full border py-1 pl-1 pr-4 text-left transition ${m.birthday === today ? 'border-accent bg-accent/10' : 'border-line'}`}
                >
                  <span className="block h-9 w-9 overflow-hidden rounded-full">
                    <Avatar member={m} />
                  </span>
                  <span className="text-sm leading-tight">
                    <span className="block font-semibold">{m.nickname ?? firstName(m.name)}</span>
                    <span className="block font-mono text-[11px] text-ink-faint">
                      {m.birthday === today ? 'Today! 🎉' : `${MONTHS[now.getMonth()].slice(0, 3)} ${Number(m.birthday!.slice(3))}`}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {list.map((m, i) => (
            <button
              key={m.id}
              onClick={() => actions.open({ kind: 'person', id: m.id })}
              className="rise lift text-left"
              style={{ animationDelay: `${Math.min(i, 18) * 25}ms` }}
            >
              <div className="frame p-1.5">
                <div className="photo aspect-[100/114]">
                  <Avatar member={m} />
                </div>
              </div>
              <div className="mt-3 px-0.5">
                <div className="font-serif text-[20px] italic leading-none">{m.nickname ?? firstName(m.name)}</div>
                <div className="mt-1 truncate text-[12px] text-ink-soft">{m.name}</div>
                {m.superlative && <div className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink-faint">{m.superlative}</div>}
                <div className="mt-1.5 flex gap-3 font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                  {m.regd && <span>{m.regd}</span>}
                  {(appearances.get(m.id) ?? 0) > 0 && <span>{appearances.get(m.id)} photos</span>}
                  {(signatures[m.id]?.length ?? 0) > 0 && <span>{signatures[m.id]!.length} signed</span>}
                </div>
              </div>
            </button>
          ))}
        </div>
        {list.length === 0 && <p className="py-20 text-center text-ink-faint">No one by that name.</p>}
      </div>
    </div>
  )
}
