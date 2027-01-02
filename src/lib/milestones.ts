// The milestones of a person: what they collect along their life in the induction. All of them are worked out from what the passport already
// reads (inductions, roles, committees, stamps, announced results, letters and mates): nothing is stored and nothing has to be given by hand.
import type { MemberPassportData, MemberRecord } from '../components/MemberPassport'
import { COMMITTEES, committeeOf, committeesOfRecord } from './committees'

export type MilestoneFamily = 'journey' | 'role' | 'lead' | 'committees' | 'glory' | 'flops' | 'passport' | 'memory'

export const FAMILY_NAMES: Record<MilestoneFamily, string> = {
  journey: 'El viaje',
  role: 'Tu rol',
  lead: 'Coordis',
  committees: 'Tus comités',
  glory: 'La Carrera',
  flops: 'Los osos',
  passport: 'Tu pasaporte',
  memory: 'Recuerdos',
}

interface Def {
  key: string
  family: MilestoneFamily
  name: string
  need: number
  what: string // what it means, said in its window
  how: string // how to get it, for the ones still to come
  repeats?: boolean // it can be won again in another Carrera: one stamp in the suitcase for each time
}

/** One for who has coordinated each committee; their name is the one the committee has today. */
const coordi = <K extends string>(committee: K) =>
  ({ key: `lead-${committee}` as const, family: 'lead', name: '', need: 1, what: '', how: '' }) as const

// in the order they are listed
const DEFS = [
  { key: 'vest', family: 'journey', name: 'Chalequito', need: 1, what: 'Tu primera inducción como inductor: te pusiste el chaleco.', how: 'Vive tu primera inducción.' },
  { key: 'hoodie', family: 'journey', name: 'Saco', need: 2, what: 'Volviste: tu segunda inducción, ya con saco.', how: 'Regresa a una segunda inducción.' },
  { key: 'traveller', family: 'journey', name: 'Viejito', need: 3, what: 'Tres inducciones sirviendo a los neos. Ya conoces el camino.', how: 'Completa tres inducciones.' },
  { key: 'legend', family: 'journey', name: 'Leyenda', need: 5, what: 'Cinco inducciones: ya eres parte de la historia.', how: 'Completa cinco inducciones.' },
  { key: 'ancestor', family: 'journey', name: 'Ancestro', need: 1, what: 'Ya no eres inductor: ahora los demás cuentan tus historias.', how: 'Llega el día en que dejes de ser inductor.' },

  { key: 'runner', family: 'role', name: 'En la pista', need: 1, what: 'Corriste una Carrera al lado de un grupo de neos.', how: 'Corre una Carrera con un grupo.' },
  { key: 'base', family: 'role', name: 'Guardián de base', need: 1, what: 'Atendiste una base y viste llegar a los grupos.', how: 'Atiende una base en una Carrera.' },
  { key: 'bothsides', family: 'role', name: 'Los dos lados', need: 2, what: 'Has corrido y has atendido base: sabes cómo se vive desde ambos lados.', how: 'Corre una Carrera y atiende una base en otra.' },
  { key: 'judge', family: 'role', name: 'Juez impecable', need: 1, what: 'En tu base no hubo que corregir ni un punto.', how: 'Atiende una base sin que haya que corregir sus puntos.' },
  { key: 'fullhouse', family: 'role', name: 'Casa llena', need: 10, what: 'Diez cruces jugados en tus bases.', how: 'Atiende diez cruces en tus bases.' },
  { key: 'express', family: 'role', name: 'Exprés', need: 1, repeats: true, what: 'Tu base fue la más rápida: los grupos entraban y salían.', how: 'Que tu base sea la que menos se demore en sus cruces.' },

  coordi('conzumo'),
  coordi('carrera'),
  coordi('meraki'),
  coordi('bienvenida'),
  coordi('caos'),
  coordi('clausura'),

  { key: 'chameleon', family: 'committees', name: 'Camaleón', need: 3, what: 'Has estado en tres comités distintos.', how: 'Pasa por tres comités distintos.' },
  { key: 'allsix', family: 'committees', name: 'Vuelta completa', need: 6, what: 'Pasaste por todos los comités de la inducción.', how: 'Pasa por todos los comités.' },
  { key: 'doubleshift', family: 'committees', name: 'Doble turno', need: 2, what: 'Estuviste en dos comités en una misma inducción.', how: 'Entra a dos comités en una inducción.' },

  { key: 'firstwin', family: 'glory', name: 'Primer triunfo', need: 1, what: 'Tu grupo ganó un cruce contigo al lado.', how: 'Gana un cruce con tu grupo.' },
  { key: 'streak', family: 'glory', name: 'En racha', need: 3, what: 'Tres cruces ganados seguidos en una Carrera.', how: 'Gana tres cruces seguidos en una Carrera.' },
  { key: 'podium', family: 'glory', name: 'Al podio', need: 1, what: 'Tu grupo quedó entre los tres primeros.', how: 'Queda entre los tres primeros de una Carrera.' },
  { key: 'champion', family: 'glory', name: 'Campeones', need: 1, what: 'Tu grupo ganó la Carrera.', how: 'Gana una Carrera con tu grupo.' },
  { key: 'barra', family: 'glory', name: 'Ganador de barras', need: 1, repeats: true, what: 'Tu grupo fue el que más barras ganó en la Carrera.', how: 'Que tu grupo sea el que más barras gane en una Carrera.' },
  { key: 'pregunta', family: 'glory', name: 'Ganador de preguntas', need: 1, repeats: true, what: 'Tu grupo fue el que más preguntas ganó en la Carrera.', how: 'Que tu grupo sea el que más preguntas gane en una Carrera.' },
  { key: 'minijuego', family: 'glory', name: 'Ganador de minijuegos', need: 1, repeats: true, what: 'Tu grupo fue el que más minijuegos ganó en la Carrera.', how: 'Que tu grupo sea el que más minijuegos gane en una Carrera.' },
  { key: 'sweep', family: 'glory', name: 'Barrida', need: 1, what: 'Tu grupo ganó un cruce 3 a 0.', how: 'Gana las tres pruebas de un mismo cruce.' },
  { key: 'comeback', family: 'glory', name: 'Remontada', need: 1, what: 'Empezaron perdiendo y terminaron en el podio.', how: 'Pierde el primer cruce y termina en el podio.' },
  { key: 'punctual', family: 'glory', name: 'Puntuales', need: 1, what: 'Todos tus cruces empezaron a tiempo.', how: 'Termina una Carrera sin que ningún cruce tuyo empiece tarde.' },

  // the other side of the Carrera, to laugh at it
  { key: 'firstloss', family: 'flops', name: 'Casi casi', need: 1, what: 'Tu grupo perdió un cruce contigo al lado. Casi, casi.', how: 'Pierde un cruce con tu grupo.' },
  { key: 'jinxed', family: 'flops', name: 'Salados', need: 3, what: 'Tres cruces perdidos seguidos. Alguien que les haga una limpia.', how: 'Pierde tres cruces seguidos en una Carrera.' },
  { key: 'fourth', family: 'flops', name: 'Cuarto, qué rabia', need: 1, what: 'Tu grupo quedó cuarto: el podio estaba ahí mismo.', how: 'Queda de cuarto en una Carrera.' },
  { key: 'bottom', family: 'flops', name: 'El sótano', need: 1, what: 'Tu grupo quedó entre los tres últimos. Alguien tenía que hacerlo.', how: 'Queda entre los tres últimos de una Carrera.' },
  { key: 'lostbarra', family: 'flops', name: 'Afónicos', need: 1, repeats: true, what: 'Tu grupo fue el que más barras perdió en la Carrera.', how: 'Que tu grupo sea el que más barras pierda en una Carrera.' },
  { key: 'lostpregunta', family: 'flops', name: 'En blanco', need: 1, repeats: true, what: 'Tu grupo fue el que más preguntas perdió en la Carrera.', how: 'Que tu grupo sea el que más preguntas pierda en una Carrera.' },
  { key: 'lostminijuego', family: 'flops', name: 'Troncos', need: 1, repeats: true, what: 'Tu grupo fue el que más minijuegos perdió en la Carrera.', how: 'Que tu grupo sea el que más minijuegos pierda en una Carrera.' },
  { key: 'swept', family: 'flops', name: 'Trapeados', need: 1, what: 'Tu grupo perdió un cruce 3 a 0. Trapearon con ustedes.', how: 'Pierde las tres pruebas de un mismo cruce.' },
  { key: 'late', family: 'flops', name: 'Cinco minuticos', need: 1, what: 'Un cruce tuyo empezó tarde. «Ya vamos llegando».', how: 'Que un cruce de tu grupo empiece tarde.' },
  { key: 'stayed', family: 'flops', name: 'Se quedaron a vivir', need: 1, repeats: true, what: 'En tu base los cruces duraron más que en ninguna. Ya les iban a cobrar arriendo.', how: 'Que tu base sea la que más se demore en sus cruces.' },
  { key: 'woken', family: 'flops', name: 'Despierten', need: 1, what: 'El coordi les tuvo que mandar un afán. ¿Siguen ahí?', how: 'Que el coordi tenga que apurar a tu base.' },
  { key: 'intense', family: 'flops', name: 'Intensos', need: 1, repeats: true, what: 'Ninguna base apuró tanto a los grupos como la tuya.', how: 'Que tu base sea la que más apure a los grupos.' },
  { key: 'var', family: 'flops', name: 'Llamen al VAR', need: 1, what: 'Hubo que corregir un punto de tu base.', how: 'Que haya que corregir un punto de tu base.' },

  { key: 'stamps', family: 'passport', name: 'Cazasellos', need: 10, what: 'Diez sellos de bases en tu pasaporte.', how: 'Junta diez sellos de bases.' },
  { key: 'stamps25', family: 'passport', name: 'Muy sellado', need: 25, what: 'Veinticinco sellos: tu pasaporte ya ha visto de todo.', how: 'Junta veinticinco sellos de bases.' },
  { key: 'doubleu', family: 'passport', name: 'Doble U', need: 1, what: 'Doble programa: una carrera no te bastaba.', how: 'Estudia doble programa.' },
  { key: 'explorer', family: 'passport', name: 'Explorador', need: 10, what: 'Conoces diez bases distintas.', how: 'Pasa por diez bases distintas.' },
  { key: 'stamps50', family: 'passport', name: 'Sin páginas', need: 50, what: 'Cincuenta sellos de bases. Ya casi no caben.', how: 'Junta cincuenta sellos de bases.' },

  { key: 'letter', family: 'memory', name: 'Querido yo', need: 1, what: 'Le escribiste una carta a tu yo del futuro.', how: 'Escribe una carta a tu yo del futuro.' },
  { key: 'capsule', family: 'memory', name: 'Cápsula del tiempo', need: 1, what: 'Abriste una carta que te escribiste en otra inducción.', how: 'Abre una carta a tu yo del futuro.' },
  { key: 'company', family: 'memory', name: 'Buena compañía', need: 10, what: 'Has compartido comité, grupo o base con diez personas.', how: 'Comparte equipo con diez personas.' },
  { key: 'crowd', family: 'memory', name: 'Todo el mundo', need: 30, what: 'Treinta compañeros de equipo. Ya te conoce todo el mundo.', how: 'Comparte equipo con treinta personas.' },
  { key: 'reunion', family: 'memory', name: 'Reencuentro', need: 1, what: 'Volviste a compartir equipo con alguien en otra inducción.', how: 'Vuelve a compartir equipo con alguien en otra inducción.' },
] as const satisfies readonly Def[]

export type MilestoneKey = (typeof DEFS)[number]['key']

export interface Milestone extends Def {
  key: MilestoneKey
  have: number
  earned: boolean
  term: string | null // the induction it was earned in, when it is known
  times: (string | null)[] // every induction it was won in, for the ones that repeat
}

export const MILESTONE_COUNT = DEFS.length

/** One hit for every time something happened, the oldest first, each with its induction when it is known. */
type Hits = (string | null)[]

const byTerm = (a: string | null, b: string | null) => (a ?? '').localeCompare(b ?? '')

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
  const ran = hitsOf(stampsBy('visited'))
  const hosted = hitsOf(stampsBy('hosted'))
  const seals = hitsOf(stampsBy('visited', 'hosted'))

  // committees: the different ones, two at once and the ones coordinated
  const doubled = oldest.find((r) => committeesOf(r).length >= 2)
  const busiest: Hits = doubled ? [doubled.term.name, doubled.term.name] : oldest.some((r) => committeesOf(r).length) ? [null] : []
  const leadOf = (committee: string): Hits => oldest.filter((r) => committeesOf(r).some((c) => c.lead && c.key === committee)).map((r) => r.term.name)
  const differentCommittees = firstOfEach(oldest, (r) => committeesOf(r).map((c) => c.key))

  // the Carrera: only what has been announced
  const announced = (data.results ?? [])
    .filter((r) => r.announced)
    .map((r) => ({ place: r.place, term: termOf.get(r.record_id) ?? null, awards: r.awards ?? [], matches: [...(r.matches ?? [])].sort((a, b) => a.round - b.round) }))
    .sort((a, b) => byTerm(a.term, b.term))
  const placed = (best: number): Hits => announced.filter((r) => typeof r.place === 'number' && r.place <= best).map((r) => r.term)
  const awarded = (award: string): Hits => announced.filter((r) => r.awards.includes(award)).map((r) => r.term)
  const wins: Hits = announced.flatMap((r) => r.matches.filter((m) => m.outcome === 'won').map(() => r.term))
  let streak: Hits = []
  for (const r of announced) {
    let run: Hits = []
    for (const m of r.matches) {
      run = m.outcome === 'won' ? [...run, r.term] : []
      if (run.length > streak.length) streak = run
    }
  }
  const comebacks: Hits = announced.filter((r) => typeof r.place === 'number' && r.place <= 3 && r.matches[0]?.outcome === 'lost').map((r) => r.term)
  const losses: Hits = announced.flatMap((r) => r.matches.filter((m) => m.outcome === 'lost').map(() => r.term))
  let jinx: Hits = []
  for (const r of announced) {
    let run: Hits = []
    for (const m of r.matches) {
      run = m.outcome === 'lost' ? [...run, r.term] : []
      if (run.length > jinx.length) jinx = run
    }
  }
  // an ancestor left the induction: it is said on their person, not on any induction
  const latest = oldest[oldest.length - 1]?.term.name ?? null
  const ancestor: Hits = data.person.status === 'ancestor' ? [latest] : []
  const doubleu: Hits = data.person.second_career?.trim() ? [latest] : []

  // the team mates of each induction (group, base and committee), and who came back into a team of a later one
  const matesOf = (r: MemberRecord) => (data.people ?? []).filter((p) => p.record_id === r.id && (p.kind === 'partner' || p.kind === 'committee')).map((p) => p.person_id)
  const mates = firstOfEach(oldest, matesOf)
  const met = new Set<string>()
  const reunions: Hits = []
  for (const r of oldest) {
    const now = matesOf(r)
    if (now.some((p) => met.has(p))) reunions.push(r.term.name)
    for (const p of now) met.add(p)
  }

  const letters = data.future?.letters ?? []
  const carreraStamps = hitsOf(stampsBy('coordinated'))

  const hits: Record<MilestoneKey, Hits> = {
    vest: inductions,
    hoodie: inductions,
    traveller: inductions,
    legend: inductions,
    ancestor,
    doubleu,
    fourth: announced.filter((r) => r.place === 4).map((r) => r.term),
    runner: ran,
    base: hosted,
    bothsides: [...ran.slice(0, 1), ...hosted.slice(0, 1)].sort(byTerm),
    judge: awarded('judge'),
    fullhouse: hosted,
    'lead-conzumo': leadOf('conzumo'),
    // who coordinated a whole Carrera was its coordi, whatever the committees say
    'lead-carrera': [...leadOf('carrera'), ...carreraStamps].sort(byTerm),
    'lead-meraki': leadOf('meraki'),
    'lead-bienvenida': leadOf('bienvenida'),
    'lead-caos': leadOf('caos'),
    'lead-clausura': leadOf('clausura'),
    chameleon: differentCommittees,
    allsix: differentCommittees,
    doubleshift: busiest,
    firstwin: wins,
    streak,
    podium: placed(3),
    champion: placed(1),
    barra: awarded('barra'),
    pregunta: awarded('pregunta'),
    minijuego: awarded('minijuego'),
    sweep: awarded('sweep'),
    comeback: comebacks,
    punctual: awarded('punctual'),
    express: awarded('express'),
    stayed: awarded('stayed'),
    woken: awarded('woken'),
    intense: awarded('intense'),
    var: awarded('var'),
    firstloss: losses,
    jinxed: jinx,
    bottom: awarded('bottom'),
    lostbarra: awarded('lost-barra'),
    lostpregunta: awarded('lost-pregunta'),
    lostminijuego: awarded('lost-minijuego'),
    swept: awarded('swept'),
    late: awarded('late'),
    stamps: seals,
    stamps25: seals,
    explorer: hitsOf(firsts(stampsBy('visited', 'hosted'), (s) => s.base_name ?? '')),
    stamps50: seals,
    letter: letters.map(() => null),
    capsule: letters.filter((l) => l.opened && l.message).map((l) => l.opens_in).sort(),
    company: mates,
    crowd: mates,
    reunion: reunions,
  }

  return DEFS.map((d): Milestone => {
    // «todos los comités» is as many as there are today; the coordi ones are named after their committee
    const need = d.key === 'allsix' ? COMMITTEES.length : d.need
    const list = hits[d.key]
    const earned = list.length >= need
    const repeats = 'repeats' in d && d.repeats
    return { ...d, ...(d.family === 'lead' ? coordiTexts(d.key.slice('lead-'.length)) : {}), need, have: Math.min(list.length, need), earned, term: earned ? list[need - 1] : null, times: repeats ? list : [] }
  })
}

/** «Coordi de Meraki», «Coordi del Chalecómite»: with the name the committee has today. */
function coordiTexts(key: string): { name: string; what: string; how: string } {
  const committee = committeeOf(key)?.name ?? key.charAt(0).toUpperCase() + key.slice(1)
  const of = /^chale/i.test(committee) ? `del ${committee}` : `de ${committee}`
  return { name: `Coordi ${of}`, what: `Fuiste coordi ${of}: otros contaron contigo.`, how: `Coordina ${committee} en una inducción.` }
}

export const earnedCount = (milestones: Milestone[]) => milestones.filter((m) => m.earned).length

export const STICKERS_PER_CASE = 8

const chunks = <T>(list: T[], size: number): T[][] => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

/** The suitcases of a person: a stamp for what has been earned (one for each time, if it repeats), the oldest first, as many suitcases as it takes
 *  (always at least one). */
export function suitcasesOf(milestones: Milestone[]): Milestone[][] {
  const stamps = milestones
    .filter((m) => m.earned)
    .flatMap((m) => (m.times.length ? m.times.map((term) => ({ ...m, term })) : [m]))
    .sort((a, b) => byTerm(a.term, b.term))
  return stamps.length ? chunks(stamps, STICKERS_PER_CASE) : [[]]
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
