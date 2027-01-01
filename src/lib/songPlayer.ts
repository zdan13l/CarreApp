import { useSyncExternalStore } from 'react'

// ONE player for the whole app (a passport never plays two songs at once): the 30 s preview in a loop, with play and pause. The volume is the one of the phone (no slider).
// The browser only lets sound start after a tap, so `playSong` is called from a tap (opening the cover of the passport, a play button).
interface State {
  src: string | null
  playing: boolean
  failed: boolean
}

let audio: HTMLAudioElement | null = null
let state: State = { src: null, playing: false, failed: false }
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function ensure(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio()
    audio.loop = true
    audio.preload = 'none'
    audio.addEventListener('play', () => set({ playing: true, failed: false }))
    audio.addEventListener('pause', () => set({ playing: false }))
    audio.addEventListener('error', () => set({ playing: false, failed: true }))
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio?.pause() // the music stops when the phone is locked or the tab is left
    })
  }
  return audio
}

/** Starts a preview (call it from a tap). Resolves false when the browser refused. */
export async function playSong(src: string): Promise<boolean> {
  const a = ensure()
  if (state.src !== src) {
    a.src = src
    set({ src })
  }
  try {
    await a.play()
    return true
  } catch {
    set({ playing: false, failed: true })
    return false
  }
}

export function toggleSong(src: string) {
  if (state.src === src && state.playing) audio?.pause()
  else void playSong(src)
}

export function stopSong() {
  audio?.pause()
}

export function useSongPlayer(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

/** How far the preview has played, from 0 to 1 (0 when nothing is loaded). */
export function songProgress(): number {
  if (!audio || !audio.duration || !Number.isFinite(audio.duration)) return 0
  return Math.min(1, audio.currentTime / audio.duration)
}

/** Where a preview is, in seconds, and how long it lasts (30 while it has not been loaded). */
export function songTime(src: string): { at: number; of: number } {
  const loaded = audio && state.src === src && Number.isFinite(audio.duration) && audio.duration > 0
  return loaded ? { at: audio!.currentTime, of: audio!.duration } : { at: 0, of: 30 }
}
