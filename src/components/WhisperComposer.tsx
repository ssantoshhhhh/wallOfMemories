import { useMemo, useState } from 'react'
import { Search, ShieldCheck, X } from 'lucide-react'
import { actions } from '../lib/store'
import { memberById, members } from '../data/members'
import type { Paper } from '../data/types'
import { PAPERS } from '../lib/community'
import { cx, firstName, uid } from '../lib/util'
import { Avatar } from './Avatar'
import { Sheet } from './Sheet'

const MAX = 280

export function WhisperComposer({ initialTo }: { initialTo?: string }) {
  const [to, setTo] = useState<string>(initialTo ?? 'everyone')
  const [q, setQ] = useState('')
  const [message, setMessage] = useState('')
  const [hint, setHint] = useState('')
  const [paper, setPaper] = useState<Paper>('cream')
  const [sealing, setSealing] = useState(false)

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    return members.filter((m) => m.name.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s)).slice(0, 6)
  }, [q])
  const recipient = to === 'everyone' ? null : memberById.get(to)

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    setSealing(true)
    setTimeout(() => {
      actions.addWhisper({ id: `w-${uid()}`, to, message: message.trim(), hint: hint.trim() || undefined, paper, at: Date.now(), mine: true })
      actions.close()
      actions.setView('whispers')
      actions.toast('Whisper sent')
    }, 650)
  }

  return (
    <Sheet onClose={actions.close} label="Write a whisper" className="max-w-2xl">
      <form onSubmit={send} className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[20px] bg-card p-5 pt-8 sm:rounded-[20px] sm:p-7">
        <p className="eyebrow">Anonymous note</p>
        <h2 className="font-serif text-4xl italic leading-none">Write a whisper</h2>

        <div className="mt-5 field">
          <span>To</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" className={cx('filter-chip !py-1.5', to === 'everyone' && 'is-on')} onClick={() => setTo('everyone')}>
              Everyone
            </button>
            {recipient && (
              <button type="button" className="filter-chip is-on !py-1 !pl-1" onClick={() => setTo('everyone')}>
                <span className="block h-6 w-6 overflow-hidden rounded-full">
                  <Avatar member={recipient} />
                </span>
                {recipient.name} <X size={12} />
              </button>
            )}
            <div className="relative min-w-48 flex-1">
              <label className="search-field !h-9">
                <Search size={14} className="text-ink-faint" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="…or someone specific" />
              </label>
              {matches.length > 0 && (
                <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-line bg-card shadow-xl">
                  {matches.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => {
                        setTo(m.id)
                        setQ('')
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-paper-2"
                    >
                      <span className="block h-7 w-7 overflow-hidden rounded-full">
                        <Avatar member={m} />
                      </span>
                      {m.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={cx('whisper mt-5 transition-all duration-500', sealing && 'is-sealing')} style={{ background: PAPERS[paper].bg }}>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
            To <b className="text-ink/80">{recipient ? recipient.nickname ?? firstName(recipient.name) : 'the whole batch'}</b>
          </div>
          <textarea
            autoFocus
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MAX))}
            rows={4}
            placeholder="The thing you never said out loud…"
            className="w-full resize-none bg-transparent font-serif text-[22px] italic leading-[1.2] text-ink outline-none placeholder:text-ink-faint"
          />
          <div className="flex items-end justify-between gap-3">
            <span className="shrink-0 text-[12px] text-ink-faint">Anonymous ·</span>
            <input
              value={hint}
              onChange={(e) => setHint(e.target.value.slice(0, 40))}
              placeholder="(add a hint? optional)"
              className="min-w-0 flex-1 bg-transparent text-[16px] text-ink-soft outline-none placeholder:text-ink-faint sm:text-[12px]"
            />
            <span className={`font-mono text-[10px] ${message.length > MAX - 20 ? 'text-[#C0392B]' : 'text-ink/40'}`}>
              {message.length}/{MAX}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Paper colour">
            {(Object.keys(PAPERS) as Paper[]).map((p) => (
              <button
                type="button"
                key={p}
                role="radio"
                aria-checked={paper === p}
                title={PAPERS[p].label}
                onClick={() => setPaper(p)}
                className={`h-7 w-7 rounded-full border border-black/10 transition ${paper === p ? 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-card' : ''}`}
                style={{ background: PAPERS[p].swatch }}
              />
            ))}
          </div>
          <button disabled={!message.trim() || sealing} className="btn-primary h-11 px-6 disabled:opacity-40">
            {sealing ? 'Sending…' : 'Send anonymously'}
          </button>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-faint">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" />
          Your name is never asked for or saved. Only this device remembers it sent the note, so you can unsend it. Keep it kind, because these are your classmates.
        </p>
      </form>
    </Sheet>
  )
}
