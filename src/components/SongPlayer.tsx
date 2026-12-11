import { Music, Pause, Play } from 'lucide-react'
import { toggleSong, useSongPlayer } from '../lib/songPlayer'
import type { PassportSong } from '../lib/songs'

// The song of a person in their passport: the cover, the title and the artist, play / pause and a link to the whole song. There is no volume slider:
// the buttons of the phone are the volume. The preview lasts 30 s and loops.
export default function SongPlayer({ song }: { song: PassportSong | null | undefined }) {
  const player = useSongPlayer()
  if (!song) return <p className="song-empty">Sin canción todavía</p>
  const playing = player.playing && player.src === song.preview
  return (
    <div className="song-player">
      {song.cover ? <img className="song-cover" src={song.cover} alt="" width={56} height={56} /> : <span className="song-cover empty" aria-hidden="true"><Music size={22} /></span>}
      <div className="song-info">
        <small className="song-label mono">Canción</small>
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </div>
      <button type="button" className="song-play" aria-label={playing ? `Pausar ${song.title}` : `Escuchar ${song.title}`} aria-pressed={playing} onClick={() => toggleSong(song.preview)}>
        {playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
      </button>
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
