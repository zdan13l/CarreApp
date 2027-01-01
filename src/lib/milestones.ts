// The milestones of a person: what they collect along their life in the induction. All of them are worked out from what the passport already
// reads (inductions, roles, committees, stamps, announced results, letters and mates): nothing is stored and nothing has to be given by hand.
import type { MemberPassportData, MemberRecord } from '../components/MemberPassport'
import { COMMITTEES, committeeOf, committeesOfRecord } from './committees'
import { codeAfter } from './futureLetters'
import { themeOf } from './themes'

export type MilestoneFamily = 'journey' | 'role' | 'committees' | 'passport' | 'glory' | 'memory'

export const FAMILY_NAMES: Record<MilestoneFamily, string> = {
  journey: 'El viaje',
  role: 'Tu rol',
  committees: 'Tus comités',
  passport: 'Tu pasaporte',
  glory: 'La Carrera',
  memory: 'Recuerdos',
}

interface Def {
  key: string
  family: MilestoneFamily
  name: string
  need: number
  what: string // what it means, said in its window
  how: string // how to get it, for the ones still to come
}

// six of each family, in the order they are listed
const DEFS = [
  { key: 'first', family: 'journey', name: 'Primer vuelo', need: 1, what: 'Tu primera inducción como inductor: aquí empezó el viaje.', how: 'Vive tu primera inducción.' },
  { key: 'return', family: 'journey', name: 'Vuelo de regreso', need: 2, what: 'Volviste: la segunda vez ya no es casualidad.', how: 'Regresa a una segunda inducción.' },
  { key: 'traveller', family: 'journey', name: 'Viajero frecuente', need: 3, what: 'Tres inducciones sirviendo a los neos. Ya conoces el camino.', how: 'Completa tres inducciones.' },
  { key: 'legend', family: 'journey', name: 'Leyenda', need: 5, what: 'Cinco inducciones: ya eres parte de la historia.', how: 'Completa cinco inducciones.' },
  { key: 'heritage', family: 'journey', name: 'Patrimonio', need: 8, what: 'Ocho inducciones. La inducción no se cuenta sin ti.', how: 'Completa ocho inducciones.' },
  { key: 'nonstop', family: 'journey', name: 'Sin escalas', need: 3, what: 'Tres inducciones seguidas, sin faltar a ninguna.', how: 'Vive tres inducciones seguidas.' },

  { key: 'runner', family: 'role', name: 'En la pista', need: 1, what: 'Corriste una Carrera al lado de un grupo de neos.', how: 'Corre una Carrera con un grupo.' },
  { key: 'base', family: 'role', name: 'Guardián de base', need: 1, what: 'Atendiste una base y viste llegar a los grupos.', how: 'Atiende una base en una Carrera.' },
  { key: 'bothsides', family: 'role', name: 'Los dos lados', need: 2, what: 'Has corrido y has atendido base: sabes cómo se vive desde ambos lados.', how: 'Corre una Carrera y atiende una base en otra.' },
  { key: 'marathon', family: 'role', name: 'Maratón', need: 3, what: 'Tres Carreras corriendo con tu grupo.', how: 'Corre tres Carreras.' },
  { key: 'lighthouse', family: 'role', name: 'Faro', need: 3, what: 'Tres Carreras esperando a los grupos en tu base.', how: 'Atiende base en tres Carreras.' },
  { key: 'tower', family: 'role', name: 'Torre de control', need: 1, what: 'Coordinaste toda una Carrera.', how: 'Coordina una Carrera.' },

  { key: 'chameleon', family: 'committees', name: 'Camaleón', need: 3, what: 'Has estado en tres comités distintos.', how: 'Pasa por tres comités distintos.' },
  { key: 'allsix', family: 'committees', name: 'Vuelta completa', need: 6, what: 'Pasaste por todos los comités de la inducción.', how: 'Pasa por todos los comités.' },
  { key: 'loyal', family: 'committees', name: 'De la casa', need: 3, what: 'Tres inducciones en el mismo comité: ya es tu casa.', how: 'Quédate tres inducciones en un mismo comité.' },
  { key: 'doubleshift', family: 'committees', name: 'Doble turno', need: 2, what: 'Estuviste en dos comités en una misma inducción.', how: 'Entra a dos comités en una inducción.' },
  { key: 'lead', family: 'committees', name: 'Al mando', need: 1, what: 'Coordinaste un comité: otros contaron contigo.', how: 'Coordina un comité.' },
  { key: 'captain', family: 'committees', name: 'Capitán', need: 2, what: 'Coordinaste un comité en dos inducciones.', how: 'Coordina un comité en dos inducciones.' },

  { key: 'stamps', family: 'passport', name: 'Cazasellos', need: 10, what: 'Diez sellos de bases en tu pasaporte.', how: 'Junta diez sellos de bases.' },
  { key: 'stamps25', family: 'passport', name: 'Muy sellado', need: 25, what: 'Veinticinco sellos: tu pasaporte ya ha visto de todo.', how: 'Junta veinticinco sellos de bases.' },
  { key: 'stamps50', family: 'passport', name: 'Sin páginas', need: 50, what: 'Cincuenta sellos de bases. Ya casi no caben.', how: 'Junta cincuenta sellos de bases.' },
  { key: 'explorer', family: 'passport', name: 'Explorador', need: 10, what: 'Conoces diez bases distintas.', how: 'Pasa por diez bases distintas.' },
  { key: 'polyglot', family: 'passport', name: 'Políglota', need: 3, what: 'Has vivido tres subtemáticas distintas.', how: 'Vive tres subtemáticas distintas.' },
  { key: 'worlds', family: 'passport', name: 'Otro mundo', need: 2, what: 'Has vivido dos temáticas distintas.', how: 'Vive dos temáticas distintas.' },

  { key: 'firstwin', family: 'glory', name: 'Primer triunfo', need: 1, what: 'Tu grupo ganó un cruce contigo al lado.', how: 'Gana un cruce con tu grupo.' },
  { key: 'streak', family: 'glory', name: 'En racha', need: 3, what: 'Tres cruces ganados seguidos en una Carrera.', how: 'Gana tres cruces seguidos en una Carrera.' },
  { key: 'unbeaten', family: 'glory', name: 'Invictos', need: 1, what: 'Tu grupo terminó una Carrera sin perder un cruce.', how: 'Termina una Carrera ganando todos tus cruces.' },
  { key: 'podium', family: 'glory', name: 'Al podio', need: 1, what: 'Tu grupo quedó entre los tres primeros.', how: 'Queda entre los tres primeros de una Carrera.' },
  { key: 'champion', family: 'glory', name: 'Campeones', need: 1, what: 'Tu grupo ganó la Carrera.', how: 'Gana una Carrera con tu grupo.' },
  { key: 'twice', family: 'glory', name: 'Doble copa', need: 2, what: 'Dos Carreras ganadas. No fue suerte.', how: 'Gana dos Carreras.' },

  { key: 'letter', family: 'memory', name: 'Querido yo', need: 1, what: 'Le escribiste una carta a tu yo del futuro.', how: 'Escribe una carta a tu yo del futuro.' },
  { key: 'capsule', family: 'memory', name: 'Cápsula del tiempo', need: 1, what: 'Abriste una carta que te escribiste en otra inducción.', how: 'Abre una carta a tu yo del futuro.' },
  { key: 'letters', family: 'memory', name: 'Puño y letra', need: 3, what: 'Tres cartas escritas a tu yo del futuro.', how: 'Escribe tres cartas a tu yo del futuro.' },
  { key: 'company', family: 'memory', name: 'Buena compañía', need: 10, what: 'Has compartido comité, grupo o base con diez personas.', how: 'Comparte equipo con diez personas.' },
  { key: 'crowd', family: 'memory', name: 'Todo el mundo', need: 30, what: 'Treinta compañeros de equipo. Ya te conoce todo el mundo.', how: 'Comparte equipo con treinta personas.' },
  { key: 'birthday', family: 'memory', name: 'Cumple en ruta', need: 1, what: 'Pasaste tu cumpleaños en plena Carrera.', how: 'Gana un sello el día de tu cumpleaños.' },
] as const satisfies readonly Def[]

export type MilestoneKey = (typeof DEFS)[number]['key']

export interface Milestone extends Def {
  key: MilestoneKey
  have: number
  earned: boolean
  term: string | null // the induction it was earned in, when it is known
}

export const MILESTONE_COUNT = DEFS.length

/** One hit for every time something happened, the oldest first, each with its induction when it is known. */
type Hits = (string | null)[]

const byTerm = (a: string | null, b: string | null) => (a ?? '').localeCompare(b ?? '')
/** The day of the year in Colombia, «MM-DD». */
const dayOf = (iso: string) => new Date(Date.parse(iso) - 5 * 3600_000).toISOString().slice(5, 10)

/** The longest run of inductions one after another (the ones between semesters do not break it), as the codes of that run. */
function longestRun(codes: string[]): string[] {
  let best: string[] = []
  let run: string[] = []
  for (const code of codes.filter((c) => !c.endsWith('20'))) {
    run = run.length && codeAfter(run[run.length - 1]) === code ? [...run, code] : [code]
    if (run.length > best.length) best = run
  }
  return best
}

/** The first time each different value appears, going from the oldest induction. */
function firstOfEach(records: MemberRecord[], valuesOf: (r: MemberRecord) => string[]): Hits {
  const seen = new Set<string>()
  const hits: Hits = []
  for (const r of records)
    for (const value of valuesOf(r))
      if (value && !seen.has(value)) {
        seen.add(value)
        hits.push(r.term.name)
      }
  return hits
}

export function milestonesOf(data: MemberPassportData): Milestone[] {
  const oldest = data.records.filter((r) => !r.disabled).sort((a, b) => a.term.name.localeCompare(b.term.name))
  const termOf = new Map(data.records.map((r) => [r.id, r.term.name]))
  const committeesOf = (r: MemberRecord) => committeesOfRecord(r).filter((c) => committeeOf(c.key))

  // the inductions they had before the app count too, though their codes are not known
  const total = Math.max(data.person.inductions ?? 0, oldest.length)
  const inductions: Hits = [...Array<null>(total - oldest.length).fill(null), ...oldest.map((r) => r.term.name)]

  const stamps = [...data.stamps].sort((a, b) => a.stamped_at.localeCompare(b.stamped_at))
  const stampsBy = (...kinds: string[]) => stamps.filter((s) => kinds.includes(s.kind))
  const hitsOf = (list: typeof stamps): Hits => list.map((s) => termOf.get(s.record_id) ?? null)
  /** The stamps that brought something new (a Carrera, a base), each at the first time it happened. */
  const firsts = (list: typeof stamps, of: (s: (typeof stamps)[number]) => string) => list.filter((s, i) => list.findIndex((x) => of(x) === of(s)) === i)
  const carreras = (kind: string) => hitsOf(firsts(stampsBy(kind), (s) => s.event_id ?? s.event_name))
  const ran = hitsOf(stampsBy('visited'))
  const hosted = hitsOf(stampsBy('hosted'))
  const seals = hitsOf(stampsBy('visited', 'hosted'))

  // committees: how many times each one, and the induction where something happened
  const times = new Map<string, string[]>()
  for (const r of oldest) for (const c of committeesOf(r)) times.set(c.key, [...(times.get(c.key) ?? []), r.term.name])
  const loyal = [...times.values()].sort((a, b) => b.length - a.length || (a[2] ?? '').localeCompare(b[2] ?? ''))[0] ?? []
  const doubled = oldest.find((r) => committeesOf(r).length >= 2)
  const busiest: Hits = doubled ? [doubled.term.name, doubled.term.name] : oldest.some((r) => committeesOf(r).length) ? [null] : []
  const leads: Hits = oldest.filter((r) => committeesOf(r).some((c) => c.lead)).map((r) => r.term.name)
  const differentCommittees = firstOfEach(oldest, (r) => committeesOf(r).map((c) => c.key))

  // the Carrera: only what has been announced
  const announced = (data.results ?? [])
    .filter((r) => r.announced)
    .map((r) => ({ place: r.place, term: termOf.get(r.record_id) ?? null, matches: [...(r.matches ?? [])].sort((a, b) => a.round - b.round) }))
    .sort((a, b) => byTerm(a.term, b.term))
  const placed = (best: number): Hits => announced.filter((r) => typeof r.place === 'number' && r.place <= best).map((r) => r.term)
  const wins: Hits = announced.flatMap((r) => r.matches.filter((m) => m.outcome === 'won').map(() => r.term))
  let streak: Hits = []
  for (const r of announced) {
    let run: Hits = []
    for (const m of r.matches) {
      run = m.outcome === 'won' ? [...run, r.term] : []
      if (run.length > streak.length) streak = run
    }
  }
  const unbeaten: Hits = announced.filter((r) => r.matches.length >= 3 && r.matches.every((m) => m.outcome === 'won')).map((r) => r.term)

  const letters = data.future?.letters ?? []
  const mates = firstOfEach(oldest, (r) => (data.people ?? []).filter((p) => p.record_id === r.id && (p.kind === 'partner' || p.kind === 'committee')).map((p) => p.person_id))
  const birthday = data.person.birth_date?.slice(5, 10)

  const hits: Record<MilestoneKey, Hits> = {
    first: inductions,
    return: inductions,
    traveller: inductions,
    legend: inductions,
    heritage: inductions,
    nonstop: longestRun(oldest.map((r) => r.term.name)),
    runner: ran,
    base: hosted,
    bothsides: [...ran.slice(0, 1), ...hosted.slice(0, 1)].sort(byTerm),
    marathon: carreras('visited'),
    lighthouse: carreras('hosted'),
    tower: hitsOf(stampsBy('coordinated')),
    chameleon: differentCommittees,
    allsix: differentCommittees,
    loyal,
    doubleshift: busiest,
    lead: leads,
    captain: leads,
    stamps: seals,
    stamps25: seals,
    stamps50: seals,
    explorer: hitsOf(firsts(stampsBy('visited', 'hosted'), (s) => s.base_name ?? '')),
    polyglot: firstOfEach(oldest, (r) => [r.culture]),
    worlds: firstOfEach(oldest, (r) => [themeOf(r.term.theme).name]),
    firstwin: wins,
    streak,
    unbeaten,
    podium: placed(3),
    champion: placed(1),
    twice: placed(1),
    letter: letters.map(() => null),
    capsule: letters.filter((l) => l.opened && l.message).map((l) => l.opens_in).sort(),
    letters: letters.map(() => null),
    company: mates,
    crowd: mates,
    birthday: hitsOf(birthday ? stamps.filter((s) => dayOf(s.stamped_at) === birthday) : []),
  }

  return DEFS.map((d) => {
    // «todos los comités» is as many as there are today
    const need = d.key === 'allsix' ? COMMITTEES.length : d.need
    const list = hits[d.key]
    const earned = list.length >= need
    return { ...d, need, have: Math.min(list.length, need), earned, term: earned ? list[need - 1] : null }
  })
}

export const earnedCount = (milestones: Milestone[]) => milestones.filter((m) => m.earned).length

export const STICKERS_PER_CASE = 8

const chunks = <T>(list: T[], size: number): T[][] => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

/** The suitcases of a person: what has been earned, the oldest first, as many suitcases as it takes (always at least one). */
export function suitcasesOf(milestones: Milestone[]): Milestone[][] {
  const earned = milestones.filter((m) => m.earned).sort((a, b) => byTerm(a.term, b.term))
  return earned.length ? chunks(earned, STICKERS_PER_CASE) : [[]]
}

export type MilestoneTab = 'earned' | 'started' | 'todo'

/** The three lists of the window: what was earned (the latest first), what is on its way (the closest first) and what has not started. */
export function milestoneGroups(milestones: Milestone[]): Record<MilestoneTab, Milestone[]> {
  const left = milestones.filter((m) => !m.earned)
  return {
    earned: milestones.filter((m) => m.earned).sort((a, b) => byTerm(b.term, a.term)),
    started: left.filter((m) => m.have > 0).sort((a, b) => b.have / b.need - a.have / a.need || a.need - b.need),
    todo: left.filter((m) => m.have === 0),
  }
}

/** The one that is closest to being earned: the most advanced of the ones in progress, else the first still to come. */
export function nextMilestone(milestones: Milestone[]): Milestone | null {
  const { started, todo } = milestoneGroups(milestones)
  return started[0] ?? todo[0] ?? null
}
