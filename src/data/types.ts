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
  /** CSS object-position for cropping the portrait (default '50% 28%') */
  focus?: string
  /** optional childhood photo (aspect = width / height) */
  childhood?: { src: string; thumb: string; aspect: number }
}

export interface Song {
  title: string
  /** film / album, shown under the title */
  film?: string
  artist: string
  /** audio file in src/assets/music, without extension (e.g. 'dosti' → dosti.mp3 / dosti.m4a) */
  file?: string
  /** direct audio URL (alternative to `file`) */
  src?: string
  /** the built-in ambient synth (used when no real songs are available) */
  generated?: boolean
}

export type ViewId = 'wall' | 'people' | 'guess'
