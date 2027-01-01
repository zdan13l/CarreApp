import { AudioLines, Music } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { songProgress, useSongPlayer } from '../lib/songPlayer'
import type { PassportSong } from '../lib/songs'

// The song of a person, present on EVERY page of their passport without taking any of its space: a round button in the bar (the cover on a little
// disc that spins and a ring that fills as the 30 s go by). From any page it opens the window of the song (`SongWindow`), where it is paused or
// listened to whole; nothing else shows up when the music starts or stops.
// There is no volume slider: the buttons of the phone are the volume. The preview lasts 30 s and loops.
export default function SongPill({ song, onOpen }: { song: PassportSong | null | undefined; onOpen: () => void }) {
  const player = useSongPlayer()
  const chip = useRef<HTMLButtonElement | null>(null)
  const preview = song?.preview ?? null
  const playing = preview !== null && player.playing && player.src === preview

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
  return (
    <button ref={chip} type="button" className={`song-chip ghost${playing ? ' playing' : ''}`} aria-label={`Abrir tu canción: ${song.title}`} aria-haspopup="dialog" onClick={onOpen}>
      <span className="song-chip-disc" aria-hidden="true">{song.cover ? <img src={song.cover} alt="" width={40} height={40} /> : <Music size={16} />}</span>
      <span className="song-chip-glyph" aria-hidden="true">{playing ? <AudioLines size={11} /> : <Music size={11} />}</span>
    </button>
  )
}
