import { useSyncExternalStore } from 'react'
import { songs } from '../data/config'
import { Ambient } from './ambient'

type S = { index: number; playing: boolean; progress: number }
let s: S = { index: 0, playing: false, progress: 0 }
const ls = new Set<() => void>()
const set = (p: Partial<S>) => {
  s = { ...s, ...p }
  ls.forEach((l) => l())
}

const ambient = new Ambient()
let audio: HTMLAudioElement | null = null

function el() {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'none'
    audio.addEventListener('ended', () => music.next())
    audio.addEventListener('timeupdate', () => {
      if (audio!.duration) set({ progress: audio!.currentTime / audio!.duration })
    })
  }
  return audio
}

export const music = {
  play() {
    const song = songs[s.index]
    if (!song) return
    if (song.generated || !song.src) {
      el().pause()
      ambient.start()
    } else {
      ambient.stop()
      const a = el()
      if (a.src !== new URL(song.src, location.href).href) a.src = song.src
      a.play().catch(() => set({ playing: false }))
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
    set({ index: (i + songs.length) % songs.length, progress: 0 })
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
