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
 * Our soundtrack. Every audio file in  src/assets/audios/  is played (mp3, m4a, aac, ogg or wav);
 * a random one starts when the site opens, softly, and the rest follow in turn.
 * Titles come from the file names ("o my friend.mp3" → "O My Friend"). To give a song a nicer
 * title or a film name, add it here with `file` = its file name without the extension, e.g.
 *   { title: 'O My Friend', film: 'Happy Days', artist: 'Mickey J. Meyer', file: 'o my friend' },
 * Only add audio you have the right to share — this site is public.
 */
export const songs: Song[] = []

/** plays when there are no audio files at all */
export const fallbackSong: Song = { title: 'Campus Lights', artist: 'Memory Lane (live synth)', generated: true }
