import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, ImageUp, RefreshCcw, RotateCcw, Timer } from 'lucide-react'
import { actions } from '../lib/store'
import type { LensFilter } from '../data/types'
import { cropTo45, fileToImage, LENS_FILTERS } from '../lib/community'
import { cx, uid } from '../lib/util'
import { Sheet } from './Sheet'

const INKS = ['#1E1B16', '#2F5D9E', '#C0392B', '#2E7D4F', '#7B4FA3', '#E2552F']
type CamState = 'idle' | 'starting' | 'live' | 'error'

function rememberedName() {
  try {
    return localStorage.getItem('ml-name') ?? ''
  } catch {
    return ''
  }
}

export function LensComposer() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [cam, setCam] = useState<CamState>('idle')
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [selfTimer, setSelfTimer] = useState(false)
  const [count, setCount] = useState(0)
  const [flash, setFlash] = useState(false)
  const [shot, setShot] = useState<string | null>(null)
  const [filter, setFilter] = useState<LensFilter>('warm')
  const [name, setName] = useState(rememberedName)
  const [message, setMessage] = useState('')
  const [ink, setInk] = useState(INKS[1])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const startCamera = useCallback(
    async (face = facing) => {
      stopCamera()
      if (!navigator.mediaDevices?.getUserMedia) {
        setCam('error')
        return
      }
      setCam('starting')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 1600 } },
          audio: false,
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
        setCam('live')
      } catch {
        setCam('error')
      }
    },
    [facing, stopCamera],
  )

  useEffect(() => stopCamera, [stopCamera])

  const snap = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    setFlash(true)
    setTimeout(() => setFlash(false), 350)
    setShot(cropTo45(v, v.videoWidth, v.videoHeight, facing === 'user'))
    stopCamera()
    setCam('idle')
  }

  const shoot = () => {
    if (!selfTimer) return snap()
    let n = 3
    setCount(n)
    const id = setInterval(() => {
      n -= 1
      setCount(n)
      if (n === 0) {
        clearInterval(id)
        snap()
      }
    }, 1000)
  }

  const upload = async (f?: File | null) => {
    if (!f || !f.type.startsWith('image/')) return
    stopCamera()
    setCam('idle')
    const img = await fileToImage(f)
    setShot(cropTo45(img, img.naturalWidth, img.naturalHeight))
    URL.revokeObjectURL(img.src)
  }

  const flip = () => {
    const next = facing === 'user' ? 'environment' : 'user'
    setFacing(next)
    startCamera(next)
  }

  const post = (e: React.FormEvent) => {
    e.preventDefault()
    if (!shot || !name.trim()) return
    try {
      localStorage.setItem('ml-name', name.trim())
    } catch {
      /* ignore */
    }
    actions.addLens({ id: `l-${uid()}`, name: name.trim(), message: message.trim() || undefined, image: shot, filter, ink, at: Date.now(), mine: true })
    actions.close()
    actions.setView('signday')
    actions.toast('Signed and pinned 🖊️')
  }

  return (
    <Sheet
      onClose={() => {
        stopCamera()
        actions.close()
      }}
      label="Add your lens"
      className="max-w-3xl"
    >
      <form onSubmit={post} className="grid max-h-[94dvh] overflow-y-auto overscroll-contain rounded-t-[20px] bg-card sm:rounded-[20px] md:grid-cols-[1fr_1fr]">
        {/* viewfinder */}
        <div className="bg-[#14110e] p-4 sm:p-5">
          <div className="viewfinder relative mx-auto aspect-[4/5] w-full max-w-[360px] overflow-hidden rounded-md bg-black">
            {shot ? (
              <>
                <img src={shot} alt="Your shot" className="h-full w-full object-cover" style={{ filter: LENS_FILTERS[filter].css }} />
                <span className="signature-mark absolute bottom-4 left-4 right-4 truncate !text-4xl" style={{ color: ink }}>
                  {name || 'Your name'}
                </span>
              </>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={cx('h-full w-full object-cover transition-opacity', cam === 'live' ? 'opacity-100' : 'opacity-0', facing === 'user' && '-scale-x-100')}
                  style={{ filter: LENS_FILTERS[filter].css }}
                />
                {cam !== 'live' && (
                  <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
                    <div>
                      <p className="font-serif text-3xl italic">{cam === 'starting' ? 'Opening the lens…' : 'Say cheese.'}</p>
                      {cam === 'error' && <p className="mt-2 text-sm text-white/60">Camera unavailable or blocked. Upload a photo instead.</p>}
                      <div className="mt-5 flex flex-col items-center gap-2">
                        {cam !== 'error' && (
                          <button type="button" onClick={() => startCamera()} className="btn-primary h-11 px-5" disabled={cam === 'starting'}>
                            <Camera size={16} /> Open camera
                          </button>
                        )}
                        <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-medium text-white/85 hover:bg-white/10">
                          <ImageUp size={15} /> Upload a photo
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {count > 0 && <div className="absolute inset-0 grid place-items-center font-serif text-[120px] italic text-white drop-shadow-lg">{count}</div>}
              </>
            )}
            <span className="vf-corner left-3 top-3" />
            <span className="vf-corner right-3 top-3 rotate-90" />
            <span className="vf-corner bottom-3 right-3 rotate-180" />
            <span className="vf-corner bottom-3 left-3 -rotate-90" />
            {flash && <div className="lens-flash absolute inset-0 bg-white" />}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />

          {/* camera controls */}
          <div className="mx-auto mt-4 flex max-w-[360px] items-center justify-between text-white">
            {shot ? (
              <button
                type="button"
                onClick={() => {
                  setShot(null)
                  startCamera()
                }}
                className="lens-ctl"
              >
                <RotateCcw size={16} /> Retake
              </button>
            ) : (
              <button type="button" onClick={() => setSelfTimer((t) => !t)} className={cx('lens-ctl', selfTimer && '!bg-white !text-black')} aria-pressed={selfTimer}>
                <Timer size={16} /> 3s
              </button>
            )}
            {!shot && (
              <button type="button" onClick={shoot} disabled={cam !== 'live' || count > 0} className="shutter" aria-label="Take photo">
                <span />
              </button>
            )}
            {shot ? (
              <button type="button" onClick={() => fileRef.current?.click()} className="lens-ctl">
                <ImageUp size={16} /> Upload
              </button>
            ) : (
              <button type="button" onClick={flip} disabled={cam !== 'live'} className="lens-ctl disabled:opacity-40" aria-label="Flip camera">
                <RefreshCcw size={16} /> Flip
              </button>
            )}
          </div>

          {/* film stocks */}
          <div className="no-scrollbar mx-auto mt-4 flex max-w-[360px] gap-2 overflow-x-auto">
            {(Object.keys(LENS_FILTERS) as LensFilter[]).map((f) => (
              <button type="button" key={f} onClick={() => setFilter(f)} className={cx('shrink-0 text-center', filter === f ? 'text-white' : 'text-white/50')}>
                <span className={cx('block h-14 w-12 overflow-hidden rounded-md border-2', filter === f ? 'border-[#FF8A5B]' : 'border-transparent')}>
                  {shot ? (
                    <img src={shot} alt="" className="h-full w-full object-cover" style={{ filter: LENS_FILTERS[f].css }} />
                  ) : (
                    <span className="block h-full w-full bg-gradient-to-br from-[#E2552F] via-[#F2B544] to-[#7FA7C9]" style={{ filter: LENS_FILTERS[f].css }} />
                  )}
                </span>
                <span className="mt-1 block font-mono text-[9px] uppercase tracking-wider">{LENS_FILTERS[f].label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* signature details */}
        <div className="grid content-start gap-4 p-5 sm:p-6">
          <div>
            <p className="eyebrow">Signature Day</p>
            <h2 className="font-serif text-4xl italic leading-none">Sign it.</h2>
            <p className="mt-2 text-sm text-ink-soft">Your photo with your name across it, the way you'd sign a shirt.</p>
          </div>
          <label className="field">
            <span>Your name (this is your signature)</span>
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 24))} placeholder="Your name" required className="!font-hand !text-2xl" />
          </label>
          <label className="field">
            <span>A line to remember you by</span>
            <input value={message} onChange={(e) => setMessage(e.target.value.slice(0, 60))} placeholder="Find me at table 7 in 10 years" />
          </label>
          <div className="field">
            <span>Marker colour</span>
            <div className="flex gap-2">
              {INKS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setInk(c)}
                  className={`h-8 w-8 rounded-full transition ${ink === c ? 'scale-110 ring-2 ring-offset-2 ring-offset-card' : 'opacity-75'}`}
                  style={{ background: c, ['--tw-ring-color' as string]: c }}
                  aria-label={`Ink ${c}`}
                />
              ))}
            </div>
          </div>
          <button disabled={!shot || !name.trim()} className="btn-primary mt-2 h-12 w-full disabled:opacity-40">
            🖊️ Sign &amp; pin it
          </button>
          {!shot && <p className="text-center text-xs text-ink-faint">Take or upload a photo first</p>}
        </div>
      </form>
    </Sheet>
  )
}
