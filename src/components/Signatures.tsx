import { useState } from 'react'
import { actions, useStore } from '../lib/store'
import { uid } from '../lib/util'

const INKS = ['#1E1B16', '#2F5D9E', '#C0392B', '#2E7D4F', '#7B4FA3']
export function Signatures({ target, title = 'Sign the yearbook', prompt }: { target: string; title?: string; prompt: string }) {
  const mine = useStore((s) => s.signatures[target])
  const all = mine ?? []
  const [from, setFrom] = useState(() => {
    try {
      return localStorage.getItem('ml-name') ?? ''
    } catch {
      return ''
    }
  })
  const [msg, setMsg] = useState('')
  const [ink, setInk] = useState(INKS[1])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!msg.trim() || !from.trim()) return
    try {
      localStorage.setItem('ml-name', from.trim())
    } catch {
      /* ignore */
    }
    actions.sign(target, { id: uid(), from: from.trim(), message: msg.trim(), ink, at: Date.now() })
    setMsg('')
    actions.toast('Signed ✍️')
  }

  return (
    <div>
      <h3 className="mb-3 flex items-baseline justify-between text-sm font-semibold">
        {title} <span className="font-mono text-[11px] font-normal text-ink-faint">{all.length} signed</span>
      </h3>
      <form onSubmit={submit} className="sign-form mb-4">
        <textarea
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder={prompt}
          rows={2}
          maxLength={180}
          className="font-hand text-xl"
          style={{ color: ink }}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2">
          <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" maxLength={30} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          <div className="flex gap-1">
            {INKS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setInk(c)}
                className={`h-5 w-5 rounded-full transition ${ink === c ? 'scale-110 ring-2 ring-offset-2 ring-offset-card' : 'opacity-70'}`}
                style={{ background: c, ['--tw-ring-color' as string]: c }}
                aria-label="Ink colour"
              />
            ))}
          </div>
          <button disabled={!msg.trim() || !from.trim()} className="btn-primary h-8 px-3 text-xs disabled:opacity-40">
            Sign
          </button>
        </div>
      </form>
      <ul className="grid gap-2.5">
        {all.map((s) => (
          <li key={s.id} className="signature">
            <p className="font-hand text-[21px] leading-tight" style={{ color: s.ink }}>
              {s.message}
            </p>
            <p className="mt-1 text-right font-hand text-base opacity-60" style={{ color: s.ink }}>
              — {s.from}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
