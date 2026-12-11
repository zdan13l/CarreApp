// The «círculo» of the Radar: the bases of a carrera form a ring (their order in the list, clockwise) and every group walks from one base to the
// next along it, so the ring is drawn as a diagram and each group is put on the leg it walks at the fraction its REAL position has covered. It is
// the same live GPS as the map, but nothing overlaps: a base is always at the same place whatever the distance between the bases on campus.
// Pure: the component only draws what this file computes.
import type { RadarBase, RadarFilter, Focus, RadarMarker, RadarTeam } from './radar'
import { passesFilter, toneOf } from './radar'

export const RING_SIZE = 560
const CENTER = RING_SIZE / 2
export const RING_RADIUS = 196
const LANE = 30 // how far from the ring a group walks: outside going clockwise, inside going the other way
const STACK = 20 // extra distance for a group that would sit on another one of the same leg

export interface RingNode {
  id: string
  code: string
  name: string
  x: number
  y: number
  heading: number // groups going there or playing there
  selected: boolean
  dim: boolean
}

export interface RingTeam {
  id: string
  name: string
  short: string
  x: number
  y: number
  tone: NonNullable<RadarMarker['tone']>
  where: 'leg' | 'gate'
  selected: boolean
  dim: boolean
  late: boolean
}

export interface RingLayout {
  nodes: RingNode[]
  teams: RingTeam[]
  tray: RadarTeam[] // walking but with no position (or no base on the map to measure from): they cannot be placed honestly
  done: number // landed groups: not drawn
}

const rad = (deg: number) => (deg * Math.PI) / 180
/** The point of the ring at `angle` (degrees, clockwise from the top) and `radius`. */
export const ringPoint = (angle: number, radius: number) => ({ x: CENTER + radius * Math.sin(rad(angle)), y: CENTER - radius * Math.cos(rad(angle)) })

/** How much of the way from A to B a position has covered (0..1), measured on the ground. */
export function progressBetween(a: [number, number], b: [number, number], p: [number, number]): number {
  const k = Math.cos(rad(a[1])) * 111320 // lng, lat in meters around A
  const bx = (b[0] - a[0]) * k
  const by = (b[1] - a[1]) * 110540
  const px = (p[0] - a[0]) * k
  const py = (p[1] - a[1]) * 110540
  const len2 = bx * bx + by * by
  if (len2 === 0) return 0
  return Math.max(0, Math.min(1, (px * bx + py * by) / len2))
}

/** Where every base and every walking group goes on the ring. `bases` keep the order of the carrera (sort_order = the ring clockwise). */
export function ringLayout(input: { teams: RadarTeam[]; bases: RadarBase[]; filter: RadarFilter; focus: Focus }): RingLayout {
  const { teams, bases, filter, focus } = input
  const n = Math.max(1, bases.length)
  const angleOf = new Map(bases.map((b, i) => [b.id, (360 / n) * i]))
  const base = new Map(bases.map((b) => [b.id, b]))
  const focusTeam = focus?.kind === 'team' ? teams.find((t) => t.id === focus.id) : undefined
  const focusBase = focus?.kind === 'base' ? base.get(focus.id) : undefined
  const visible = (t: RadarTeam) => (focusTeam ? t.id === focusTeam.id : focusBase ? focusBase.heading.includes(t.id) : passesFilter(t, filter))

  const nodes: RingNode[] = bases.map((b) => {
    const p = ringPoint(angleOf.get(b.id)!, RING_RADIUS)
    const related = focusTeam ? focusTeam.destId === b.id : focusBase ? focusBase.id === b.id : true
    return { id: b.id, code: b.code, name: b.name, x: p.x, y: p.y, heading: b.heading.length, selected: Boolean(focus) && related, dim: Boolean(focus) && !related }
  })

  const placed: RingTeam[] = []
  const tray: RadarTeam[] = []
  let done = 0
  const atGate = new Map<string, RadarTeam[]>() // groups at (or just arriving to) a base: they wait around its node
  const onLeg = new Map<string, { t: RadarTeam; progress: number; dir: 1 | -1; a: number; delta: number }[]>()

  for (const t of teams) {
    if (t.state === 'aterrizado' || t.state === 'sin-itinerario' || !t.destId || !angleOf.has(t.destId)) {
      done += t.state === 'aterrizado' ? 1 : 0
      continue
    }
    const walking = t.state === 'late' || t.state === 'en-ruta'
    const from = t.fromId ? base.get(t.fromId) : undefined
    const to = base.get(t.destId)!
    if (t.state === 'en-puerta' || !from || from.id === to.id) {
      // at the gate, or it plays again where it already is, or it has not started (its first base is where it begins)
      const list = atGate.get(to.id) ?? []
      list.push(t)
      atGate.set(to.id, list)
      continue
    }
    const canMeasure = walking && t.lat !== null && t.lng !== null && from.lat !== null && from.lng !== null && to.lat !== null && to.lng !== null
    if (!canMeasure) {
      tray.push(t)
      continue
    }
    const a = angleOf.get(from.id)!
    let delta = angleOf.get(to.id)! - a
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    const progress = progressBetween([from.lng!, from.lat!], [to.lng!, to.lat!], [t.lng!, t.lat!])
    const key = `${from.id}>${to.id}`
    const list = onLeg.get(key) ?? []
    list.push({ t, progress, dir: delta >= 0 ? 1 : -1, a, delta })
    onLeg.set(key, list)
  }

  const make = (t: RadarTeam, x: number, y: number, where: RingTeam['where']): RingTeam => ({
    id: t.id, name: t.name, short: t.short, x, y, tone: toneOf(t) ?? 'ok', where, selected: Boolean(focusTeam) && focusTeam!.id === t.id, dim: !visible(t), late: t.state === 'late',
  })

  for (const list of onLeg.values()) {
    list.sort((x, y) => x.progress - y.progress)
    let lastT = -1
    let stack = 0
    for (const g of list) {
      const arcPx = Math.abs(g.delta) * rad(1) * RING_RADIUS
      stack = lastT >= 0 && (g.progress - lastT) * arcPx < 34 ? stack + 1 : 0 // close to the previous one: one lane further out
      lastT = g.progress
      const radius = RING_RADIUS + g.dir * (LANE + (stack % 3) * STACK)
      const p = ringPoint(g.a + g.delta * g.progress, radius)
      placed.push(make(g.t, p.x, p.y, 'leg'))
    }
  }

  for (const [id, list] of atGate) {
    const a = angleOf.get(id)!
    list.forEach((t, i) => {
      const side = (i % 2 === 0 ? 1 : -1) * (Math.floor(i / 2) + 1) // around the node, outside the ring
      const p = ringPoint(a + side * 11, RING_RADIUS + 58)
      placed.push(make(t, p.x, p.y, 'gate'))
    })
  }

  spread(placed, nodes)
  return { nodes, teams: placed, tray, done }
}

// A group is a pill of PILL_W x PILL_H; two pills may not overlap and none may cover the circle of a base.
export const PILL_W = 48
export const PILL_H = 28
const GAP = 4
const NODE_R = 27
const EDGE = 30 // keep the pills inside the drawing

// candidate offsets around a spot, nearest first (built once)
let offsetCache: { dx: number; dy: number }[] | null = null
function nearestOffsets() {
  if (offsetCache) return offsetCache
  const step = 6
  const all: { dx: number; dy: number; d: number }[] = []
  for (let ix = -40; ix <= 40; ix++) for (let iy = -40; iy <= 40; iy++) all.push({ dx: ix * step, dy: iy * step, d: Math.hypot(ix, iy) })
  offsetCache = all.sort((a, b) => a.d - b.d)
  return offsetCache
}

/** Gives every pill a place of its own: the ones in demora (and the selected one) keep the spot their position gives them; each of the others goes to the
 *  free spot nearest to its own (not touching another pill nor the circle of a base, inside the drawing). Deterministic, and with 22 groups there is
 *  always room. Changes `teams` in place. */
export function spread(teams: RingTeam[], nodes: RingNode[]): void {
  const minX = PILL_W + GAP
  const minY = PILL_H + GAP
  const need = NODE_R + PILL_W / 2 // the pill is wider than tall: the circle plus half of it
  const free = (x: number, y: number, others: { x: number; y: number }[]) =>
    x >= EDGE && x <= RING_SIZE - EDGE && y >= EDGE && y <= RING_SIZE - EDGE &&
    nodes.every((n) => Math.hypot(x - n.x, y - n.y) >= need) &&
    others.every((o) => Math.abs(x - o.x) >= minX || Math.abs(y - o.y) >= minY)
  const offsets = nearestOffsets()
  const order = teams.map((t, index) => ({ t, index })).sort((a, b) => Number(b.t.late || b.t.selected) - Number(a.t.late || a.t.selected) || a.index - b.index)
  const placed: { x: number; y: number }[] = []
  for (const { t } of order) {
    const home = { x: t.x, y: t.y }
    const spot = offsets.find((o) => free(home.x + o.dx, home.y + o.dy, placed))
    if (spot) {
      t.x = home.x + spot.dx
      t.y = home.y + spot.dy
    }
    placed.push({ x: t.x, y: t.y })
  }
}
