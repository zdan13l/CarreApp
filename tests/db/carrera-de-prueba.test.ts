// The data the permanent TEST carrera comes with (scripts/testCarreraData.ts, loaded by scripts/seed-test-carrera.ts): it is written to the database
// the same way the script does, under the real rules, and the carrera must be ready to be enabled with nothing left to configure.
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  TEST_BASES, TEST_GROUPS, TEST_MAX_TRAVEL_MINUTES, TEST_ROUNDS, TEST_TERM, TEST_THEME, testBasePhoto, testBaseSeal, testGroupPhoto, testLogins, testMatches, testTravel,
} from '../../scripts/testCarreraData'
import { createDb, type TestDb } from './harness'
import { getAdmin } from './seed'

let db: TestDb
let eventId = ''
beforeAll(async () => {
  db = await createDb()
  const [event] = await db.sql<{ id: string }>(`select id from public.events where is_test`)
  eventId = event.id
})
afterAll(async () => {
  await db.close()
})

const ids = async (table: string) => new Map((await db.sql<{ id: string; k: string }>(`select id, name as k from public.${table} where event_id = $1`, [eventId])).map((r) => [r.k, r.id]))

describe('the test carrera comes ready', () => {
  it('the data does not smell of mythology: random names, on purpose', () => {
    const text = [...TEST_GROUPS, ...TEST_BASES.flatMap((b) => [b.name, b.info, ...b.questions.flat()])].join(' ').toLowerCase()
    for (const word of ['dios', 'mitolog', 'vikingo', 'samur', 'azteca', 'gladiador', 'nórdic', 'nordic', 'griego', 'zeus', 'thor', 'odín', 'hércules', 'titán', 'fénix', 'dragón']) expect(text, word).not.toContain(word)
  })

  it('has the groups, the bases, five questions with answer in each base, the matches, the minutes and a login for every group and base', async () => {
    for (const [i, name] of TEST_GROUPS.entries()) await db.sql(`insert into public.teams (event_id, name, photo_path, sort_order) values ($1, $2, $3, $4)`, [eventId, name, testGroupPhoto(name), i + 1])
    for (const [i, b] of TEST_BASES.entries()) {
      const [row] = await db.sql<{ id: string }>(`insert into public.bases (event_id, name, location_photo_path, lat, lng, sort_order) values ($1, $2, $3, $4, $5, $6) returning id`, [eventId, b.name, testBasePhoto(b.name), b.lat, b.lng, i + 1])
      await db.sql(`insert into public.base_details (base_id, info) values ($1, $2)`, [row.id, b.info])
      for (const [k, [question, answer]] of b.questions.entries()) await db.sql(`insert into public.base_questions (base_id, position, question, answer) values ($1, $2, $3, $4)`, [row.id, k + 1, question, answer])
    }
    for (const [i, b] of TEST_BASES.entries()) {
      const s = testBaseSeal(b.name, i)
      await db.sql(`insert into public.custom_seals (event_id, name, culture, color, path) values ($1, $2, $3, $4, $5)`, [eventId, s.name, s.culture, s.color, s.path])
    }
    const teams = await ids('teams')
    const bases = await ids('bases')
    await db.sql(`update public.events set max_travel_minutes = $2 where id = $1`, [eventId, TEST_MAX_TRAVEL_MINUTES])
    for (const m of testMatches()) await db.sql(`insert into public.matches (event_id, round_number, base_id, team_a, team_b) values ($1, $2, $3, $4, $5)`, [eventId, m.round, bases.get(m.base), teams.get(m.teamA), teams.get(m.teamB)])
    for (const t of testTravel()) await db.sql(`insert into public.base_travel_times (event_id, from_base_id, to_base_id, minutes) values ($1, $2, $3, $4)`, [eventId, bases.get(t.from), bases.get(t.to), t.minutes])
    for (const l of testLogins()) {
      const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${l.username}@carreapp.test`])
      await db.sql(`insert into public.profiles (id, username, full_name, role, event_id) values ($1, $2, $3, $4, $5)`, [u.id, l.username, l.fullName, l.role, eventId])
      if (l.role === 'runner') await db.sql(`insert into public.team_runners (team_id, user_id, is_gps_tracker) values ($1, $2, true)`, [teams.get(l.name), u.id])
      else await db.sql(`insert into public.base_staff (base_id, user_id) values ($1, $2)`, [bases.get(l.name), u.id])
    }

    // nothing is missing to enable it: no photo, information, question or user is left to add
    const [{ problems }] = await db.sql<{ problems: string[] }>(`select public.event_problems($1) as problems`, [eventId])
    expect(problems).toEqual([])
    const count = async (sql: string) => Number((await db.sql<{ n: string }>(sql, [eventId]))[0].n)
    expect(await count(`select count(*) as n from public.teams where event_id = $1`)).toBe(TEST_GROUPS.length)
    expect(await count(`select count(*) as n from public.base_questions q join public.bases b on b.id = q.base_id where b.event_id = $1 and length(trim(q.answer)) > 0`)).toBe(TEST_BASES.length * 5)
    expect(await count(`select count(*) as n from public.matches where event_id = $1`)).toBe(testMatches().length)
    expect(await count(`select count(*) as n from public.base_travel_times where event_id = $1`)).toBe(TEST_BASES.length * (TEST_BASES.length - 1))
    expect(await count(`select count(*) as n from public.profiles where event_id = $1 and username like 'prueba.%'`)).toBe(TEST_GROUPS.length + TEST_BASES.length)
    expect((await db.sql<{ max_travel_minutes: number }>(`select max_travel_minutes from public.events where id = $1`, [eventId]))[0].max_travel_minutes).toBe(TEST_MAX_TRAVEL_MINUTES)
  })

  it('and it can be enabled: the coordi moves it to Habilitada through the same control as always', async () => {
    const [admin] = await db.sql<{ id: string }>(`insert into auth.users (email) values ('coordi.prueba@carreapp.test') returning id`)
    await db.sql(`insert into public.profiles (id, username, full_name, role) values ($1, 'coordi.prueba', 'Coordi', 'admin')`, [admin.id])
    await db.sql(`update public.events set is_active = false where is_active`)
    await db.asUser(admin.id).sql(`select public.event_action($1, 'enable')`, [eventId])
    expect((await db.sql<{ phase: string }>(`select phase from public.events where id = $1`, [eventId]))[0].phase).toBe('enabled')
  })
})

describe('the schedule of the test carrera', () => {
  const matches = testMatches()

  it('nobody meets twice, a group plays once per round and a base hosts one match per round', () => {
    const pairs = matches.map((m) => [m.teamA, m.teamB].sort().join('|'))
    expect(new Set(pairs).size).toBe(pairs.length)
    for (let r = 1; r <= TEST_ROUNDS; r++) {
      const round = matches.filter((m) => m.round === r)
      const teams = round.flatMap((m) => [m.teamA, m.teamB])
      expect(new Set(teams).size, `round ${r}`).toBe(teams.length)
      expect(new Set(round.map((m) => m.base)).size, `round ${r}`).toBe(round.length)
    }
  })

  it('with seven groups one rests every round, so the rest can be tried too', () => {
    expect(TEST_GROUPS.length % 2).toBe(1)
    for (let r = 1; r <= TEST_ROUNDS; r++) {
      const playing = new Set(matches.filter((m) => m.round === r).flatMap((m) => [m.teamA, m.teamB]))
      expect(TEST_GROUPS.filter((g) => !playing.has(g)), `round ${r}`).toHaveLength(1)
    }
    expect(matches.length).toBe(TEST_ROUNDS * 3)
  })

  it('the groups visit different bases, and the logins are told apart from the real ones', () => {
    for (const g of TEST_GROUPS) expect(new Set(matches.filter((m) => m.teamA === g || m.teamB === g).map((m) => m.base)).size, g).toBeGreaterThan(1)
    const logins = testLogins()
    expect(logins.map((l) => l.username)).toEqual(['prueba.c1', 'prueba.c2', 'prueba.c3', 'prueba.c4', 'prueba.c5', 'prueba.c6', 'prueba.c7', 'prueba.i1', 'prueba.i2', 'prueba.i3', 'prueba.i4'])
    expect(new Set(logins.map((l) => l.username)).size).toBe(logins.length)
    for (const l of logins) expect(l.username).toMatch(/^[a-z0-9._-]{3,30}$/)
    for (const t of testTravel()) {
      expect(t.minutes).toBeGreaterThanOrEqual(3)
      expect(t.minutes).toBeLessThanOrEqual(5)
    }
  })
})

async function person(id: string, username: string) {
  await db.sql(`insert into auth.users (id, email) values ($1, $2)`, [id, `${username}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [id, username, username])
  return { id }
}

const publicFile = (url: string) => fs.existsSync(path.join(__dirname, '..', '..', 'public', url))

describe('the test carrera has its own things (0058): nothing a real carrera will use', () => {
  it('its own semester and a made-up theme that says it is a test, with one subtheme per career group (0059)', async () => {
    const [e] = await db.sql<{ term: string; theme: string; name: string; template_of: string }>(
      `select tm.name as term, th.key as theme, th.name, th.template_of from public.events e join public.terms tm on tm.id = e.term_id join public.themes th on th.term_id = e.term_id where e.is_test`)
    expect(e).toEqual({ term: TEST_TERM, theme: TEST_THEME.key, name: TEST_THEME.name, template_of: TEST_THEME.key })
    expect(e.name).toMatch(/prueba/i)
    const subs = await db.sql<{ name: string }>(`select name from public.theme_cultures where theme_key = $1 order by sort_order`, [TEST_THEME.key])
    expect(subs.map((x) => x.name)).toEqual(TEST_THEME.subthemes)
    // not Mitologías, and no real carrera shares its semester
    expect((await db.sql(`select 1 from public.events where term_id = (select term_id from public.events where is_test) and not is_test`)).length).toBe(0)
    const groups = (await db.sql<{ n: number }>(`select count(*)::int as n from public.career_groups`))[0].n
    expect(subs).toHaveLength(groups) // as many subthemes as career groups
    const [g] = await db.sql<{ n: number; distinct: number }>(`select count(*)::int as n, count(distinct culture_key)::int as distinct from public.group_cultures where theme_key = $1`, [TEST_THEME.key])
    expect(g).toEqual({ n: groups, distinct: groups }) // and each group its own one
  })

  it('its seals and pictures are its own drawings in public/prueba, and they exist', async () => {
    const seals = await db.sql<{ kind: string; image_path: string | null }>(`select kind, image_path from public.event_seals where event_id = $1 and kind in ('theme', 'subtheme') union all select 'base', c.path from public.bases b join public.custom_seals c on c.id::text = b.seal_key where b.event_id = $1`, [eventId])
    expect(seals.filter((x) => x.kind === 'base')).toHaveLength(TEST_BASES.length) // every base prints one of the carrera's own seals (0060)
    expect(seals.filter((x) => x.kind === 'theme')).toHaveLength(1)
    expect(seals.filter((x) => x.kind === 'subtheme')).toHaveLength(TEST_THEME.subthemes.length)
    for (const x of seals) {
      expect(x.image_path, x.kind).toMatch(/^\/prueba\/sellos\/[a-z]+\.svg$/)
      expect(publicFile(x.image_path!), x.image_path!).toBe(true)
    }
    for (const g of TEST_GROUPS) expect(publicFile(testGroupPhoto(g)), g).toBe(true)
    for (const b of TEST_BASES) expect(publicFile(testBasePhoto(b.name)), b.name).toBe(true)
    const photos = await db.sql<{ p: string }>(`select photo_path as p from public.teams where event_id = $1 union all select location_photo_path from public.bases where event_id = $1`, [eventId])
    for (const x of photos) expect(x.p).toMatch(/^\/prueba\//) // never the photos of the campus
  })

  it('no real inductor enters it: the coordi cannot enroll them and no passport gets an induction in it', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`select public.enroll_active_inductors($1)`, [eventId])).rejects.toThrow(/no lleva inductores reales/)
    const p = await person('00000000-0000-4000-8000-0000000000a1', 'persona.real')
    const [term] = await db.sql<{ id: string }>(`select term_id as id from public.events where is_test`)
    await expect(db.sql(`insert into public.passport_records (passport_id, term_id, role, career, culture) values ($1, $2, 'runner', 'Sistemas', 'nordica')`, [p.id, term.id])).rejects.toThrow(/no lleva inductores reales/)
  })

  it('run over a test carrera still in a real semester, it moves it out and lets go of the records that pointed at it', async () => {
    const [real] = await db.sql<{ id: string }>(`insert into public.terms (name, theme) values ('2790', 'mitologias') returning id`)
    const [team] = await db.sql<{ id: string }>(`select id from public.teams where event_id = $1 limit 1`, [eventId])
    await db.sql(`delete from public.event_seals where event_id = $1 and kind in ('theme', 'subtheme')`, [eventId])
    await db.sql(`update public.events set term_id = $1 where is_test`, [real.id])
    const p = await person('00000000-0000-4000-8000-0000000000a2', 'otra.persona')
    // the state before 0058: a real person's record pointing at a group of the test carrera (the new guard did not exist)
    await db.sql(`alter table public.passport_records disable trigger passport_records_not_test`)
    const [rec] = await db.sql<{ id: string }>(`insert into public.passport_records (passport_id, term_id, role, career, culture, team_id) values ($1, $2, 'runner', 'Sistemas', 'nordica', $3) returning id`, [p.id, real.id, team.id])
    await db.sql(`alter table public.passport_records enable trigger passport_records_not_test`)
    for (const f of ['0058_carrera_de_prueba_propia.sql', '0059_prueba_cinco_subtematicas.sql']) await db.pg.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'migrations', f), 'utf8'))
    expect((await db.sql<{ name: string }>(`select tm.name from public.events e join public.terms tm on tm.id = e.term_id where e.is_test`))[0].name).toBe(TEST_TERM)
    const [after] = await db.sql<{ team_id: string | null; term_id: string }>(`select team_id, term_id from public.passport_records where id = $1`, [rec.id])
    expect(after).toEqual({ team_id: null, term_id: real.id }) // the person stays in the real semester, without the test group
    expect((await db.sql(`select 1 from public.event_seals where event_id = $1 and kind = 'subtheme'`, [eventId])).length).toBe(TEST_THEME.subthemes.length)
  })
})
