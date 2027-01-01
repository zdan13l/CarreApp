// The milestones of a person: what they collect along their life in the induction. All of them are worked out from what the passport already
// reads (inductions, roles, committees, stamps, announced results and letters): nothing is stored and nothing has to be given by hand.
import type { MemberPassportData, MemberRecord } from '../components/MemberPassport'
import { committeesOfRecord } from './committees'

export type MilestoneFamily = 'journey' | 'role' | 'collection' | 'glory'
export type MilestoneKey =
  | 'first' | 'traveller' | 'legend'
  | 'runner' | 'base' | 'lead'
  | 'chameleon' | 'stamps' | 'capsule'
  | 'podium' | 'champion' | 'tower'

export interface Milestone {
  key: MilestoneKey
  family: MilestoneFamily
  name: string
  what: string // what it means, said in its window
  how: string // how to get it, for the ones still to come
  have: number
  need: number
  earned: boolean
  term: string | null // the induction it was earned in, when it is known
}

export const STAMPS_MILESTONE = 10

type Def = Pick<Milestone, 'key' | 'family' | 'name' | 'what' | 'how' | 'need'>

const DEFS: Def[] = [
  { key: 'first', family: 'journey', name: 'Primer vuelo', need: 1, what: 'Tu primera inducción como inductor: aquí empezó el viaje.', how: 'Vive tu primera inducción.' },
  { key: 'traveller', family: 'journey', name: 'Viajero frecuente', need: 3, what: 'Tres inducciones sirviendo a los neos. Ya conoces el camino.', how: 'Completa tres inducciones.' },
  { key: 'legend', family: 'journey', name: 'Leyenda', need: 5, what: 'Cinco inducciones: ya eres parte de la historia.', how: 'Completa cinco inducciones.' },
  { key: 'runner', family: 'role', name: 'En la pista', need: 1, what: 'Corriste una Carrera al lado de un grupo de neos.', how: 'Corre una Carrera con un grupo.' },
  { key: 'base', family: 'role', name: 'Guardián de base', need: 1, what: 'Atendiste una base y viste llegar a los grupos.', how: 'Atiende una base en una Carrera.' },
  { key: 'lead', family: 'role', name: 'Al mando', need: 1, what: 'Coordinaste un comité: otros contaron contigo.', how: 'Coordina un comité.' },
  { key: 'chameleon', family: 'collection', name: 'Camaleón', need: 3, what: 'Has estado en tres comités distintos.', how: 'Pasa por tres comités distintos.' },
  { key: 'stamps', family: 'collection', name: 'Coleccionista', need: STAMPS_MILESTONE, what: 'Diez sellos de bases en tu pasaporte.', how: 'Junta diez sellos de bases.' },
  { key: 'capsule', family: 'collection', name: 'Cápsula del tiempo', need: 1, what: 'Abriste una carta que te escribiste en otra inducción.', how: 'Escribe una carta a tu yo del futuro y ábrela.' },
  { key: 'podium', family: 'glory', name: 'Al podio', need: 1, what: 'Tu grupo quedó entre los tres primeros.', how: 'Queda entre los tres primeros de una Carrera.' },
  { key: 'champion', family: 'glory', name: 'Campeones', need: 1, what: 'Tu grupo ganó la Carrera.', how: 'Gana una Carrera con tu grupo.' },
  { key: 'tower', family: 'glory', name: 'Torre de control', need: 1, what: 'Coordinaste toda una Carrera.', how: 'Coordina una Carrera.' },
]

/** Where something happened for the n-th time: how many times in all and the induction of the n-th, the oldest first. */
function reached(hits: (string | null)[], need: number): { have: number; term: string | null } {
  return { have: hits.length, term: hits.length >= need ? hits[need - 1] : null }
}

export function milestonesOf(data: MemberPassportData): Milestone[] {
  const live = data.records.filter((r) => !r.disabled)
  const oldest: MemberRecord[] = [...live].sort((a, b) => a.term.name.localeCompare(b.term.name))
  const termOf = new Map(data.records.map((r) => [r.id, r.term.name]))

  // the inductions they had before the app count too, though their codes are not known
  const total = Math.max(data.person.inductions ?? 0, oldest.length)
  const inductions: (string | null)[] = [...Array<null>(total - oldest.length).fill(null), ...oldest.map((r) => r.term.name)]

  const stampsBy = (...kinds: string[]) =>
    data.stamps
      .filter((s) => kinds.includes(s.kind))
      .sort((a, b) => a.stamped_at.localeCompare(b.stamped_at))
      .map((s) => termOf.get(s.record_id) ?? null)

  const committees: string[] = []
  const firstOfEach: string[] = []
  for (const r of oldest)
    for (const c of committeesOfRecord(r))
      if (!committees.includes(c.key)) {
        committees.push(c.key)
        firstOfEach.push(r.term.name)
      }

  const announced = (data.results ?? []).filter((r) => r.announced && typeof r.place === 'number')
  const placed = (best: number) =>
    announced
      .filter((r) => (r.place as number) <= best)
      .map((r) => termOf.get(r.record_id) ?? null)
      .sort((a, b) => (a ?? '').localeCompare(b ?? ''))

  const hits: Record<MilestoneKey, (string | null)[]> = {
    first: inductions,
    traveller: inductions,
    legend: inductions,
    runner: stampsBy('visited'),
    base: stampsBy('hosted'),
    lead: oldest.filter((r) => committeesOfRecord(r).some((c) => c.lead)).map((r) => r.term.name),
    chameleon: firstOfEach,
    stamps: stampsBy('visited', 'hosted'),
    capsule: (data.future?.letters ?? []).filter((l) => l.opened && l.message).map((l) => l.opens_in).sort(),
    podium: placed(3),
    champion: placed(1),
    tower: stampsBy('coordinated'),
  }

  return DEFS.map((d) => {
    const { have, term } = reached(hits[d.key], d.need)
    return { ...d, have: Math.min(have, d.need), earned: have >= d.need, term }
  })
}

/** The short line under a milestone: where it was earned, or how far it is. */
export function milestoneStatus(m: Milestone): string {
  if (m.earned) return m.term ?? 'Ganado'
  return m.need > 1 ? `${m.have} de ${m.need}` : 'Por ganar'
}

export const earnedCount = (milestones: Milestone[]) => milestones.filter((m) => m.earned).length
