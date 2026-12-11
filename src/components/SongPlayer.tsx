import { Music, Pause, Play } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { songProgress, toggleSong, useSongPlayer } from '../lib/songPlayer'
import type { PassportSong } from '../lib/songs'

// The song of a person in their passport, as a little record player: the cover on a spinning disc while it plays, the title and the artist, a round
// play / pause button, the bars of sound that dance and a line that fills as the 30 s go by. There is no volume slider: the buttons of the phone are
// the volume. The preview lasts 30 s and loops.
export default function SongPlayer({ song }: { song: PassportSong | null | undefined }) {
  const player = useSongPlayer()
  const bar = useRef<HTMLElement | null>(null)
  const playing = Boolean(song) && player.playing && player.src === song?.preview
  useEffect(() => {
    if (!playing) return
    let frame = 0
    const tick = () => {
      bar.current?.style.setProperty('--played', `${(songProgress() * 100).toFixed(1)}%`)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])
  if (!song) return <p className="song-empty">Sin canción todavía</p>
  return (
    <div className={`song-player${playing ? ' playing' : ''}`}>
      <span className="song-disc" aria-hidden="true">
        {song.cover ? <img className="song-cover" src={song.cover} alt="" width={64} height={64} /> : <span className="song-cover empty"><Music size={22} /></span>}
      </span>
      <div className="song-info">
        <small className="song-label mono">Tu canción</small>
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </div>
      <button type="button" className="song-play ghost" aria-label={playing ? `Pausar ${song.title}` : `Escuchar ${song.title}`} aria-pressed={playing} onClick={() => toggleSong(song.preview)}>
        {playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
      </button>
      <i className="song-bars" aria-hidden="true">
        <b /><b /><b /><b /><b />
      </i>
      <i className="song-line" aria-hidden="true" ref={bar}>
        <b />
      </i>
      <p className="song-note">
        Fragmento de 30 s
        {song.url && (
          <>
            {' · '}
            <a href={song.url} target="_blank" rel="noopener noreferrer">Escúchala completa</a>
          </>
        )}
        {player.failed && player.src === song.preview && ' · No se pudo reproducir'}
      </p>
    </div>
  )
}
