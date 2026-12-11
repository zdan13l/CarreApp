import { describe, expect, it } from 'vitest'
import type { TimedMatch } from '../../src/lib/delays'
import { radarBases, radarTeams, type RadarTeam } from '../../src/lib/radar'
import { progressBetween, ringLayout, ringPoint, RING_RADIUS, RING_SIZE } from '../../src/lib/radarRing'

const NOW = Date.parse('2026-12-11T15:00:00Z')
const ago = (s: number) => new Date(NOW - s * 1000).toISOString()
// Four bases on a ring (north, east, south, west of a point); A and B walk from base 1 to base 2, C walks from 4 to 3 (the other way round).
const bases = [
  { id: 'b1', name: 'Atrio', lat: 4.6300, lng: -74.0650 },
  { id: 'b2', name: 'Biblioteca', lat: 4.6300, lng: -74.0630 },
  { id: 'b3', name: 'Capilla', lat: 4.6280, lng: -74.0630 },
  { id: 'b4', name: 'Coliseo', lat: 4.6280, lng: -74.0650 },
]
const teams = ['A', 'B', 'C', 'D'].map((id) => ({ id, name: `Grupo ${id}`, photo_path: null }))
const m = (id: string, round: number, base: string, a: string, b: string, extra: Partial<TimedMatch> = {}): TimedMatch => ({ id, round_number: round, base_id: base, team_a: a, team_b: b, status: 'pending', arrived_at: null, finished_at: null, ...extra })
const matches: TimedMatch[] = [
  m('m1', 1, 'b1', 'A', 'B', { status: 'finished', finished_at: ago(300) }),
  m('m2', 1, 'b4', 'C', 'D', { status: 'finished', finished_at: ago(300) }),
  m('m3', 2, 'b2', 'A', 'B'),
  m('m4', 2, 'b3', 'C', 'D', { arrived_at: ago(20) }), // D... both at the gate of base 3
]
const codes = new Map([['A', 'JV 201'], ['B', 'JV 202'], ['C', 'JV 203'], ['D', 'JV 204']])

function layout(locations: Map<string, { lat: number; lng: number; updated_at: string }>, focus: Parameters<typeof ringLayout>[0]['focus'] = null, list: TimedMatch[] = matches) {
  const rows = radarTeams({ teams, matches: list, bases, locations, late: [], codes, now: NOW })
  return { rows, ring: ringLayout({ teams: rows, bases: radarBases(bases, rows), filter: 'todos', focus }) }
}
const at = (lat: number, lng: number) => ({ lat, lng, updated_at: ago(5) })

describe('Radar circle', () => {
  it('measures how much of the way a position has covered, on the ground', () => {
    const a: [number, number] = [-74.065, 4.63]
    const b: [number, number] = [-74.063, 4.63]
    expect(progressBetween(a, b, [-74.064, 4.63])).toBeCloseTo(0.5, 2)
    expect(progressBetween(a, b, [-74.07, 4.63])).toBe(0) // behind the start: clamped
    expect(progressBetween(a, b, [-74.06, 4.63])).toBe(1) // past the end: clamped
    expect(progressBetween(a, a, a)).toBe(0)
  })

  it('knows where every walking group comes from', () => {
    const { rows } = layout(new Map())
    expect(rows.find((r) => r.id === 'A')!.fromId).toBe('b1')
    expect(rows.find((r) => r.id === 'C')!.fromId).toBe('b4')
  })

  it('puts the bases on the ring in their order, clockwise from the top', () => {
    const { ring } = layout(new Map())
    const north = ring.nodes[0]
    expect(Math.round(north.x)).toBe(RING_SIZE / 2)
    expect(north.y).toBeLessThan(RING_SIZE / 2)
    expect(ring.nodes[1].x).toBeGreaterThan(RING_SIZE / 2) // the second one is to the right
    expect(ring.nodes[2].y).toBeGreaterThan(RING_SIZE / 2)
    expect(ring.nodes[3].x).toBeLessThan(RING_SIZE / 2)
  })

  it('a group half way along its leg sits half way along the ring between the two bases, outside it going clockwise', () => {
    const { ring } = layout(new Map([['A', at(4.63, -74.064)]]))
    const g = ring.teams.find((t) => t.id === 'A')!
    expect(g.where).toBe('leg')
    const mid = ringPoint(45, RING_RADIUS)
    const dist = (p: { x: number; y: number }) => Math.hypot(p.x - RING_SIZE / 2, p.y - RING_SIZE / 2)
    expect(dist(g)).toBeGreaterThan(RING_RADIUS) // clockwise: the outer lane
    expect(Math.atan2(g.x - RING_SIZE / 2, RING_SIZE / 2 - g.y)).toBeCloseTo(Math.atan2(mid.x - RING_SIZE / 2, RING_SIZE / 2 - mid.y), 1)
  })

  it('a group walking the other way uses the inner lane', () => {
    const walking = matches.map((x) => (x.id === 'm4' ? { ...x, arrived_at: null } : x)) // nobody has arrived at base 3 yet
    const { ring } = layout(new Map([['C', at(4.628, -74.064)]]), null, walking) // base 4 (west) -> base 3 (south): counter-clockwise on a ring that goes 1,2,3,4
    const g = ring.teams.find((t) => t.id === 'C')!
    expect(Math.hypot(g.x - RING_SIZE / 2, g.y - RING_SIZE / 2)).toBeLessThan(RING_RADIUS)
  })

  it('a group at the gate waits next to its base and one without a position is not placed at all', () => {
    const { ring } = layout(new Map())
    expect(ring.teams.filter((t) => t.where === 'gate').map((t) => t.id).sort()).toEqual(['C', 'D'])
    expect(ring.tray.map((t: RadarTeam) => t.id).sort()).toEqual(['A', 'B']) // walking, no GPS: the tray, never a guess
    expect(ring.teams.some((t) => t.id === 'A')).toBe(false)
  })

  it('a base in focus keeps only its own groups lit', () => {
    const { ring } = layout(new Map([['A', at(4.63, -74.064)], ['B', at(4.63, -74.0645)]]), { kind: 'base', id: 'b2' })
    expect(ring.teams.filter((t) => !t.dim).map((t) => t.id).sort()).toEqual(['A', 'B'])
    expect(ring.nodes.filter((n) => !n.dim).map((n) => n.id)).toEqual(['b2'])
  })
})

describe('ringLayout does not let the pills overlap (22 groups)', () => {
  it('no two pills overlap and none covers the circle of a base, even with every group at the same gate or on the same leg', async () => {
    const { ringLayout, PILL_W, PILL_H } = await import('../../src/lib/radarRing')
    const bases = Array.from({ length: 11 }, (_, i) => ({ id: `b${i}`, code: `B${i}`, name: `Base ${i}`, lat: 4.6 + i * 0.001, lng: -74.06 + i * 0.001, heading: [] as string[] }))
    const mk = (i: number, state: 'en-ruta' | 'en-puerta'): RadarTeam => ({
      id: `t${i}`, name: `Grupo ${i}`, code: `JV${200 + i}`, short: `G${i}`, state, signal: 'ok', fromId: 'b0', destId: i < 11 ? 'b1' : 'b2', matchId: `m${i}`,
      lat: 4.6 + 0.0005, lng: -74.06 + 0.0005 + i * 1e-6, meters: 100, lateMin: 0, ago: '', photo: null,
    } as unknown as RadarTeam)
    // everyone on almost the same spot of the same two legs, then everyone at the same gate
    for (const state of ['en-ruta', 'en-puerta'] as const) {
      const teams = Array.from({ length: 22 }, (_, i) => mk(i, state))
      bases[1].heading = teams.filter((t) => t.destId === 'b1').map((t) => t.id)
      const layout = ringLayout({ teams, bases, filter: 'todos', focus: null })
      expect(layout.teams.length + layout.tray.length).toBeGreaterThan(0)
      for (let i = 0; i < layout.teams.length; i++) {
        for (let j = i + 1; j < layout.teams.length; j++) {
          const a = layout.teams[i]
          const b = layout.teams[j]
          const overlap = Math.abs(a.x - b.x) < PILL_W && Math.abs(a.y - b.y) < PILL_H
          expect(overlap, `${a.short} and ${b.short} overlap (${state})`).toBe(false)
        }
        for (const n of layout.nodes) expect(Math.hypot(layout.teams[i].x - n.x, layout.teams[i].y - n.y), `${layout.teams[i].short} covers ${n.code}`).toBeGreaterThanOrEqual(27)
      }
    }
  })
})
