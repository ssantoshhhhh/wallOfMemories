/**
 * Smaller image for thumbnails. Picsum demo URLs get a resized variant;
 * your own images pass through unchanged (resize them at upload / build time).
 */
export function thumb(url: string, width = 480) {
  const m = url.match(/^(https:\/\/picsum\.photos\/seed\/[^/]+)\/(\d+)\/(\d+)$/)
  if (!m) return url
  const [, base, w, h] = m
  const scale = width / Number(w)
  return `${base}/${width}/${Math.round(Number(h) * scale)}`
}
