import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * A photo that is uncovered by a diagonal halftone wipe: a band of dots sweeps from the
 * top-left corner, the photo showing through the dots, and the whole photo is left behind it.
 * Cards wipe in a diagonal wave across the screen.
 *
 * It's a CSS mask animated through one registered custom property (--wipe, see index.css), so
 * there's no canvas and no JavaScript per frame. It only runs on cards that are on screen, and
 * the mask is removed the moment the wipe ends.
 *
 * The wipe only plays inside a "reveal window": right after the site loads or a page opens
 * (see revealSoon). Photos that appear later (panning the wall) just show up.
 */
let revealUntil = 0
let revealBase = 0
/**
 * Open the reveal window: images that mount in the next `ms` milliseconds play the wipe.
 * A page's cards all mount in its first render, so the window can be short. `after` waits for
 * the page's own entrance animation to finish.
 */
export function revealSoon(ms = 700, after = 0) {
  revealUntil = performance.now() + ms
  revealBase = after
}

/* while the intro covers the screen, reveals wait (so they happen where people can see them) */
let gateOpen = true
const waiters: (() => void)[] = []
export function holdReveals() {
  gateOpen = false
}
export function releaseReveals() {
  gateOpen = true
  waiters.splice(0).forEach((f) => f())
}
const whenOpen = () => (gateOpen ? Promise.resolve() : new Promise<void>((r) => waiters.push(r)))

const WAVE_MS = 650 // diagonal stagger across the screen

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function RevealImg({
  src,
  alt,
  className = '',
  position,
  onError,
  background,
}: {
  src: string
  alt: string
  className?: string
  /** CSS object-position used for the crop */
  position?: string
  onError?: () => void
  /** optional low-res background (e.g. the thumb under a full-size photo) */
  background?: string
}) {
  const imgRef = useRef<HTMLImageElement>(null)
  // decided once, at mount: inside the reveal window → wipe, otherwise a plain soft fade
  const [wipe] = useState(() => performance.now() < revealUntil && !reduced())
  const timer = useRef(0)
  const started = useRef(false)

  useEffect(() => () => clearTimeout(timer.current), [])

  // layout effect = before the first paint: a cached photo (e.g. a card panning back into view)
  // must appear instantly, not fade in — a fade per remounted card makes panning heavy
  useLayoutEffect(() => {
    const img = imgRef.current
    if (!img) return
    if (img.complete && img.naturalWidth) {
      if (!wipe) img.dataset.ready = ''
      else start()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = () => {
    const img = imgRef.current
    if (!img || started.current || 'ready' in img.dataset) return
    started.current = true
    void whenOpen().then(() => run(img))
  }

  const run = (img: HTMLImageElement) => {
    const show = () => requestAnimationFrame(() => (img.dataset.ready = ''))
    if (!wipe) {
      img.decode().then(show, show)
      return
    }
    // one layout read per image (not per frame): is it on screen, and where (for the wave)
    const r = img.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || !r.width) {
      img.dataset.ready = ''
      return
    }
    const delay = revealBase + Math.max(0, Math.min(1, (r.left + r.top) / (innerWidth + innerHeight))) * WAVE_MS
    const go = () => {
      timer.current = window.setTimeout(() => {
        img.addEventListener('animationend', () => img.classList.remove('is-revealing'), { once: true })
        img.classList.add('is-revealing')
        img.dataset.ready = ''
      }, delay)
    }
    img.decode().then(go, go)
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className={`develop ${wipe ? 'is-wipe' : ''} ${className}`}
      draggable={false}
      loading="lazy"
      decoding="async"
      onLoad={start}
      onError={onError}
      style={{
        objectPosition: position,
        ...(background ? { backgroundImage: `url(${background})`, backgroundSize: 'cover', backgroundPosition: position ?? '50% 28%' } : null),
      }}
    />
  )
}
