import { ExternalLink, Music, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { songTime, stopSong, toggleSong, useSongPlayer } from '../lib/songPlayer'
import { bigCover, songLink, type PassportSong } from '../lib/songs'
import SealModal from './SealModal'

// The window of the person's song, opened from the disc in the bar of the passport: a boarding pass to listen to it. The 30 seconds are played and
// paused here; the stub leads to the whole song in Apple Music, outside the app.
const BARS = Array.from({ length: 36 }, (_, i) => 24 + Math.round(Math.abs(Math.sin(i * 1.7)) * 66) + (i % 5) * 2) // heights of the drawn wave, in %

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export default function SongWindow({ song, onClose }: { song: PassportSong; onClose: () => void }) {
  const player = useSongPlayer()
  const playing = player.playing && player.src === song.preview
  const failed = player.failed && player.src === song.preview
  const [time, setTime] = useState(() => songTime(song.preview))
  useEffect(() => {
    setTime(songTime(song.preview))
    if (!playing) return
    const timer = window.setInterval(() => setTime(songTime(song.preview)), 200)
    return () => window.clearInterval(timer)
  }, [playing, song.preview])
  const played = time.of ? time.at / time.of : 0

  return (
    <SealModal eyebrow="Pase de escucha" title="Tu canción" accent="var(--sticker-blue)" compact className="pp-window song-window" backdropClassName="over-passport" closeLabel="Cerrar" onClose={onClose}>
      <div className="sw-main">
        <div className="sw-track">
          <span className="sw-cover" aria-hidden="true">
            {song.cover ? <img src={bigCover(song.cover)} alt="" width={96} height={96} /> : <Music size={34} />}
          </span>
          <dl className="sw-data">
            <dt>Título</dt>
            <dd className="sw-title">{song.title}</dd>
            <dt>Artista</dt>
            <dd>{song.artist}</dd>
          </dl>
        </div>
        <div className="sw-wave" aria-hidden="true">
          {BARS.map((height, i) => (
            <i key={i} className={i / BARS.length < played ? 'on' : undefined} style={{ height: `${height}%` }} />
          ))}
        </div>
        <p className="sw-time">
          <span>{clock(time.at)}</span>
          <span>{clock(time.of)}</span>
        </p>
        <button type="button" className="sw-play" onClick={() => toggleSong(song.preview)}>
          {playing ? <Pause size={19} fill="currentColor" aria-hidden="true" /> : <Play size={19} fill="currentColor" aria-hidden="true" />}
          {playing ? 'Pausar' : 'Reproducir'}
        </button>
        {failed && (
          <p className="error" role="alert">
            No se pudo reproducir.
          </p>
        )}
      </div>
      <div className="sw-stub">
        <a className="sw-link" href={songLink(song)} target="_blank" rel="noopener noreferrer" onClick={stopSong}>
          Escuchar en Apple Music <ExternalLink size={17} aria-hidden="true" />
        </a>
        <p className="sw-note">La escuchas completa fuera de la app</p>
      </div>
    </SealModal>
  )
}
