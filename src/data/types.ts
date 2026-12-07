export type Tag =
  | 'Classroom'
  | 'Fest'
  | 'Trip'
  | 'Hostel'
  | 'Sports'
  | 'Hackathon'
  | 'Candid'
  | 'Farewell'

export interface Member {
  id: string
  /** registration number */
  regd?: string
  name: string
  nickname?: string
  /** URL or /public path. Falls back to an initials portrait. */
  photo?: string
  /** small version for grids & the wall */
  thumb?: string
  /** optional childhood photo (aspect = width / height) */
  childhood?: { src: string; aspect: number }
  quote?: string
  /** "Most likely to…" superlative */
  superlative?: string
  birthday?: string // MM-DD
  instagram?: string
}

export interface Memory {
  id: string
  title: string
  caption?: string
  date: string // YYYY-MM-DD
  tag: Tag
  image: string
  /** width / height */
  aspect: number
  people: string[] // member ids
  place?: string
  /** pinned by a visitor from this browser */
  local?: boolean
}

export interface Note {
  id: string
  text: string
  author: string
  color: 'sun' | 'sage' | 'sky' | 'rose'
}

export interface Song {
  title: string
  artist: string
  /** audio URL. Omit + set `generated` to use the built-in ambient synth. */
  src?: string
  generated?: boolean
}

export interface Signature {
  id: string
  from: string
  message: string
  ink: string
  at: number
}

export type ViewId = 'wall' | 'gallery' | 'timeline' | 'people' | 'whispers' | 'signday'

export type Paper = 'cream' | 'blush' | 'mint' | 'sky' | 'lilac'

/** An anonymous note. Deliberately stores nothing about the sender. */
export interface Whisper {
  id: string
  /** member id, or 'everyone' */
  to: string
  message: string
  paper: Paper
  /** optional teasing hint, e.g. "sits on the last bench" */
  hint?: string
  at: number
  /** sent from this device (lets the sender unsend) */
  mine?: boolean
}

export type LensFilter = 'none' | 'warm' | 'mono' | 'faded' | 'golden'

/** A Signature Day post: your photo + your name. */
export interface LensPost {
  id: string
  name: string
  message?: string
  image: string
  filter: LensFilter
  ink: string
  at: number
  mine?: boolean
}
