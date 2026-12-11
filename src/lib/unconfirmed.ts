import { lateTeams, type LateTeam, type RotationTimes, type TimedMatch } from './delays'

// Minutes beyond the time allowed for the leg before the coordinator is told that a base has not confirmed an arrival. The groups hear their
// own reminder at once (check_delays, 0070); the coordinator is only bothered when it is clearly not just a slow walk.
export const COORDI_GRACE_MIN = 2

export interface UnconfirmedBase {
  matchId: string
  baseId: string
  round: number
  teams: LateTeam[] // the groups of this cruce that are past their time (one or both)
  overMin: number // the largest delay among them, beyond the allowed time
}

// The cruces whose base has not confirmed the arrival although a group is past its time to get there: either the groups are not there yet
// or they are and the base did not mark it. Most delayed first.
export function unconfirmedBases(
  matches: TimedMatch[],
  maxMinutes: number,
  now: number,
  travel: Map<string, number> = new Map(),
  rotations: RotationTimes = new Map(),
  graceMin = COORDI_GRACE_MIN,
): UnconfirmedBase[] {
  const byMatch = new Map<string, LateTeam[]>()
  for (const l of lateTeams(matches, maxMinutes, now, travel, rotations)) {
    if (l.overMin < graceMin) continue
    byMatch.set(l.matchId, [...(byMatch.get(l.matchId) ?? []), l])
  }
  const out: UnconfirmedBase[] = []
  for (const [matchId, teams] of byMatch) {
    const m = matches.find((x) => x.id === matchId)
    if (!m) continue
    out.push({ matchId, baseId: m.base_id, round: m.round_number, teams, overMin: Math.max(...teams.map((t) => t.overMin)) })
  }
  return out.sort((a, b) => b.overMin - a.overMin)
}

// One line for the banner: who is past their time and how many minutes beyond.
export function unconfirmedText(u: UnconfirmedBase, teamName: (id: string) => string): string {
  const who = u.teams.map((t) => teamName(t.teamId)).join(' y ')
  return `${who}: ${u.overMin} min de más${u.teams.length === 2 ? ', los dos grupos' : ''}`
}
