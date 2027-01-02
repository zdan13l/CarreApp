// The closing page of an induction: where the person's group arrived and how its matches went (migration 0077). The database only announces it
// once the Carrera is finished; these are the shapes, the words and the layout of the route, shared by the screen and the PDF.
import { airportCode } from './flight'

export type Outcome = 'won' | 'lost' | 'draw'
export interface ArrivalMatch {
  round: number
  base: string
  rival: string
  outcome: Outcome
}

export interface PassportResult {
  record_id: string
  announced: boolean
  team?: string | null
  place?: number | null // null for whoever did not walk with a group: they get the podium
  teams?: number
  matches?: ArrivalMatch[]
  podium?: { place: number; team: string }[]
  awards?: string[] // what was earned in the Carrera: 'barra', 'pregunta', 'minijuego', 'sweep', 'punctual', 'judge' (migration 0079)
}

export type Arrival = { state: 'announced'; result: PassportResult } | { state: 'pending' } | { state: 'none' }

/** What the closing page of one record can say. Before migration 0077 there are no results: the running induction waits for them. */
export function arrivalOf(results: PassportResult[] | null | undefined, recordId: string, running: boolean): Arrival {
  if (!results) return running ? { state: 'pending' } : { state: 'none' }
  const result = results.find((r) => r.record_id === recordId)
  if (!result) return { state: 'none' }
  return result.announced ? { state: 'announced', result } : { state: 'pending' }
}

export const NEOS_TITLE = 'Lo importante es servirle a los neos'
/** When the results are told: finishing is not enough to say «closing», which a coordi can do without announcing. */
export const WAITING_WHEN = 'Cuando la coordinación finalice la Carrera'
export const OUTCOME_WORD: Record<Outcome, string> = { won: 'Ganado', lost: 'Perdido', draw: 'Empatado' }

const countOf = (matches: ArrivalMatch[], outcome: Outcome) => matches.filter((m) => m.outcome === outcome).length
const wonText = (n: number) => `${n} ${n === 1 ? 'ganado' : 'ganados'}`
const lostText = (n: number) => `${n} ${n === 1 ? 'perdido' : 'perdidos'}`
const drawText = (n: number) => `${n} ${n === 1 ? 'empate' : 'empates'}`

/** The score of the Carrera in pieces: won, lost and, only if there were any, tied. */
export function tallyParts(matches: ArrivalMatch[]): { outcome: Outcome; text: string }[] {
  const draws = countOf(matches, 'draw')
  return [
    { outcome: 'won', text: wonText(countOf(matches, 'won')) },
    { outcome: 'lost', text: lostText(countOf(matches, 'lost')) },
    ...(draws ? [{ outcome: 'draw' as const, text: drawText(draws) }] : []),
  ]
}

export const tallyText = (matches: ArrivalMatch[]): string => tallyParts(matches).map((p) => p.text).join(' · ')

/** One base of the route. Without an outcome it only says that the group went through it: who won is still a secret. */
export interface RouteStop {
  round: number
  base: string
  outcome?: Outcome
}

/** The bases a runner's group has already gone through, from the stamps of that induction, while the results are not announced. */
export function walkedStops(stamps: { record_id: string; kind: string; base_name: string | null; round_number: number }[], recordId: string): RouteStop[] {
  return stamps
    .filter((s) => s.record_id === recordId && s.kind === 'visited')
    .sort((a, b) => a.round_number - b.round_number)
    .map((s) => ({ round: s.round_number, base: s.base_name ?? 'Base' }))
}

export const ROUTE_WIDTH = 300

/** The route: the bases in rows that snake, joined by a dashed line. Up to twelve stops say the name of their base; more only their mark. */
export function routeLayout(count: number) {
  const named = count <= 12
  const perRow = named ? 4 : 6
  const columns = Math.max(1, Math.min(perRow, count))
  const pitch = named ? 70 : 50
  const rows = Math.max(1, Math.ceil(count / perRow))
  const points = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow)
    const col = row % 2 ? columns - 1 - (i % perRow) : i % perRow
    return { x: columns === 1 ? ROUTE_WIDTH / 2 : Math.round(34 + (col * (ROUTE_WIDTH - 68)) / (columns - 1)), y: 21 + row * pitch }
  })
  const path = points
    .map((p, i) => {
      const prev = points[i - 1]
      if (!prev) return `M${p.x} ${p.y}`
      if (prev.y === p.y) return `L${p.x} ${p.y}`
      const bend = p.x > ROUTE_WIDTH / 2 ? p.x + 46 : p.x - 46 // the turn at the end of a row
      return `C${bend} ${prev.y} ${bend} ${p.y} ${p.x} ${p.y}`
    })
    .join('')
  return { points, path, named, height: 21 + (rows - 1) * pitch + (named ? 53 : 21) }
}

/** A base name in at most two short lines, to be read under its stop. */
export function baseLines(name: string, max = 11): string[] {
  const clip = (text: string) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)
  const lines: string[] = []
  for (const word of name.trim().split(/\s+/)) {
    const last = lines.length - 1
    if (last >= 0 && `${lines[last]} ${word}`.length <= max) lines[last] += ` ${word}`
    else lines.push(word)
  }
  return lines.length > 2 ? [clip(lines[0]), clip(`${lines[1]}…`.length > max ? `${lines[1].slice(0, max - 1)}…` : `${lines[1]}…`)] : lines.map(clip)
}

export type Metal = 'gold' | 'silver' | 'bronze'

/** The metal of a place: second is silver and third bronze; first, and everybody off the podium, keep the gold. */
export const podiumMetal = (place: number | null | undefined): Metal => (place === 2 ? 'silver' : place === 3 ? 'bronze' : 'gold')

/** The podium by steps: the groups that tie share their step. */
export function podiumSteps(podium: { place: number; team: string }[] | undefined): { place: number; teams: string[] }[] {
  const steps = new Map<number, string[]>()
  for (const p of podium ?? []) steps.set(p.place, [...(steps.get(p.place) ?? []), p.team])
  return [...steps].sort(([a], [b]) => a - b).map(([place, teams]) => ({ place, teams }))
}

/** What the medal says when it is not about a place. */
export interface MedalFace {
  top: string
  big: string
  bottom: string
}

export interface ArrivalService {
  face: MedalFace
  title: string
  rounds: number[] // the rounds a base attended, two groups in each
}

/**
 * The closing page of who did not compete: a base counts the groups it received (from its own stamps, so it is known before the
 * results) and the coordi the groups of the Carrera (announced with them). Null for a runner, or a base with no base.
 */
export function serviceOf(
  role: string,
  arrival: Arrival,
  stamps: { record_id: string; kind: string; base_name: string | null; round_number: number }[],
  recordId: string,
  baseName: string | null | undefined,
  term: string,
): ArrivalService | null {
  if (arrival.state === 'none') return null
  if (role === 'coordinator') {
    const teams = arrival.state === 'announced' ? arrival.result.teams : undefined
    const face = teams ? { top: 'COORDINASTE', big: String(teams), bottom: teams === 1 ? 'GRUPO' : 'GRUPOS' } : { top: 'COORDINASTE', big: term, bottom: 'INDUCCIÓN' }
    return { face, title: 'Tu Carrera', rounds: [] }
  }
  if (role !== 'base') return null
  const hosted = stamps.filter((s) => s.record_id === recordId && s.kind === 'hosted')
  const rounds = [...new Set(hosted.map((s) => s.round_number))].sort((a, b) => a - b)
  const name = (baseName ?? hosted[0]?.base_name)?.trim()
  if (!name) return null
  const face = rounds.length ? { top: 'RECIBISTE', big: String(rounds.length * 2), bottom: 'GRUPOS' } : { top: 'TU BASE', big: airportCode(name), bottom: term }
  return { face, title: /^base\b/i.test(name) ? name : `Base ${name}`, rounds }
}

/** Whether the closing page has a medal to show: a place, what a base or the coordi did or, while the results are a secret, the one a runner
 * with a group is waiting for. Whoever has no group nor base gets the seal of the induction, not a medal with a question mark. */
export const hasMedal = (role: string, arrival: Arrival, place: number | null, service: ArrivalService | null, teamName: string | null | undefined): boolean =>
  Boolean(place || service || (arrival.state === 'pending' && role === 'runner' && teamName))

/** The rounds of a base in one line, for when there are too many to draw one by one. */
export function roundsText(rounds: number[]): string {
  const straight = rounds.every((round, i) => i === 0 || round === rounds[i - 1] + 1)
  return straight ? `${rounds.length} rondas · de la ${rounds[0]} a la ${rounds[rounds.length - 1]}` : `${rounds.length} rondas`
}

// how wide each capital of the app's letter is, in ems (the ones missing take the width of an A)
const CAPITALS: Record<string, number> = { ' ': 0.24, A: 0.74, E: 0.64, I: 0.31, L: 0.6, M: 0.9, N: 0.77, O: 0.79, P: 0.67, R: 0.72, S: 0.67, T: 0.64, V: 0.71 }

export interface ArcLetter {
  char: string
  x: number
  y: number
  turn: number
}

/**
 * Words around a circle, letter by letter, over an arc of `spread` degrees at the top (or the bottom, still read from left to right).
 * A `textPath` drops whatever does not fit its path, and iPhone ignores the `textLength` that would squeeze it: each letter has its own place instead.
 */
export function arcLetters(words: string, { center = 75, radius, spread, bottom = false }: { center?: number; radius: number; spread: number; bottom?: boolean }): ArcLetter[] {
  const widths = [...words].map((char) => (CAPITALS[char] ?? 0.74) + 0.12)
  const total = widths.reduce((a, b) => a + b, 0)
  let walked = 0
  return [...words].flatMap((char, i) => {
    const degrees = ((walked + widths[i] / 2) / total - 0.5) * spread
    walked += widths[i]
    if (char === ' ') return []
    const a = (degrees * Math.PI) / 180
    const round = (n: number) => Math.round(n * 100) / 100
    return [{ char, x: round(center + radius * Math.sin(a)), y: round(center + (bottom ? 1 : -1) * radius * Math.cos(a)), turn: round(bottom ? -degrees : degrees) }]
  })
}
