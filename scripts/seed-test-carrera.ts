// Leaves the permanent TEST carrera ("Carrera de prueba", marked PRUEBA) ready to be tried at once: groups, bases with their information and questions,
// the matches, the minutes between bases and a login for every group and every base (see scripts/testCarreraData.ts). It touches ONLY that carrera:
// no other carrera, no person's passport and no real user is read or changed. It talks to Supabase with the service-role key, so it runs on the
// maintainer's computer and never ships with the app.
//
//   npx tsx --env-file=.env.local scripts/seed-test-carrera.ts --dry            # shows what it would do, touches nothing
//   npx tsx --env-file=.env.local scripts/seed-test-carrera.ts --yes            # loads it (refuses if the test carrera already has groups)
//   npx tsx --env-file=.env.local scripts/seed-test-carrera.ts --yes --reset    # empties the test carrera first (its groups, bases, matches and prueba.* logins)
//
// Needs VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (gitignored). Writes the Excel with every @ and password (the passwords exist only
// at this moment): keep it OUT of git (credenciales-*.xlsx is ignored). The carrera is NOT enabled: that is a click in its Resumen y control (only one
// carrera can be active at a time and the real one may be).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import writeXlsxFile from 'write-excel-file/node'
import { generatePassword } from '../src/lib/password'
import {
  TEST_BASES, TEST_GROUPS, TEST_MAX_TRAVEL_MINUTES, TEST_ROUNDS, TEST_TERM, TEST_USER_PREFIX, testBasePhoto, testBaseSeal, testGroupPhoto, testLogins, testMatches, testTravel,
} from './testCarreraData'

const EMAIL_DOMAIN = 'carreapp.test'
const args = process.argv.slice(2)
const flag = (n: string) => args.includes(`--${n}`)
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`)
  return i >= 0 ? args[i + 1] : undefined
}
const must = <T>(r: { data: T; error: { message: string } | null }, what: string): T => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`)
  return r.data
}

async function main() {
  const matches = testMatches()
  const logins = testLogins()
  console.log(`\nCarrera de prueba: ${TEST_GROUPS.length} grupos (${TEST_GROUPS.join(', ')}) · ${TEST_BASES.length} bases (${TEST_BASES.map((b) => b.name).join(', ')})`)
  console.log(`  ${matches.length} cruces en ${TEST_ROUNDS} rondas · ${testTravel().length} tiempos entre bases · ${logins.length} usuarios (${TEST_USER_PREFIX}c1 … ${TEST_USER_PREFIX}i${TEST_BASES.length})`)
  if (flag('dry') || !flag('yes')) {
    console.log('\nModo de prueba: no se tocó nada. Para cargarla de verdad agrega --yes (y --reset si ya tiene datos).')
    return
  }

  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Faltan VITE_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local.')
  const db: SupabaseClient = createClient(url, key, { auth: { persistSession: false } })

  const event = must(await db.from('events').select('id, name, phase, terms(name)').eq('is_test', true).maybeSingle(), 'buscar la carrera de prueba')
  if (!event) throw new Error('No existe la carrera de prueba (falta la migración 0036).')
  const term = (event as { terms?: { name: string } | { name: string }[] | null }).terms
  if ((Array.isArray(term) ? term[0]?.name : term?.name) !== TEST_TERM) throw new Error('La carrera de prueba todavía usa el semestre de una carrera real: aplica antes la migración 0058.')
  if (event.phase === 'started' || event.phase === 'finished') throw new Error(`La carrera de prueba está "${event.phase}": termínala y reiníciala (o finalízala) antes de cargarle datos.`)

  const { count } = await db.from('teams').select('id', { count: 'exact', head: true }).eq('event_id', event.id)
  if ((count ?? 0) > 0) {
    if (!flag('reset')) throw new Error(`La carrera de prueba ya tiene ${count} grupos. Agrega --reset para vaciarla y volver a cargarla.`)
    await emptyTestCarrera(db, event.id)
  }

  must(await db.from('events').update({ max_travel_minutes: TEST_MAX_TRAVEL_MINUTES }).eq('id', event.id), 'tiempo máximo de traslado')

  const teams = must(
    await db.from('teams').insert(TEST_GROUPS.map((name, i) => ({ event_id: event.id, name, photo_path: testGroupPhoto(name), sort_order: i + 1 }))).select('id, name'),
    'crear los grupos',
  )
  const bases = must(
    await db.from('bases').insert(TEST_BASES.map((b, i) => ({ event_id: event.id, name: b.name, location_photo_path: testBasePhoto(b.name), lat: b.lat, lng: b.lng, sort_order: i + 1 }))).select('id, name'),
    'crear las bases',
  )
  const teamId = new Map(teams.map((t) => [t.name, t.id]))
  const baseId = new Map(bases.map((b) => [b.name, b.id]))
  // the seals of its bases: uploaded for the carrera in the order of the bases, each goes to the next base without one (0060)
  for (const [i, b] of TEST_BASES.entries()) must(await db.from('custom_seals').insert({ event_id: event.id, ...testBaseSeal(b.name, i) }), 'sellos de las bases')
  must(await db.from('base_details').insert(TEST_BASES.map((b) => ({ base_id: baseId.get(b.name)!, info: b.info }))), 'información de las bases')
  must(await db.from('base_questions').insert(TEST_BASES.flatMap((b) => b.questions.map(([question, answer], k) => ({ base_id: baseId.get(b.name)!, position: k + 1, question, answer })))), 'preguntas de las bases')
  must(await db.from('matches').insert(matches.map((m) => ({ event_id: event.id, round_number: m.round, base_id: baseId.get(m.base)!, team_a: teamId.get(m.teamA)!, team_b: teamId.get(m.teamB)! }))), 'crear los cruces')
  must(await db.from('base_travel_times').insert(testTravel().map((t) => ({ event_id: event.id, from_base_id: baseId.get(t.from)!, to_base_id: baseId.get(t.to)!, minutes: t.minutes }))), 'tiempos entre bases')

  const credentials: { l: ReturnType<typeof testLogins>[number]; password: string }[] = []
  for (const l of logins) {
    const password = generatePassword()
    const created = await db.auth.admin.createUser({ email: `${l.username}@${EMAIL_DOMAIN}`, password, email_confirm: true })
    if (created.error || !created.data.user) throw new Error(`crear ${l.username}: ${created.error?.message}`)
    const id = created.data.user.id
    must(await db.from('profiles').insert({ id, username: l.username, full_name: l.fullName, role: l.role, event_id: event.id }), `perfil ${l.username}`)
    if (l.role === 'runner') must(await db.from('team_runners').insert({ team_id: teamId.get(l.name)!, user_id: id, is_gps_tracker: true }), `grupo de ${l.username}`)
    else must(await db.from('base_staff').insert({ base_id: baseId.get(l.name)!, user_id: id }), `base de ${l.username}`)
    credentials.push({ l, password })
  }

  const problems = must(await db.rpc('event_problems', { p_event: event.id }), 'revisar lo que falta') as string[]
  console.log(problems.length === 0 ? '\nLa carrera de prueba quedó lista para habilitarse: no falta nada.' : `\nTodavía falta:\n${problems.map((p) => `  - ${p}`).join('\n')}`)

  const bold = (value: string) => ({ value, fontWeight: 'bold' as const })
  const out = opt('out') ?? 'credenciales-prueba.xlsx'
  await writeXlsxFile([
    {
      data: [['Tipo', 'Nombre', 'Usuario (@)', 'Contraseña'].map(bold), ...credentials.map(({ l, password }) => [l.kind, l.name, l.username, password].map((value) => ({ value })))],
      sheet: 'Carrera de prueba',
      columns: [{ width: 10 }, { width: 18 }, { width: 18 }, { width: 24 }],
    },
  ]).toFile(out)
  console.log(`Usuarios y contraseñas guardados en ${out}. No lo subas a git.`)
}

/** Empties ONLY the test carrera: its matches, groups and bases (with what hangs from them) and its prueba.* logins. */
async function emptyTestCarrera(db: SupabaseClient, eventId: string) {
  const people = must(await db.from('profiles').select('id, username').eq('event_id', eventId).like('username', `${TEST_USER_PREFIX}%`), 'buscar los usuarios de prueba')
  for (const p of people) {
    const { error } = await db.auth.admin.deleteUser(p.id)
    if (error) throw new Error(`borrar ${p.username}: ${error.message}`)
  }
  must(await db.from('matches').delete().eq('event_id', eventId), 'vaciar los cruces')
  must(await db.from('teams').delete().eq('event_id', eventId), 'vaciar los grupos')
  must(await db.from('bases').delete().eq('event_id', eventId), 'vaciar las bases')
  must(await db.from('custom_seals').delete().eq('event_id', eventId), 'vaciar los sellos de las bases') // its own drawings: they are loaded again
  console.log(`Se vació la carrera de prueba (${people.length} usuarios de prueba).`)
}

main().catch((e) => {
  console.error(`\nERROR: ${e.message}`)
  process.exit(1)
})
