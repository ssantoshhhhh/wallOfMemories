import type { Member } from './types'
import roster from '../assets/names.json'
import photos from './photos.json'
import { nicknames, photoFocus } from './overrides'

/**
 * The class, straight from src/assets/names.json.
 * Photos come from src/assets/Images. Run `python3 scripts/process-photos.py`
 * after adding photos, and it regenerates public/people/* and photos.json.
 */
const manifest = photos as Record<string, { photo?: boolean; childhood?: number; short?: string }>

const titleCase = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w.length === 1 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ')

export const members: Member[] = (roster as { name: string; regd_number: string }[])
  .filter((r) => r.name?.trim())
  .map((r) => {
    const regd = r.regd_number.trim().toUpperCase()
    const has = manifest[regd] ?? {}
    return {
      id: regd.toLowerCase(),
      regd,
      name: titleCase(r.name),
      nickname: nicknames[regd] ?? has.short,
      focus: photoFocus[regd],
      photo: has.photo ? `/people/${regd}.jpg` : undefined,
      thumb: has.photo ? `/people/thumb/${regd}.jpg` : undefined,
      childhood: has.childhood ? { src: `/people/childhood/${regd}.jpg`, thumb: `/people/childhood/thumb/${regd}.jpg`, aspect: has.childhood } : undefined,
    }
  })

export const memberById = new Map(members.map((m) => [m.id, m]))
