// The closing of a carrera: before the coordinator finalizes it (it goes to the history with everything), what is still open? Cruces that were not
// finished (and what each one lacks), items that were voided, scores the coordinator corrected, and the podium with its ties (a tie is settled in real
// life, outside the app). Pure: the screens only draw what is decided here.
import { itemsOf } from './rest'
import { gap, type Gap } from './gaps'
import { ITEM_LABEL, type ScoreItem } from '../types'

export interface ClosureMatch {
  id: string
  round_number: number
  base_id: string
  team_a: string
  team_b: string
  status: string
  match_scores: { item: ScoreItem; winner_team_id: string | null; voided: boolean }[]
}

export interface ClosureStanding {
  teamId: string
  name: string
  points: number
  rank: number // 1, 2, 2, 4: tied groups share the rank
}

export interface OpenMatch {
  id: string
  round: number
  base: string
  teams: [string, string]
  missing: ScoreItem[]
}

export interface ClosureReport {
  total: number
  finished: number
  open: OpenMatch[] // cruces that are not finished, with the items nobody scored
  voided: { id: string; round: number; base: string; item: ScoreItem }[]
  itemsScored: number
  corrections: number // scores the coordinator changed or deleted after the base sent them
  standings: ClosureStanding[]
  podium: ClosureStanding[] // everyone with rank 1 to 3 (more than three when there are ties)
  ties: { rank: number; points: number; names: string[] }[] // tied groups that matter for the podium
  ready: boolean // every cruce is finished
}

export function closureReport(input: {
  matches: ClosureMatch[]
  teams: { id: string; name: string }[]
  baseName: Map<string, string>
  restRounds: number[]
  corrections?: number
}): ClosureReport {
  const { matches, teams, baseName, restRounds } = input
  const teamName = new Map(teams.map((t) => [t.id, t.name]))
  const points = new Map(teams.map((t) => [t.id, 0]))
  let itemsScored = 0
  const voided: ClosureReport['voided'] = []
  const open: OpenMatch[] = []
  for (const m of [...matches].sort((a, b) => a.round_number - b.round_number)) {
    const base = baseName.get(m.base_id) ?? ''
    for (const s of m.match_scores) {
      itemsScored++
      if (s.voided) voided.push({ id: m.id, round: m.round_number, base, item: s.item })
      else if (s.winner_team_id) points.set(s.winner_team_id, (points.get(s.winner_team_id) ?? 0) + 1)
    }
    if (m.status !== 'finished') {
      const done = new Set(m.match_scores.map((s) => s.item))
      open.push({ id: m.id, round: m.round_number, base, teams: [teamName.get(m.team_a) ?? '', teamName.get(m.team_b) ?? ''], missing: itemsOf(restRounds.includes(m.round_number)).filter((i) => !done.has(i)) })
    }
  }
  const sorted = teams.map((t) => ({ teamId: t.id, name: t.name, points: points.get(t.id) ?? 0 })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'es'))
  const standings: ClosureStanding[] = sorted.map((s, i) => ({ ...s, rank: i > 0 && sorted[i - 1].points === s.points ? 0 : i + 1 }))
  standings.forEach((s, i) => { if (s.rank === 0) s.rank = standings[i - 1].rank }) // tied: the rank of the first one of the tie
  const podium = standings.filter((s) => s.rank <= 3)
  const ties: ClosureReport['ties'] = []
  for (const rank of new Set(podium.map((s) => s.rank))) {
    const group = standings.filter((s) => s.rank === rank)
    if (group.length > 1) ties.push({ rank, points: group[0].points, names: group.map((s) => s.name) })
  }
  return {
    total: matches.length,
    finished: matches.filter((m) => m.status === 'finished').length,
    open, voided, itemsScored, corrections: input.corrections ?? 0, standings, podium, ties,
    ready: matches.length > 0 && open.length === 0,
  }
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** What is left to look at, as tiles: first what keeps the carrera from being really closed (red), then what is worth a look (amber). */
export function closureGaps(r: ClosureReport): Gap[] {
  const out: Gap[] = []
  if (r.open.length)
    out.push(gap(r.open.length, 'cruce sin terminar', 'cruces sin terminar', {
      blocking: true,
      names: r.open.map((o) => `Ronda ${o.round} · ${o.base}: ${o.teams[0]} vs ${o.teams[1]}${o.missing.length ? ` (falta ${o.missing.map((i) => ITEM_LABEL[i].toLowerCase()).join(', ')})` : ''}`),
      hint: 'sus puntos no cuentan hasta que se registren o se invaliden',
    }))
  r.ties.forEach((t) => out.push({ label: `empate por el puesto ${t.rank} (${t.points} ${plural(t.points, 'punto', 'puntos')})`, names: t.names, hint: 'se desempata en la vida real' })) // no count: «1» says nothing about a tie
  if (r.voided.length) out.push(gap(r.voided.length, 'ítem invalidado', 'ítems invalidados', { names: r.voided.map((v) => `Ronda ${v.round} · ${v.base}: ${ITEM_LABEL[v.item].toLowerCase()}`), hint: 'nadie sumó en ellos' }))
  if (r.corrections) out.push(gap(r.corrections, 'corrección del coordi', 'correcciones del coordi', { hint: 'quedan en el registro de cambios de Puntajes' }))
  return out
}

/** One sentence for the confirmation of «Terminar» / «Finalizar»: what stays open, or nothing. */
export function openMatchesNote(open: number): string {
  return open === 0 ? '' : `Hay ${open} ${plural(open, 'cruce sin terminar', 'cruces sin terminar')}: sus puntos no cuentan hasta que se registren o se invaliden.`
}
