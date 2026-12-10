/**
 * ─────────────────────────────────────────────────────────────
 *  Everything about YOUR batch lives here.
 *  The class list & photos come from src/assets (see README).
 * ─────────────────────────────────────────────────────────────
 */
import type { Song } from './types'

export const site = {
  name: 'Memory Lane',
  batch: 'Class of 2027',
  college: 'Your College of Engineering',
  department: 'Computer Science · Section A',
  tagline: 'Four years, developed and pinned.',
}

/**
 * Our soundtrack: Telugu songs about friendship, college and growing up.
 *
 * To make a song play, drop its audio file into  src/assets/music/  named after `file`
 * (mp3, m4a, aac, ogg or wav), e.g.  src/assets/music/dosti.mp3 . Songs without a file are
 * skipped automatically, and any extra file you drop in is added to the end of the playlist.
 * Only add audio you have the right to share — this site is public.
 */
export const songs: Song[] = [
  { title: 'Dosti', film: 'RRR', artist: 'M. M. Keeravaani', file: 'dosti' },
  { title: 'Trend Marina Friend Marade', film: 'Unnadi Okate Zindagi', artist: 'Devi Sri Prasad', file: 'trend-marina-friend-marade' },
  { title: 'Musthafa Musthafa', film: 'Prema Desam', artist: 'A. R. Rahman', file: 'musthafa-musthafa' },
  { title: 'Okkate Life', film: 'Oopiri', artist: 'Gopi Sundar', file: 'okkate-life' },
  { title: 'Life of Ram', film: 'Jaanu', artist: 'Govind Vasantha', file: 'life-of-ram' },
]

/** plays when none of the songs above has a file yet */
export const fallbackSong: Song = { title: 'Campus Lights', artist: 'Memory Lane (live synth)', generated: true }
