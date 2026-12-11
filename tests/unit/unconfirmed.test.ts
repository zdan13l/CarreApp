import { describe, expect, it } from 'vitest'
import type { TimedMatch } from '../../src/lib/delays'
import { COORDI_GRACE_MIN, unconfirmedBases, unconfirmedText } from '../../src/lib/unconfirmed'

const NOW = Date.UTC(2026, 11, 11, 15, 0, 0)
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString()
// round 1 finished `min` minutes ago at b0/b1; round 2 pending at b2/b3 (every group walks)
const fixture = (min: number, arrived?: string): TimedMatch[] => [
  { id: 'r1a', round_number: 1, base_id: 'b0', team_a: 'A', team_b: 'B', status: 'finished', arrived_at: ago(60), finished_at: ago(min) },
  { id: 'r1b', round_number: 1, base_id: 'b1', team_a: 'C', team_b: 'D', status: 'finished', arrived_at: ago(60), finished_at: ago(min) },
  { id: 'r2a', round_number: 2, base_id: 'b2', team_a: 'A', team_b: 'C', status: 'pending', arrived_at: arrived ?? null, finished_at: null },
  { id: 'r2b', round_number: 2, base_id: 'b3', team_a: 'B', team_b: 'D', status: 'pending', arrived_at: null, finished_at: null },
]

describe('unconfirmedBases (the coordinator hears about a base that does not confirm an arrival)', () => {
  it('stays quiet while the groups are inside their time or only a little past it', () => {
    expect(unconfirmedBases(fixture(9), 10, NOW)).toEqual([])
    expect(unconfirmedBases(fixture(10 + COORDI_GRACE_MIN - 1), 10, NOW)).toEqual([]) // late for the runners, not yet for the coordi
  })

  it('names the cruce once a group is past the grace, with both groups and the largest delay', () => {
    const out = unconfirmedBases(fixture(14), 10, NOW)
    expect(out.map((u) => u.matchId).sort()).toEqual(['r2a', 'r2b'])
    const a = out.find((u) => u.matchId === 'r2a')!
    expect(a.baseId).toBe('b2')
    expect(a.round).toBe(2)
    expect(a.overMin).toBe(4)
    expect(a.teams.map((t) => t.teamId).sort()).toEqual(['A', 'C'])
    expect(unconfirmedText(a, (id) => `Grupo ${id}`)).toBe('Grupo A y Grupo C: 4 min de más, los dos grupos')
  })

  it('a cruce whose base confirmed the arrival is gone, and the most delayed comes first', () => {
    expect(unconfirmedBases(fixture(14, ago(1)), 10, NOW).map((u) => u.matchId)).toEqual(['r2b'])
    const m = fixture(14)
    m[0].finished_at = ago(20) // A and B left earlier
    expect(unconfirmedBases(m, 10, NOW)[0].matchId).toBe('r2a')
  })

  it('uses the time of each leg when it has one', () => {
    const travel = new Map([['b0>b2', 30]])
    const out = unconfirmedBases(fixture(14), 10, NOW, travel)
    expect(out.find((u) => u.matchId === 'r2a')!.teams.map((t) => t.teamId)).toEqual(['C']) // A has 30 min for its leg
  })
})
