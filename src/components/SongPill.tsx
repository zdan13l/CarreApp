import { AudioLines, Music, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { songProgress, toggleSong, useSongPlayer } from '../lib/songPlayer'
import type { PassportSong } from '../lib/songs'

// The song of a person, present on EVERY page of their passport without taking any of its space. It has two forms:
//   the chip     a round button in the bar of the passport (the cover on a little disc that spins and a ring that fills as the 30 s go by): from any
//                page it opens the window of the song (`SongWindow`), where it is paused or listened to whole.
//   the notice   a notification that slides down from the bar when the music starts or stops and goes away by itself after a few seconds: what is
//                playing, the bars of sound and a button.
// There is no volume slider: the buttons of the phone are the volume. The preview lasts 30 s and loops.
const NOTICE_MS = 4200

export default function SongPill({ song, onOpen }: { song: PassportSong | null | undefined; onOpen: () => void }) {
  const player = useSongPlayer()
  const chip = useRef<HTMLButtonElement | null>(null)
  const [notice, setNotice] = useState(false)
  const preview = song?.preview ?? null
  const playing = preview !== null && player.playing && player.src === preview
  const failed = preview !== null && player.failed && player.src === preview

  // the notice shows when the song starts, stops or fails, and takes itself down
  useEffect(() => {
    if (!preview) return
    setNotice(true)
    const t = window.setTimeout(() => setNotice(false), NOTICE_MS)
    return () => window.clearTimeout(t)
  }, [preview, playing, failed])

  // the ring around the chip follows the song
  useEffect(() => {
    if (!playing) return
    let frame = 0
    const tick = () => {
      chip.current?.style.setProperty('--played', `${(songProgress() * 100).toFixed(1)}%`)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  if (!song) return null
  const cover = song.cover ? <img src={song.cover} alt="" width={40} height={40} /> : <Music size={16} aria-hidden="true" />
  const label = playing ? `Pausar ${song.title}` : `Escuchar ${song.title}`
  return (
    <>
      <button ref={chip} type="button" className={`song-chip ghost${playing ? ' playing' : ''}`} aria-label={`Abrir tu canción: ${song.title}`} aria-haspopup="dialog" onClick={onOpen}>
        <span className="song-chip-disc" aria-hidden="true">{cover}</span>
        <span className="song-chip-glyph" aria-hidden="true">{playing ? <AudioLines size={11} /> : <Music size={11} />}</span>
      </button>
      {notice && (
        <div className={`song-toast${playing ? ' playing' : ''}`} role="status">
          <span className="song-toast-disc" aria-hidden="true">{cover}</span>
          <span className="song-toast-info">
            <small className="mono">{failed ? 'No se pudo reproducir' : playing ? 'Tu canción' : 'Tu canción · en pausa'}</small>
            <strong>{song.title}</strong>
            <span>{song.artist}</span>
          </span>
          <i className="song-toast-bars" aria-hidden="true">
            <b /><b /><b /><b />
          </i>
          <button type="button" className="song-toast-btn ghost" aria-label={label} onClick={() => toggleSong(song.preview)}>
            {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
        </div>
      )}
    </>
  )
}
