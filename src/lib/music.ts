import { useSyncExternalStore } from 'react'
import { fallbackSong, songs } from '../data/config'
import type { Song } from '../data/types'
import { Ambient } from './ambient'
import { actions } from './store'

/* ───────── playlist: only songs whose audio file is actually there ───────── */
const files = import.meta.glob('../assets/music/*.{mp3,m4a,aac,ogg,wav,MP3,M4A}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const byName = new Map(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase(), url]))

const titleFromFile = (name: string) => name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

function buildPlaylist(): Song[] {
  const used = new Set<string>()
  const list: Song[] = []
  for (const s of songs) {
    const key = s.file?.toLowerCase()
    if (s.src) list.push(s)
    else if (key && byName.has(key)) {
      used.add(key)
      list.push({ ...s, src: byName.get(key) })
    }
  }
  // files dropped in without a playlist entry still play
  for (const [name, url] of byName) if (!used.has(name)) list.push({ title: titleFromFile(name), artist: '', src: url })
  return list.length ? list : [fallbackSong]
}

export const playlist = buildPlaylist()

/* ───────── player ───────── */
type S = { index: number; playing: boolean; progress: number }
let s: S = { index: 0, playing: false, progress: 0 }
const ls = new Set<() => void>()
const set = (p: Partial<S>) => {
  s = { ...s, ...p }
  ls.forEach((l) => l())
}

const ambient = new Ambient()
let audio: HTMLAudioElement | null = null
let failures = 0

function el() {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'none'
    audio.addEventListener('ended', () => music.next())
    audio.addEventListener('playing', () => (failures = 0))
    // a broken file skips to the next song (but never loops forever)
    audio.addEventListener('error', () => {
      if (s.playing && ++failures < playlist.length) music.next()
      else set({ playing: false })
    })
    audio.addEventListener('timeupdate', () => {
      if (audio!.duration) set({ progress: audio!.currentTime / audio!.duration })
    })
  }
  return audio
}

const announce = (song: Song) => {
  if (!song.generated) actions.toast(`♪ ${song.title}${song.film ? ` · ${song.film}` : ''}`)
}

export const music = {
  play() {
    const song = playlist[s.index]
    if (!song) return
    if (song.generated || !song.src) {
      el().pause()
      ambient.start()
    } else {
      ambient.stop()
      const a = el()
      const fresh = a.src !== new URL(song.src, location.href).href
      if (fresh) a.src = song.src
      a.play().catch(() => set({ playing: false }))
      if (fresh) announce(song)
    }
    set({ playing: true })
  },
  pause() {
    ambient.stop()
    audio?.pause()
    set({ playing: false })
  },
  toggle() {
    if (s.playing) music.pause()
    else music.play()
  },
  select(i: number) {
    music.pause()
    set({ index: (i + playlist.length) % playlist.length, progress: 0 })
    music.play()
  },
  next() {
    music.select(s.index + 1)
  },
  prev() {
    music.select(s.index - 1)
  },
}

export function useMusic() {
  return useSyncExternalStore(
    (cb) => {
      ls.add(cb)
      return () => ls.delete(cb)
    },
    () => s,
  )
}
