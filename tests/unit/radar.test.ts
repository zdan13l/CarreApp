import { describe, expect, it } from 'vitest'
import type { LateTeam, TimedMatch } from '../../src/lib/delays'
import { filterCounts, listedTeams, passesFilter, radarBases, radarConcerns, radarMarkers, radarTeams, STALE_AFTER_MS, urgency, type RadarTeam } from '../../src/lib/radar'
import { radarGaps } from '../../src/pages/admin/Mapa'

const NOW = Date.parse('2026-12-11T15:00:00Z')
const ago = (seconds: number) => new Date(NOW - seconds * 1000).toISOString()

// Four groups on three bases. Round 1 is played; in round 2 group A and B go to base 2, C and D to base 3.
const bases = [
  { id: 'b1', name: 'Atrio', lat: 4.6286, lng: -74.0647 },
  { id: 'b2', name: 'Biblioteca', lat: 4.6296, lng: -74.0637 },
  { id: 'b3', name: 'Capilla', lat: null, lng: null },
]
const teams = ['A', 'B', 'C', 'D'].map((x, i) => ({ id: x, name: `Grupo ${x}`, photo_path: null, i }))
const match = (id: string, round: number, base: string, a: string, b: string, extra: Partial<TimedMatch> = {}): TimedMatch => ({ id, round_number: round, base_id: base, team_a: a, team_b: b, status: 'pending', arrived_at: null, finished_at: null, ...extra })
const matches: TimedMatch[] = [
  match('m1', 1, 'b1', 'A', 'B', { status: 'finished', finished_at: ago(600) }),
  match('m2', 1, 'b3', 'C', 'D', { status: 'finished', finished_at: ago(600) }),
  match('m3', 2, 'b2', 'A', 'B'),
  match('m4', 2, 'b3', 'C', 'D', { arrived_at: ago(30) }),
]
const codes = new Map([['A', 'JV 201'], ['B', 'JV 202'], ['C', 'JV 203'], ['D', 'JV 204']])
const at = (lat: number, lng: number, seconds: number) => ({ lat, lng, updated_at: ago(seconds) })

function build(locations: Map<string, { lat: number; lng: number; updated_at: string }>, late: LateTeam[] = []) {
  return radarTeams({ teams, matches, bases, locations, late, codes, now: NOW })
}

describe('Radar: the state of every group', () => {
  const late: LateTeam[] = [{ matchId: 'm3', teamId: 'B', elapsedMin: 14, overMin: 4, maxMin: 10 }]
  const rows = build(new Map([['A', at(4.629, -74.064, 10)], ['B', at(4.6288, -74.0645, 400)]]), late)
  const by = (id: string) => rows.find((r) => r.id === id)!

  it('puts a late group first and then the ones that walk without a signal', () => {
    expect(rows.map((r) => urgency(r))).toEqual([...rows.map((r) => urgency(r))].sort((x, y) => x - y)) // never out of order
    expect(by('B').state).toBe('late')
    expect(by('B').lateMin).toBe(14)
    expect(rows[0].id).toBe('B')
  })

  it('reads the signal from the age of the position', () => {
    expect(by('A').signal).toBe('ok')
    expect(by('B').signal).toBe('stale') // 400 s > 2 min
    expect(by('B').ago).toBe('hace 7 min')
    expect(by('C').signal).toBe('none') // no position at all
    expect(STALE_AFTER_MS).toBe(120000)
  })

  it('keeps the flight number short for the pin and measures the way to the base', () => {
    expect(by('A').short).toBe('201')
    expect(by('A').destId).toBe('b2')
    expect(by('A').meters).toBeGreaterThan(0)
    expect(by('B').meters).toBeGreaterThan(0)
    expect(by('C').state).toBe('en-puerta') // the base confirmed its arrival
    expect(by('C').meters).toBeNull() // base 3 has no location
  })

  it('counts every filter', () => {
    expect(filterCounts(rows)).toEqual({ todos: 4, demora: 1, 'sin-senal': 3, 'en-ruta': 2, 'en-puerta': 2 })
    expect(rows.filter((r) => passesFilter(r, 'sin-senal')).map((r) => r.id).sort()).toEqual(['B', 'C', 'D'])
  })

  it('tells what to look at: late groups, groups without a signal', () => {
    const concerns = radarConcerns(rows)
    expect(concerns.late.map((r) => r.id)).toEqual(['B'])
    expect(concerns.noSignal.map((r) => r.id).sort()).toEqual(['B', 'C', 'D'])
    const gaps = radarGaps(rows, ['CAP Capilla'])
    expect(gaps.map((g) => Boolean(g.blocking))).toEqual([true, false, false])
    expect(gaps).toHaveLength(3)
  })
})

describe('Radar: what the map shows', () => {
  const locations = new Map([['A', at(4.629, -74.064, 10)], ['B', at(4.6288, -74.0645, 20)], ['C', at(4.6291, -74.0641, 5)]])
  const rows: RadarTeam[] = build(locations)
  const list = radarBases(bases, rows)

  it('knows the two groups that go to each base', () => {
    expect(list.find((b) => b.id === 'b2')!.heading.sort()).toEqual(['A', 'B'])
    expect(list.find((b) => b.id === 'b3')!.heading.sort()).toEqual(['C', 'D'])
    expect(list.find((b) => b.id === 'b1')!.heading).toEqual([])
    expect(list.find((b) => b.id === 'b2')!.code).toHaveLength(3)
  })

  it('without a focus draws every located base and the groups that have a position', () => {
    const { markers, route } = radarMarkers({ teams: rows, bases: list, filter: 'todos', focus: null })
    expect(markers.filter((m) => m.kind === 'base').map((m) => m.id).sort()).toEqual(['b-b1', 'b-b2']) // base 3 has no position
    expect(markers.filter((m) => m.kind === 'team').map((m) => m.id).sort()).toEqual(['t-A', 't-B', 't-C'])
    expect(route).toBeNull()
  })

  it('a filter hides the groups that do not match', () => {
    const { markers } = radarMarkers({ teams: rows, bases: list, filter: 'en-puerta', focus: null })
    expect(markers.filter((m) => m.kind === 'team').map((m) => m.id)).toEqual(['t-C'])
  })

  it('a base in focus shows ONLY that base and the two groups that go there', () => {
    const focus = { kind: 'base' as const, id: 'b2' }
    const { markers, route } = radarMarkers({ teams: rows, bases: list, filter: 'todos', focus })
    expect(markers.map((m) => m.id).sort()).toEqual(['b-b2', 't-A', 't-B'])
    expect(markers.find((m) => m.id === 'b-b2')!.kind).toBe('target')
    expect(route).toBeNull()
    expect(listedTeams(rows, 'todos', focus, list).map((t) => t.id).sort()).toEqual(['A', 'B'])
  })

  it('a group in focus shows only it, its base and the way between them', () => {
    const { markers, route } = radarMarkers({ teams: rows, bases: list, filter: 'todos', focus: { kind: 'team', id: 'A' } })
    expect(markers.map((m) => m.id).sort()).toEqual(['b-b2', 't-A'])
    expect(markers.find((m) => m.id === 't-A')!.selected).toBe(true)
    expect(route).toEqual([[-74.064, 4.629], [-74.0637, 4.6296]])
  })

  it('every pin can be tapped to focus it', () => {
    const { markers } = radarMarkers({ teams: rows, bases: list, filter: 'todos', focus: null })
    expect(markers.find((m) => m.id === 't-A')!.focus).toEqual({ kind: 'team', id: 'A' })
    expect(markers.find((m) => m.id === 'b-b1')!.focus).toEqual({ kind: 'base', id: 'b1' })
  })
})
