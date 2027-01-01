// The song of each person: a 30 second preview from the Apple Music (iTunes) catalogue, found with its public search (no account, no key) and
// saved in `passports.song` (migration 0042). Everything pure lives here so it can be tested without the network.
export interface PassportSong {
  id?: number | string
  title: string
  artist: string
  preview: string // the audio of 30 s
  cover?: string | null
  url?: string | null // the whole song, in Apple Music
}

interface ITunesResult {
  trackId?: number
  trackName?: string
  artistName?: string
  previewUrl?: string
  artworkUrl100?: string
  trackViewUrl?: string
}

/** Where the whole song is listened to: its page in Apple Music, or a search for it when it was saved without one. */
export const songLink = (song: PassportSong): string => song.url || `https://music.apple.com/co/search?term=${encodeURIComponent(`${song.title} ${song.artist}`)}`

/** The cover comes saved at 100 px: the same picture, big enough to be shown large. */
export const bigCover = (url: string): string => url.replace(/\/100x100bb\./, '/300x300bb.')

const SEARCH = 'https://itunes.apple.com/search'

export const toSong = (r: ITunesResult): PassportSong | null =>
  r.previewUrl && r.trackName && r.artistName
    ? { id: r.trackId, title: r.trackName.slice(0, 150), artist: r.artistName.slice(0, 150), preview: r.previewUrl, cover: r.artworkUrl100 ?? null, url: r.trackViewUrl ?? null }
    : null

const NOT_ANSWERING = 'No se pudo buscar la canción: Apple Music no respondió. Espera un minuto y prueba de nuevo.'

/** Looks a song up in the catalogue (the Colombian store first, then the American one: some songs are only in one). The Apple search limits each IP
 *  to about twenty a minute: callers that search many wait between calls. */
export async function searchSongs(term: string, limit = 6, signal?: AbortSignal): Promise<PassportSong[]> {
  const q = term.trim()
  if (!q) return []
  for (const country of ['CO', 'US']) {
    const params = new URLSearchParams({ term: q, media: 'music', entity: 'song', limit: String(limit), country })
    const res = await fetch(`${SEARCH}?${params}`, { signal })
    if (!res.ok) throw new Error(NOT_ANSWERING)
    const data = (await res.json()) as { results?: ITunesResult[] }
    const songs = (data.results ?? []).map(toSong).filter((s): s is PassportSong => s !== null)
    if (songs.length > 0) return songs
  }
  return []
}

/** The track a link of Apple Music points to (a song page, or an album page with ?i=track), with the store it is in. */
export function appleTrack(text: string): { id: string; country: string } | null {
  const raw = text.trim().match(/https?:\/\/\S+/i)?.[0]
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (!/^(music|itunes)\.apple\.com$/i.test(url.hostname)) return null
    const parts = url.pathname.split('/').filter(Boolean)
    const country = /^[a-z]{2}$/i.test(parts[0] ?? '') ? parts[0].toUpperCase() : 'US'
    const id = url.searchParams.get('i') ?? (parts.includes('song') ? parts[parts.length - 1] : null)
    return id && /^\d+$/.test(id) ? { id, country } : null
  } catch {
    return null
  }
}

/** One song by its id (what a link of Apple Music gives). */
export async function lookupSong(id: string, country: string, signal?: AbortSignal): Promise<PassportSong[]> {
  for (const c of [...new Set([country, 'US', 'CO'])]) {
    const res = await fetch(`https://itunes.apple.com/lookup?${new URLSearchParams({ id, country: c })}`, { signal })
    if (!res.ok) throw new Error(NOT_ANSWERING)
    const data = (await res.json()) as { results?: ITunesResult[] }
    const songs = (data.results ?? []).map(toSong).filter((s): s is PassportSong => s !== null)
    if (songs.length > 0) return songs
  }
  return []
}

/** What the coordi typed or pasted: a link of Apple Music finds that exact song; anything else is cleaned up and searched. */
export async function findSongs(term: string, limit = 6, signal?: AbortSignal): Promise<PassportSong[]> {
  const link = appleTrack(term)
  if (link) return lookupSong(link.id, link.country, signal)
  return searchSongs(cleanSongQuery(term) || term, limit, signal)
}

const fold = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const flat = (t: string) => fold(t).replace(/[^a-z0-9]/g, '')

export const isSongLink = (text: string) => /https?:\/\//i.test(text)

/** What somebody wrote in a form («Animals Maroon 5 (3:00)», «faded alan walker porque es música electrónica» with an emoji) cleaned up to search it. */
export function cleanSongQuery(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\p{Extended_Pictographic}|️|‍/gu, ' ')
    .replace(/\(?\b(?:min\.?\s*)?\d{1,2}:\d{2}\)?/gi, ' ')
    .replace(/\bporque\b.*$/i, ' ')
    .replace(/\b(?:(?:je){2,}j?|(?:ja){2,}j?|xd)\b/gi, ' ')
    .replace(/\s[:;][a-z)(]\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Is the first result plausibly what they wrote? True when what they wrote contains the title of the song (a human still listens to it). */
export function looksRight(wrote: string, song: PassportSong): boolean {
  const title = flat(song.title.replace(/\(.*?\)|\[.*?\]/g, ''))
  return title.length >= 3 && flat(wrote).includes(title)
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
/** The pause between two searches so the catalogue does not refuse them. */
export const SEARCH_GAP_MS = 3200
