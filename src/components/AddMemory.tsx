import { useMemo, useRef, useState } from 'react'
import { ImagePlus, Loader2, Search, X } from 'lucide-react'
import { actions } from '../lib/store'
import { members, memberById } from '../data/members'
import { tagMeta } from '../data/config'
import type { Tag } from '../data/types'
import { compressImage, cx, firstName, uid } from '../lib/util'
import { Avatar } from './Avatar'
import { Sheet } from './Sheet'

const today = () => new Date().toISOString().slice(0, 10)

export function AddMemory() {
  const [img, setImg] = useState<{ url: string; aspect: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [date, setDate] = useState(today())
  const [place, setPlace] = useState('')
  const [tag, setTag] = useState<Tag>('Candid')
  const [people, setPeople] = useState<string[]>([])
  const [q, setQ] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async (f?: File | null) => {
    if (!f || !f.type.startsWith('image/')) return
    setBusy(true)
    try {
      setImg(await compressImage(f))
    } finally {
      setBusy(false)
    }
  }

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    return members.filter((m) => !people.includes(m.id) && (m.name.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s))).slice(0, 6)
  }, [q, people])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!img || !title.trim()) return
    const id = `u-${uid()}`
    actions.addMemory({ id, title: title.trim(), caption: caption.trim() || undefined, date, place: place.trim() || undefined, tag, people, image: img.url, aspect: img.aspect, local: true })
    actions.toast('Pinned to the wall')
    actions.flyTo(id)
  }

  return (
    <Sheet onClose={actions.close} label="Pin a memory" className="max-w-3xl">
      <form onSubmit={submit} className="grid max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[20px] bg-card sm:rounded-[20px] md:grid-cols-[1fr_1.1fr]">
        <div className="p-5 sm:p-6">
          <p className="eyebrow pt-2 sm:pt-0">New memory</p>
          <h2 className="mb-5 font-serif text-4xl italic leading-none">Pin a moment</h2>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(false)
              load(e.dataTransfer.files[0])
            }}
            className={cx('dropzone frame w-full p-2 pb-11', over && 'is-over')}
          >
            <div className="photo flex aspect-[4/3] items-center justify-center">
              {img ? (
                <img src={img.url} alt="" className="h-full w-full object-cover" />
              ) : busy ? (
                <Loader2 className="animate-spin text-ink/40" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-ink/50">
                  <ImagePlus size={30} strokeWidth={1.5} />
                  <span className="text-sm">Drop a photo or tap to choose</span>
                </div>
              )}
            </div>
            <span className="absolute bottom-3 left-0 right-0 truncate px-4 text-left text-[14px] font-medium text-ink">{title || 'Your caption here'}</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => load(e.target.files?.[0])} />
          <p className="mt-3 text-xs leading-relaxed text-ink-faint">Photos are resized and saved on this device. Hook up a backend (see README) to share pins with the whole batch.</p>
        </div>

        <div className="grid content-start gap-4 border-t border-line p-5 sm:p-6 md:border-l md:border-t-0">
          <label className="field">
            <span>Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The day we…" maxLength={48} required />
          </label>
          <label className="field">
            <span>What happened?</span>
            <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} placeholder="A line or two you’ll want to read later" maxLength={200} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">
              <span>When</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="field">
              <span>Where</span>
              <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Canteen" maxLength={30} />
            </label>
          </div>
          <div className="field">
            <span>Kind of memory</span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(tagMeta) as Tag[]).map((t) => (
                <button type="button" key={t} onClick={() => setTag(t)} className={cx('filter-chip !py-1 !text-xs', tag === t && 'is-on')}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Who’s in it?</span>
            <div className="flex flex-wrap gap-1.5">
              {people.map((pid) => {
                const p = memberById.get(pid)!
                return (
                  <button type="button" key={pid} className="person-chip" onClick={() => setPeople((l) => l.filter((x) => x !== pid))}>
                    <span className="block h-5 w-5 overflow-hidden rounded-full">
                      <Avatar member={p} />
                    </span>
                    {p.nickname ?? firstName(p.name)} <X size={12} className="opacity-50" />
                  </button>
                )
              })}
            </div>
            <div className="relative">
              <label className="search-field">
                <Search size={15} className="text-ink-faint" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tag classmates…" />
              </label>
              {matches.length > 0 && (
                <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-line bg-card shadow-xl">
                  {matches.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => {
                        setPeople((l) => [...l, m.id])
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
          <button disabled={!img || !title.trim()} className="btn-primary mt-1 h-11 w-full disabled:opacity-40">
            Pin it to the wall
          </button>
        </div>
      </form>
    </Sheet>
  )
}
