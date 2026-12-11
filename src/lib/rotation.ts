// The Carrera as it is run on campus: the bases form a circle and each one starts with two groups, one that goes on clockwise and one
// counter-clockwise, moving to the next base every round. With an odd number of bases no two groups meet twice in a whole lap, so
// round 1 and the order of the circle are enough to write the whole schedule.
import type { PlannedMatch } from './schedule'

/** Who starts at a base: in a cruce `team_a` is the group going clockwise and `team_b` the one going the other way. */
export interface Start {
  baseId: string
  clockwise: string
  counter: string
}

/** Why the schedule cannot be written from round 1; null when it can. */
export function ringProblem(teams: number, bases: number): string | null {
  const has = `hay ${teams} ${teams === 1 ? 'grupo' : 'grupos'} y ${bases} ${bases === 1 ? 'base' : 'bases'}`
  if (bases % 2 === 0) return `Para armarlo desde la ronda 1 las bases deben ser impares (${has}).`
  if (teams !== bases * 2) return `Para armarlo desde la ronda 1 se necesitan dos grupos por base (${has}).`
  return null
}

/** The schedule of the circle: `starts` in the order of the circle (clockwise); at most one lap (as many rounds as bases). */
export function ringSchedule(starts: Start[], rounds: number): PlannedMatch[] {
  const n = starts.length
  return Array.from({ length: Math.min(rounds, n) }, (_, r) =>
    starts.map((at, k) => ({
      round_number: r + 1,
      base_id: at.baseId,
      team_a: starts[(k - r + n) % n].clockwise, // it was r bases back
      team_b: starts[(k + r) % n].counter, // it was r bases ahead
    })),
  ).flat()
}
