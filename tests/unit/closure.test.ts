import { describe, expect, it } from 'vitest'
import { closureGaps, closureReport, openMatchesNote, type ClosureMatch } from '../../src/lib/closure'

const teams = ['A', 'B', 'C', 'D'].map((id) => ({ id, name: `Grupo ${id}` }))
const baseName = new Map([['b1', 'Atrio'], ['b2', 'Biblioteca']])
const sc = (item: 'barra' | 'pregunta' | 'minijuego', winner: string | null, voided = false) => ({ item, winner_team_id: winner, voided })
const matches: ClosureMatch[] = [
  { id: 'm1', round_number: 1, base_id: 'b1', team_a: 'A', team_b: 'B', status: 'finished', match_scores: [sc('barra', 'A'), sc('pregunta', 'A'), sc('minijuego', 'B')] },
  { id: 'm2', round_number: 1, base_id: 'b2', team_a: 'C', team_b: 'D', status: 'finished', match_scores: [sc('barra', 'C'), sc('pregunta', 'D'), sc('minijuego', null, true)] },
  { id: 'm3', round_number: 2, base_id: 'b1', team_a: 'A', team_b: 'C', status: 'in_progress', match_scores: [sc('minijuego', 'C')] },
]
const report = closureReport({ matches, teams, baseName, restRounds: [], corrections: 2 })

describe('closure report', () => {
  it('counts the cruces and what each open one lacks', () => {
    expect(report.total).toBe(3)
    expect(report.finished).toBe(2)
    expect(report.ready).toBe(false)
    expect(report.open).toHaveLength(1)
    expect(report.open[0]).toMatchObject({ id: 'm3', round: 2, base: 'Atrio', teams: ['Grupo A', 'Grupo C'], missing: ['pregunta', 'barra'] }) // in the order they are played
  })

  it('in a rest round only the question is missing', () => {
    const r = closureReport({ matches: [{ ...matches[2], match_scores: [] }], teams, baseName, restRounds: [2] })
    expect(r.open[0].missing).toEqual(['pregunta'])
  })

  it('adds the points and shares the rank of tied groups', () => {
    // A 2, B 1, C 2 (barra of m2 + minijuego of m3), D 1
    expect(report.standings.map((s) => [s.name, s.points, s.rank])).toEqual([['Grupo A', 2, 1], ['Grupo C', 2, 1], ['Grupo B', 1, 3], ['Grupo D', 1, 3]])
    expect(report.itemsScored).toBe(7)
  })

  it('flags the ties that touch the podium, and lists the voided items', () => {
    expect(report.ties).toEqual([{ rank: 1, points: 2, names: ['Grupo A', 'Grupo C'] }, { rank: 3, points: 1, names: ['Grupo B', 'Grupo D'] }])
    expect(report.voided).toEqual([{ id: 'm2', round: 1, base: 'Biblioteca', item: 'minijuego' }])
    expect(report.podium).toHaveLength(4)
  })

  it('turns it into tiles: the open cruces block, the rest is to review', () => {
    const gaps = closureGaps(report)
    expect(gaps.map((g) => Boolean(g.blocking))).toEqual([true, false, false, false, false])
    expect(gaps[0].names![0]).toContain('falta pregunta, barra')
    expect(closureGaps(closureReport({ matches: [matches[0]], teams, baseName, restRounds: [] })).some((g) => g.blocking)).toBe(false)
  })

  it('writes the note of the confirmations', () => {
    expect(openMatchesNote(0)).toBe('')
    expect(openMatchesNote(1)).toMatch(/1 cruce sin terminar/)
    expect(openMatchesNote(3)).toMatch(/3 cruces sin terminar/)
  })
})
