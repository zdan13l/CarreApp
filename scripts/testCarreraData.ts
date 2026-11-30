// The data the permanent TEST carrera ("Carrera de prueba", the one marked PRUEBA in Todas las carreras) comes with, so it can be tested at once and
// nobody has to configure anything: 7 groups named after fruits, 4 bases with their information and five questions with their answers, the
// matches of 6 rounds (7 groups: one rests every round, so the rest can be tried too), the minutes between the bases and a login for every
// group (the runner of the GPS) and every base. Nothing here has to do with the theme of any real carrera (no mythology): it is made-up on purpose.
// It is plain data and a few pure functions: scripts/seed-test-carrera.ts writes it to the database and tests/ check it against the real rules.
import { generateSchedule } from '../src/lib/schedule'

export const TEST_MAX_TRAVEL_MINUTES = 8
export const TEST_ROUNDS = 6
/** The pictures that ship with the app, used while nobody uploads a real one: with them the carrera can be enabled at once. */
export const TEST_PHOTOS = ['/campus.jpg', '/campus-800.jpg', '/campus-noche.jpg']
/** Every login of the test carrera starts like this, so they can be told apart (and cleaned) from the real ones. */
export const TEST_USER_PREFIX = 'prueba.'

export const TEST_GROUPS = ['Mangos', 'Fresas', 'Limones', 'Uvas', 'Piñas', 'Papayas', 'Cerezas']

export interface TestBase {
  name: string
  info: string
  lat: number
  lng: number
  questions: [string, string][] // the question and its answer
}

export const TEST_BASES: TestBase[] = [
  {
    name: 'Faro',
    info: 'Equilibrio: cada grupo arma una torre con vasos y la mantiene en pie 30 segundos. Gana quien la sostenga con más vasos.',
    lat: 4.6286,
    lng: -74.0647,
    questions: [
      ['¿Cuál es el planeta más cercano al Sol?', 'Mercurio.'],
      ['¿Cuántos lados tiene un hexágono?', 'Seis.'],
      ['¿Cuál es el océano más grande del mundo?', 'El Pacífico.'],
      ['¿Qué gas respiramos para vivir?', 'El oxígeno.'],
      ['¿Cuántos días tiene un año bisiesto?', '366.'],
    ],
  },
  {
    name: 'Mercado',
    info: 'Compras: con cinco monedas, cada grupo "compra" tres cosas de la lista. Gana quien complete la lista gastando menos monedas.',
    lat: 4.6279,
    lng: -74.0639,
    questions: [
      ['¿Cuál es la capital de Colombia?', 'Bogotá.'],
      ['¿Qué color sale de mezclar azul con amarillo?', 'Verde.'],
      ['¿Cuántas patas tiene una araña?', 'Ocho.'],
      ['¿Cuál es el río más largo que corre solo por Colombia?', 'El Magdalena.'],
      ['¿Qué fruta es la base del guacamole?', 'El aguacate.'],
    ],
  },
  {
    name: 'Estación',
    info: 'Rompecabezas: antes de que el reloj marque dos minutos, el grupo debe armar un rompecabezas de cuatro piezas. Gana el más rápido.',
    lat: 4.6292,
    lng: -74.0656,
    questions: [
      ['¿Cuántos minutos tiene una hora?', 'Sesenta.'],
      ['¿En qué continente está Egipto?', 'En África.'],
      ['¿Cuál es el animal terrestre más grande?', 'El elefante africano.'],
      ['¿Cuántas notas musicales hay?', 'Siete.'],
      ['¿Qué instrumento tiene teclas blancas y negras?', 'El piano.'],
    ],
  },
  {
    name: 'Mirador',
    info: 'Puntería: cada grupo lanza cinco aros a unas botellas. Gana quien enganche más; si empatan, un lanzamiento de desempate.',
    lat: 4.6297,
    lng: -74.0643,
    questions: [
      ['¿Cuántos jugadores de un equipo hay en la cancha en el baloncesto?', 'Cinco.'],
      ['¿Quién pintó la Mona Lisa?', 'Leonardo da Vinci.'],
      ['¿Qué planeta se conoce como el planeta rojo?', 'Marte.'],
      ['¿Cuál es el hueso más largo del cuerpo humano?', 'El fémur.'],
      ['¿Cómo se llama el satélite natural de la Tierra?', 'La Luna.'],
    ],
  },
]

export interface TestMatch {
  round: number
  base: string
  teamA: string
  teamB: string
}

/** The matches of the test carrera, made with the SAME generator the coordinator's screen uses: nobody meets twice, a group plays once per round. */
export function testMatches(): TestMatch[] {
  return generateSchedule(TEST_GROUPS, TEST_BASES.map((b) => b.name), TEST_ROUNDS).map((m) => ({ round: m.round_number, base: m.base_id, teamA: m.team_a, teamB: m.team_b }))
}

/** The minutes it takes to walk from every base to every other one (3, 4 or 5, different for each leg). */
export function testTravel(): { from: string; to: string; minutes: number }[] {
  const out: { from: string; to: string; minutes: number }[] = []
  TEST_BASES.forEach((a, i) => TEST_BASES.forEach((b, j) => i !== j && out.push({ from: a.name, to: b.name, minutes: 3 + ((i + 2 * j) % 3) })))
  return out
}

export interface TestLogin {
  kind: 'Grupo' | 'Base'
  name: string // the group or the base it belongs to
  username: string
  fullName: string
  role: 'runner' | 'base'
}

/** One login per group (it is the runner designated for the GPS) and one per base: prueba.c1 … prueba.c7 and prueba.i1 … prueba.i4. */
export function testLogins(): TestLogin[] {
  return [
    ...TEST_GROUPS.map((name, i): TestLogin => ({ kind: 'Grupo', name, username: `${TEST_USER_PREFIX}c${i + 1}`, fullName: `Corredor ${name}`, role: 'runner' })),
    ...TEST_BASES.map((b, i): TestLogin => ({ kind: 'Base', name: b.name, username: `${TEST_USER_PREFIX}i${i + 1}`, fullName: `Inductor ${b.name}`, role: 'base' })),
  ]
}
