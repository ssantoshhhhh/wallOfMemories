import { Pause, Play, SkipForward } from 'lucide-react'
import { music, playlist, useMusic } from '../lib/music'
import { mascot } from '../lib/mascot'

/** Round vinyl play/pause that lives in the dock (+ a skip button once there's more than one song). */
export function MusicButton() {
  const { playing, index } = useMusic()
  const song = playlist[index]
  if (!song) return null
  const label = `${song.title}${song.film ? ` · ${song.film}` : ''}`
  return (
    <>
      <button
        onClick={() => {
          if (!playing) mascot.say('music')
          music.toggle()
        }}
        data-music
        className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full"
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        title={playing ? `Now playing: ${label}` : `Play: ${label}`}
      >
        <span className={`vinyl absolute inset-0.5 rounded-full ${playing ? 'is-spinning' : ''}`} />
        <span className="relative text-white">{playing ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" className="ml-px" />}</span>
      </button>
      {playlist.length > 1 && (
        <button onClick={music.next} data-music className="grid h-10 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:text-ink" aria-label="Next song" title="Next song">
          <SkipForward size={15} />
        </button>
      )}
    </>
  )
}
