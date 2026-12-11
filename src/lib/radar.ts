// The Radar of the coordinator: with ~22 groups walking at once a single map of pins is not readable, so every group is turned into ONE
// row with its state (late, walking, at the gate, landed) and its signal (the GPS of its designated runner), the list is ordered by urgency
// and the map shows what is asked for: everything, one group with its way to the base, or ONE base with the two groups that go there.
// Everything here is pure: the screen only reads the data and draws what this file decides.
import type { LateTeam } from './delays'
import { airportCode, flightOf, type JourneyMatch } from './flight'
import { distanceMeters } from './geo'
import type { LngLat } from './mapbox'

/** No position for this long and the group counts as «sin señal» (app closed, screen off or no data). */
export const STALE_AFTER_MS = 2 * 60 * 1000

export type Signal = 'ok' | 'stale' | 'none'
export type RadarState = 'late' | 'en-ruta' | 'en-puerta' | 'aterrizado' | 'sin-itinerario'

export interface RadarTeam {
  id: string
  name: string
  code: string // JV 213
  short: string // 213, what the pin says
  photo: string | null
  state: RadarState
  signal: Signal
  lat: number | null
  lng: number | null
  ago: string | null // «hace 40 s»: how old the position is
  destId: string | null // the base it walks to or plays at (null once landed)
  fromId: string | null // the base of its last finished match: where the walk to destId began (null before its first match)
  matchId: string | null
  lateMin: number | null // minutes since it left, when it is late
  maxMin: number | null // the time allowed for the leg
  meters: number | null // from its position to the base
}

export interface RadarBase {
  id: string
  name: string
  code: string
  lat: number | null
  lng: number | null
  heading: string[] // the groups that go to this base now
}

export type RadarFilter = 'todos' | 'demora' | 'sin-senal' | 'en-ruta' | 'en-puerta'
export type Focus = { kind: 'team'; id: string } | { kind: 'base'; id: string } | null

export interface RadarMarker {
  id: string
  lng: number
  lat: number
  label: string
  kind: 'base' | 'team' | 'target'
  code?: string
  tone?: 'ok' | 'late' | 'stale' | 'gate'
  selected?: boolean
  photo?: string | null
  stale?: boolean
  late?: boolean
  focus?: Focus // what tapping it does
}

const numberOf = (code: string) => code.replace(/^\D+/, '')

/** «hace 40 s» / «hace 3 min» / «hace 2 h», counted from `now`. */
export function agoText(updatedAt: string, now: number): string {
  const seconds = Math.max(0, Math.round((now - new Date(updatedAt).getTime()) / 1000))
  if (seconds < 60) return `hace ${seconds} s`
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `hace ${minutes} min` : `hace ${Math.round(minutes / 60)} h`
}

/** Every group as a row of the Radar. `locations`: only the positions that are still worth showing (the screen drops the old ones). */
export function radarTeams(input: {
  teams: { id: string; name: string; photo_path?: string | null }[]
  matches: JourneyMatch[]
  bases: { id: string; lat: number | null; lng: number | null }[]
  locations: Map<string, { lat: number; lng: number; updated_at: string }>
  late: LateTeam[]
  codes: Map<string, string>
  now: number
  photoUrl?: (path: string | null) => string | null
}): RadarTeam[] {
  const base = new Map(input.bases.map((b) => [b.id, b]))
  const lateBy = new Map(input.late.map((l) => [l.teamId, l]))
  const rows = input.teams.map((t): RadarTeam => {
    const flight = flightOf(t.id, input.matches)
    const loc = input.locations.get(t.id) ?? null
    const lateInfo = lateBy.get(t.id) ?? null
    const signal: Signal = !loc ? 'none' : input.now - new Date(loc.updated_at).getTime() > STALE_AFTER_MS ? 'stale' : 'ok'
    const dest = flight.current ? (base.get(flight.current.base_id) ?? null) : null
    const before = flight.current ? input.matches.filter((m) => (m.team_a === t.id || m.team_b === t.id) && m.status === 'finished' && m.round_number < flight.current!.round_number).sort((a, b) => b.round_number - a.round_number)[0] : undefined
    const state: RadarState = flight.state === 'en-ruta' && lateInfo ? 'late' : flight.state
    const code = input.codes.get(t.id) ?? ''
    return {
      id: t.id,
      name: t.name,
      code,
      short: numberOf(code),
      photo: input.photoUrl ? input.photoUrl(t.photo_path ?? null) : null,
      state,
      signal,
      lat: loc?.lat ?? null,
      lng: loc?.lng ?? null,
      ago: loc ? agoText(loc.updated_at, input.now) : null,
      destId: flight.current?.base_id ?? null,
      fromId: before?.base_id ?? null,
      matchId: flight.current?.id ?? null,
      lateMin: lateInfo?.elapsedMin ?? null,
      maxMin: lateInfo?.maxMin ?? null,
      meters: loc && dest && dest.lat !== null && dest.lng !== null ? distanceMeters([loc.lng, loc.lat], [dest.lng, dest.lat]) : null,
    }
  })
  return rows.sort((a, b) => urgency(a) - urgency(b) || a.name.localeCompare(b.name, 'es'))
}

/** The order of the list: what needs the coordinator first. */
export function urgency(t: RadarTeam): number {
  if (t.state === 'late') return 0
  if (t.state === 'en-ruta') return t.signal === 'ok' ? 2 : 1
  if (t.state === 'en-puerta') return 3
  return t.state === 'aterrizado' ? 4 : 5
}

/** Groups that are out in the field: the ones whose signal matters. */
const afield = (t: RadarTeam) => t.state === 'late' || t.state === 'en-ruta' || t.state === 'en-puerta'

export function passesFilter(t: RadarTeam, f: RadarFilter): boolean {
  if (f === 'demora') return t.state === 'late'
  if (f === 'sin-senal') return afield(t) && t.signal !== 'ok'
  if (f === 'en-ruta') return t.state === 'late' || t.state === 'en-ruta'
  if (f === 'en-puerta') return t.state === 'en-puerta'
  return true
}

export function filterCounts(teams: RadarTeam[]): Record<RadarFilter, number> {
  const count = (f: RadarFilter) => teams.filter((t) => passesFilter(t, f)).length
  return { todos: teams.length, demora: count('demora'), 'sin-senal': count('sin-senal'), 'en-ruta': count('en-ruta'), 'en-puerta': count('en-puerta') }
}

/** The bases with the groups that go to each one now (the two of its cruce). */
export function radarBases(bases: { id: string; name: string; lat: number | null; lng: number | null }[], teams: RadarTeam[]): RadarBase[] {
  return bases.map((b) => ({ ...b, code: airportCode(b.name), heading: teams.filter((t) => t.destId === b.id).map((t) => t.id) }))
}

/** The rows of the list: the filter, and when a base is chosen only the groups that go there. */
export function listedTeams(teams: RadarTeam[], filter: RadarFilter, focus: Focus, bases: RadarBase[]): RadarTeam[] {
  if (focus?.kind === 'base') {
    const heading = new Set(bases.find((b) => b.id === focus.id)?.heading ?? [])
    return teams.filter((t) => heading.has(t.id))
  }
  return teams.filter((t) => passesFilter(t, filter))
}

export const toneOf = (t: RadarTeam): RadarMarker['tone'] => (t.state === 'late' ? 'late' : t.signal !== 'ok' ? 'stale' : t.state === 'en-puerta' ? 'gate' : 'ok')

/** What the map draws. Without a focus: every base (by its code) and the groups of the filter. With a group: only it, its base and the way between them.
 *  With a base: only the base and the groups that go there. */
export function radarMarkers(input: { teams: RadarTeam[]; bases: RadarBase[]; filter: RadarFilter; focus: Focus }): { markers: RadarMarker[]; route: LngLat[] | null } {
  const { teams, bases, filter, focus } = input
  const located = (b: RadarBase): b is RadarBase & { lat: number; lng: number } => b.lat !== null && b.lng !== null
  const placed = (t: RadarTeam): t is RadarTeam & { lat: number; lng: number } => t.lat !== null && t.lng !== null
  const teamMarker = (t: RadarTeam & { lat: number; lng: number }, selected: boolean): RadarMarker => ({
    id: `t-${t.id}`, lng: t.lng, lat: t.lat, label: `${t.code} · ${t.name}`, kind: 'team', code: t.short, tone: toneOf(t), selected, photo: selected ? t.photo : null,
    stale: t.signal === 'stale', late: t.state === 'late', focus: { kind: 'team', id: t.id },
  })
  const baseMarker = (b: RadarBase & { lat: number; lng: number }, target: boolean): RadarMarker => ({
    id: `b-${b.id}`, lng: b.lng, lat: b.lat, label: target ? `${b.code} · ${b.name}` : b.code, kind: target ? 'target' : 'base', focus: { kind: 'base', id: b.id },
  })

  if (focus?.kind === 'team') {
    const t = teams.find((x) => x.id === focus.id)
    const b = t ? bases.find((x) => x.id === t.destId) : undefined
    const markers: RadarMarker[] = []
    if (t && placed(t)) markers.push(teamMarker(t, true))
    if (b && located(b)) markers.push(baseMarker(b, true))
    const route: LngLat[] | null = t && placed(t) && b && located(b) ? [[t.lng, t.lat], [b.lng, b.lat]] : null
    return { markers, route }
  }
  if (focus?.kind === 'base') {
    const b = bases.find((x) => x.id === focus.id)
    const markers: RadarMarker[] = []
    if (b && located(b)) markers.push(baseMarker(b, true))
    for (const t of teams) if (b?.heading.includes(t.id) && placed(t)) markers.push(teamMarker(t, false))
    return { markers, route: null }
  }
  const markers: RadarMarker[] = [...bases.filter(located).map((b) => baseMarker(b, false))]
  for (const t of teams) if (placed(t) && passesFilter(t, filter) && afield(t)) markers.push(teamMarker(t, false))
  return { markers, route: null }
}

/** The groups that are late, then the ones that do not send a position: what the coordinator has to look at. */
export function radarConcerns(teams: RadarTeam[]): { late: RadarTeam[]; noSignal: RadarTeam[] } {
  return { late: teams.filter((t) => t.state === 'late'), noSignal: teams.filter((t) => afield(t) && t.signal !== 'ok') }
}
