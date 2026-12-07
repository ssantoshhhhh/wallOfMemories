
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const parseDate = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, (m || 1) - 1, day || 1)
}

export function formatDate(d: string) {
  const dt = parseDate(d)
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`
}

export function monthYear(d: string) {
  const dt = parseDate(d)
  return `${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`
}

/** Orange date-stamp like an old point-and-shoot: ’24 03 15 */
export function filmStamp(d: string) {
  const [y, m, day] = d.split('-')
  return `’${y.slice(2)} ${m} ${day}`
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

/** Names in the roster are surname-first ("Barakata Tarun Swamy") → the given name is "Tarun". */
export function firstName(name: string) {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length < 2) return parts[0] ?? name
  const skip = new Set(['sri', 'sai', 'naga', 'venkata', 'satya', 'lakshmi'])
  const given = parts.slice(1).filter((p) => p.replace(/\./g, '').length > 2)
  return given.find((p) => !skip.has(p.toLowerCase())) ?? given[0] ?? parts[1]
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

/** Resize an uploaded image to a JPEG data URL (keeps IndexedDB small). */
export function compressImage(file: File, max = 1400): Promise<{ url: string; aspect: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const src = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      c.getContext('2d')!.drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(src)
      resolve({ url: c.toDataURL('image/jpeg', 0.84), aspect: w / h })
    }
    img.onerror = reject
    img.src = src
  })
}
