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

export const songs: Song[] = [
  { title: 'Campus Lights', artist: 'Memory Lane (live synth)', generated: true },
  // Add your batch songs (mp3 / m4a URLs or files in /public/music):
  // { title: 'Our Song', artist: 'Someone', src: '/music/our-song.mp3' },
]
