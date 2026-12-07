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
}

export interface Song {
  title: string
  artist: string
  /** audio URL. Omit + set `generated` to use the built-in ambient synth. */
  src?: string
  generated?: boolean
}

export type ViewId = 'wall' | 'people'
