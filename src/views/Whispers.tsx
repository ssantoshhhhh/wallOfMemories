import { useMemo, useState } from 'react'
import { Feather, Search, ShieldCheck } from 'lucide-react'
import { actions, selectWhispers, useStore } from '../lib/store'
import { memberById, members } from '../data/members'
import { WhisperCard } from '../components/WhisperCard'
import { Avatar } from '../components/Avatar'
import { cx, firstName } from '../lib/util'

export function Whispers() {
  const whispers = useStore(selectWhispers)
  const [scope, setScope] = useState<'all' | 'everyone' | 'mine'>('all')
  const [forId, setForId] = useState<string | null>(null)
  const [q, setQ] = useState('')

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    return members.filter((m) => m.name.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s)).slice(0, 6)
  }, [q])

  const list = whispers.filter((w) => {
    if (forId) return w.to === forId
    if (scope === 'everyone') return w.to === 'everyone'
    if (scope === 'mine') return w.mine
    return true
  })
  const forMember = forId ? memberById.get(forId) : null
  const recipients = new Set(whispers.map((w) => w.to)).size

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-[1300px] px-4 pb-36 pt-24 sm:pb-24 sm:px-8">
        <header className="mb-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="eyebrow">Whispers</p>
            <h2 className="font-serif text-[44px] italic leading-[0.95] sm:text-7xl">
              Say it, <span className="text-ink-faint">without</span>
              <br className="hidden sm:block" /> saying who.
            </h2>
            <p className="mt-4 flex max-w-lg items-start gap-2 text-ink-soft">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-ink-faint" />
              No names, no accounts, nothing about you is saved with the note. Thank someone, confess something, or say what you never got to.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <button onClick={() => actions.open({ kind: 'whisper', to: forId ?? undefined })} className="btn-primary h-11 px-5">
              <Feather size={17} /> Write a whisper
            </button>
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              {whispers.length} whispers · {recipients} recipients
            </span>
          </div>
        </header>

        <div className="mb-8 flex flex-wrap items-center gap-2">
          {!forMember &&
            (
              [
                ['all', 'All whispers'],
                ['everyone', 'To the batch'],
                ['mine', 'Sent from this device'],
              ] as const
            ).map(([k, label]) => (
              <button key={k} className={cx('filter-chip', scope === k && 'is-on')} onClick={() => setScope(k)}>
                {label}
              </button>
            ))}
          {forMember && (
            <button className="filter-chip is-on" onClick={() => setForId(null)}>
              <span className="block h-5 w-5 overflow-hidden rounded-full">
                <Avatar member={forMember} />
              </span>
              For {forMember.nickname ?? firstName(forMember.name)} ✕
            </button>
          )}
          <div className="relative ml-auto w-full sm:w-72">
            <label className="search-field">
              <Search size={15} className="text-ink-faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Whispers for… (find a name)" />
            </label>
            {matches.length > 0 && (
              <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-line bg-card shadow-xl">
                {matches.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setForId(m.id)
                      setQ('')
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-paper-2"
                  >
                    <span className="block h-7 w-7 overflow-hidden rounded-full">
                      <Avatar member={m} />
                    </span>
                    {m.name}
                    <span className="ml-auto font-mono text-[11px] text-ink-faint">{whispers.filter((w) => w.to === m.id).length}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {list.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-serif text-3xl italic text-ink-soft">{forMember ? `No whispers for ${forMember.nickname ?? firstName(forMember.name)} yet.` : 'Quiet in here…'}</p>
            <button onClick={() => actions.open({ kind: 'whisper', to: forId ?? undefined })} className="btn-ghost mx-auto mt-4">
              <Feather size={15} /> Be the first
            </button>
          </div>
        ) : (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
            {list.map((w, i) => (
              <div key={w.id} className="rise mb-4 break-inside-avoid sm:mb-5" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
                <WhisperCard w={w} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
