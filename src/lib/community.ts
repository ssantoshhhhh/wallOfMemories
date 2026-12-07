import type { LensFilter, Paper } from '../data/types'

export const PAPERS: Record<Paper, { bg: string; swatch: string; label: string }> = {
  cream: { bg: 'var(--tint-cream)', swatch: '#F3EDDF', label: 'Cream' },
  blush: { bg: 'var(--tint-rose)', swatch: '#F2DADD', label: 'Blush' },
  mint: { bg: 'var(--tint-sage)', swatch: '#DCE7D7', label: 'Mint' },
  sky: { bg: 'var(--tint-sky)', swatch: '#D9E3EE', label: 'Sky' },
  lilac: { bg: 'var(--tint-lilac)', swatch: '#E2DBEE', label: 'Lilac' },
}

export const LENS_FILTERS: Record<LensFilter, { label: string; css: string }> = {
  none: { label: 'Original', css: 'none' },
  warm: { label: 'Warm 400', css: 'sepia(.22) saturate(1.25) contrast(1.05) brightness(1.03)' },
  golden: { label: 'Golden hour', css: 'sepia(.42) saturate(1.45) hue-rotate(-8deg) contrast(1.05)' },
  faded: { label: 'Faded', css: 'contrast(.86) brightness(1.1) saturate(.75)' },
  mono: { label: 'Mono', css: 'grayscale(1) contrast(1.18) brightness(1.04)' },
}

export function timeAgo(at: number) {
  const s = Math.max(1, Math.round((Date.now() - at) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Centre-crop any image/video frame to 4:5 and return a JPEG data URL. */
export function cropTo45(src: CanvasImageSource, sw: number, sh: number, mirror = false, maxW = 960) {
  const target = 4 / 5
  let cw = sw
  let ch = sh
  if (sw / sh > target) cw = sh * target
  else ch = sw / target
  const sx = (sw - cw) / 2
  const sy = (sh - ch) / 2
  const w = Math.min(maxW, Math.round(cw))
  const h = Math.round(w / target)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  if (mirror) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(src, sx, sy, cw, ch, 0, 0, w, h)
  return c.toDataURL('image/jpeg', 0.85)
}

export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}
