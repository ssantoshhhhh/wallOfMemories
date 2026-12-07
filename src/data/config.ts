/**
 * ─────────────────────────────────────────────────────────────
 *  Everything about YOUR batch lives here.
 *  Swap names, photos, memories & songs — the whole app follows.
 * ─────────────────────────────────────────────────────────────
 */
import type { Song, Tag } from './types'

export const site = {
  name: 'Memory Lane',
  batch: 'Class of 2027',
  college: 'Your College of Engineering',
  department: 'Computer Science · Section A',
  tagline: 'Four years, developed and pinned.',
  /** first day of college & graduation day — drives the countdown + timeline */
  start: '2023-08-14',
  end: '2027-05-29',
  /** the day everyone signs each other's shirts */
  signatureDay: '2027-05-09',
}

export const songs: Song[] = [
  { title: 'Campus Lights', artist: 'Memory Lane (live synth)', generated: true },
  // Add your batch songs (mp3 / m4a URLs or files in /public/music):
  // { title: 'Our Song', artist: 'Someone', src: '/music/our-song.mp3' },
]

export const tagMeta: Record<Tag, { emoji: string; color: string }> = {
  Classroom: { emoji: '📚', color: '#7FA7C9' },
  Fest: { emoji: '🎉', color: '#E2552F' },
  Trip: { emoji: '🚌', color: '#8FAE8B' },
  Hostel: { emoji: '🛏️', color: '#B48EAD' },
  Sports: { emoji: '🏏', color: '#F2B544' },
  Hackathon: { emoji: '💻', color: '#5E81AC' },
  Candid: { emoji: '📸', color: '#E79BA6' },
  Farewell: { emoji: '🎓', color: '#C9A227' },
}
