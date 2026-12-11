// The schedule written from round 1 (lib/rotation): bases in a circle, two groups starting at each one, going opposite ways.
import { describe, expect, it } from 'vitest'
import { itemsOf } from '../../src/lib/rest'
import { ringProblem, ringSchedule, type Start } from '../../src/lib/rotation'

const circle = (n: number): Start[] => Array.from({ length: n }, (_, i) => ({ baseId: `B${i}`, clockwise: `H${i}`, counter: `A${i}` }))
const pair = (m: { team_a: string; team_b: string }) => [m.team_a, m.team_b].sort().join()

describe('the circle', () => {
  it.each([3, 5, 7, 9])('with %i bases a whole lap never repeats a pair, and every group plays and visits every base once', (n) => {
    const matches = ringSchedule(circle(n), n)
    expect(matches).toHaveLength(n * n)
    expect(new Set(matches.map(pair)).size).toBe(n * n)
    for (const team of circle(n).flatMap((x) => [x.clockwise, x.counter])) {
      const mine = matches.filter((m) => m.team_a === team || m.team_b === team)
      expect(new Set(mine.map((m) => m.round_number)).size).toBe(n)
      expect(new Set(mine.map((m) => m.base_id)).size).toBe(n)
    }
  })
  it('round 1 is what was chosen; then one goes on to the next base and the other to the previous one', () => {
    const at = (round: number, base: string) => ringSchedule(circle(5), 5).find((m) => m.round_number === round && m.base_id === base)!
    expect(at(1, 'B0')).toMatchObject({ team_a: 'H0', team_b: 'A0' })
    expect(at(2, 'B1')).toMatchObject({ team_a: 'H0', team_b: 'A2' })
    expect(at(2, 'B4')).toMatchObject({ team_a: 'H3', team_b: 'A0' })
  })
  it('never writes more than one lap', () => {
    expect(ringSchedule(circle(3), 8)).toHaveLength(9)
    expect(ringSchedule(circle(7), 4)).toHaveLength(28)
  })
  it('needs an odd number of bases and two groups per base', () => {
    expect(ringProblem(14, 7)).toBeNull()
    expect(ringProblem(12, 6)).toContain('impares')
    expect(ringProblem(13, 7)).toContain('dos grupos por base')
  })
})

describe('what is played in a round', () => {
  it('only the question in a rest round', () => {
    expect(itemsOf(true)).toEqual(['pregunta'])
    expect(itemsOf(false)).toEqual(['minijuego', 'pregunta', 'barra'])
  })
})
