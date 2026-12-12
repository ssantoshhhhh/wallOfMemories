import { useSyncExternalStore } from 'react'
import { fallbackSong, songs } from '../data/config'
import type { Song } from '../data/types'
import { Ambient } from './ambient'
import { actions } from './store'

/* ───────── playlist: every audio file in src/assets/audios (and src/assets/music) ───────── */
const files = import.meta.glob('../assets/{audios,music}/*.{mp3,m4a,aac,ogg,wav,MP3,M4A}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const byName = new Map(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase(), url]))

const titleFromFile = (name: string) => name.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase())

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
  // any file without a playlist entry still plays, titled after its file name
  for (const [name, url] of byName) if (!used.has(name)) list.push({ title: titleFromFile(name), artist: '', src: url })
  return list.length ? list : [fallbackSong]
}

export const playlist = buildPlaylist()

/* ───────── player ───────── */
/** how loud the music gets: soft background, never full volume */
const SOFT = 0.3
const FADE_IN = 4 // seconds: eases in slowly
const FADE_OUT = 0.6

type S = { index: number; playing: boolean; progress: number; time: number; duration: number }
// a random song each time the site is opened
let s: S = { index: Math.floor(Math.random() * playlist.length), playing: false, progress: 0, time: 0, duration: 0 }
const ls = new Set<() => void>()
const set = (p: Partial<S>) => {
  s = { ...s, ...p }
  ls.forEach((l) => l())
}

const ambient = new Ambient()
let audio: HTMLAudioElement | null = null
let failures = 0
let pauseTimer = 0
let userPaused = false

// volume goes through Web Audio: iPhones ignore `audio.volume`, but a gain node works everywhere
let actx: AudioContext | null = null
let gain: GainNode | null = null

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
      const d = audio!.duration
      if (d) set({ progress: audio!.currentTime / d, time: audio!.currentTime, duration: d })
    })
    audio.addEventListener('durationchange', () => {
      if (audio!.duration) set({ duration: audio!.duration })
    })
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (AC) {
      try {
        actx = new AC()
        gain = actx.createGain()
        gain.gain.value = 0
        actx.createMediaElementSource(audio).connect(gain).connect(actx.destination)
      } catch {
        actx = gain = null
      }
    }
    if (!gain) audio.volume = 0
  }
  return audio
}

/** smoothly move the volume to `to` over `secs` */
function fade(to: number, secs: number) {
  if (gain && actx) {
    const t = actx.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setValueAtTime(gain.gain.value, t)
    gain.gain.linearRampToValueAtTime(to, t + secs)
  } else if (audio) {
    // fallback (no Web Audio): step the element volume
    const a = audio
    const from = a.volume
    const t0 = performance.now()
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / (secs * 1000))
      a.volume = from + (to - from) * p
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
}

const announce = (song: Song) => {
  if (!song.generated) actions.toast(`♪ ${song.title}${song.film ? ` · ${song.film}` : ''}`)
}

export const music = {
  /** resolves true if music is actually audible (false = the browser blocked autoplay) */
  async play(): Promise<boolean> {
    const song = playlist[s.index]
    if (!song) return false
    clearTimeout(pauseTimer)
    userPaused = false
    if (song.generated || !song.src) {
      el().pause()
      ambient.start()
      set({ playing: true })
      return true
    }
    ambient.stop()
    const a = el()
    const fresh = a.src !== new URL(song.src, location.href).href
    if (fresh) a.src = song.src
    // without a user gesture `resume()` never settles (it just waits), so give it a moment, not forever
    const resumed = actx ? Promise.race([actx.resume().then(() => true), new Promise<boolean>((r) => setTimeout(() => r(false), 400))]) : Promise.resolve(true)
    try {
      await a.play()
    } catch {
      set({ playing: false })
      return false
    }
    if (actx && !(await resumed) && actx.state !== 'running') {
      // the audio element is allowed but Web Audio isn't yet: wait for a tap
      a.pause()
      set({ playing: false })
      return false
    }
    fade(SOFT, fresh ? FADE_IN : 1.2)
    if (fresh) announce(song)
    set({ playing: true })
    return true
  },
  pause(byUser = false) {
    if (byUser) userPaused = true
    ambient.stop()
    set({ playing: false })
    if (!audio) return
    fade(0, FADE_OUT)
    clearTimeout(pauseTimer)
    pauseTimer = window.setTimeout(() => audio?.pause(), FADE_OUT * 1000)
  },
  toggle() {
    if (s.playing) music.pause(true)
    else void music.play()
  },
  select(i: number) {
    clearTimeout(pauseTimer)
    audio?.pause()
    // the next song fades in from silence too
    if (gain && actx) {
      gain.gain.cancelScheduledValues(actx.currentTime)
      gain.gain.setValueAtTime(0, actx.currentTime)
    } else if (audio) audio.volume = 0
    ambient.stop()
    set({ index: (i + playlist.length) % playlist.length, progress: 0, time: 0, duration: 0 })
    void music.play()
  },
  next() {
    music.select(s.index + 1)
  },
  /** jump to a point in the song (0–1) */
  seek(fraction: number) {
    if (!audio || !audio.duration) return
    audio.currentTime = Math.max(0, Math.min(1, fraction)) * audio.duration
    set({ progress: fraction, time: audio.currentTime })
  },
  prev() {
    music.select(s.index - 1)
  },
  /**
   * Start the music when the site opens. Browsers only allow sound after the visitor interacts,
   * so if it's blocked, the song starts on the first tap / click / key press instead
   * (unless that tap is on the music button itself, or the visitor paused the music meanwhile).
   */
  autostart() {
    void music.play().then((ok) => {
      if (ok) return
      const evs = ['pointerup', 'keydown', 'touchend'] as const
      const go = (e: Event) => {
        evs.forEach((n) => window.removeEventListener(n, go, true))
        if ((e.target as Element | null)?.closest?.('[data-music]')) return // the button handles itself
        if (!userPaused && !s.playing) void music.play()
      }
      evs.forEach((n) => window.addEventListener(n, go, { capture: true, passive: true }))
    })
  },
}

const subscribe = (cb: () => void) => {
  ls.add(cb)
  return () => ls.delete(cb)
}
/** the music state; pass a selector to re-render only when that part changes (time ticks ~4×/s) */
export function useMusic(): S
export function useMusic<T>(sel: (s: S) => T): T
export function useMusic<T>(sel?: (s: S) => T) {
  return useSyncExternalStore(subscribe, () => (sel ? sel(s) : s))
}
