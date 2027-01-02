// Migration 0079: with the arrival of a finished Carrera, what each person earned in it — the group that won the most of each item, a cruce won
// 3 to 0, every walk on time, and a base whose points nobody had to correct.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { insertMatch, seedCarrera, type CarreraSeed, type MatchSeed } from './seed'

let db: TestDb
let c: CarreraSeed
const people: Record<string, string> = {}
const ITEMS = ['barra', 'pregunta', 'minijuego'] as const

async function person(name: string, term: string, role: 'runner' | 'base', place: string): Promise<void> {
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${name}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [u.id, name, name])
  await db.sql(
    `insert into public.passport_records (passport_id, term_id, role, career, culture, team_id, base_id) values ($1, $2, $3, 'Sistemas', 'nordica', $4, $5)`,
    [u.id, term, role, role === 'runner' ? place : null, role === 'base' ? place : null],
  )
  people[name] = u.id
}
const awards = async (name: string) =>
  ((await db.asUser(people[name]).sql<{ r: { awards?: string[] }[] }>(`select public.my_passport_results() as r`))[0].r[0].awards ?? []).sort()

/** A cruce played: the winners of the three items and the minutes (from a fixed start) in which the groups arrived and it finished. */
async function play(match: MatchSeed, winners: string[], arrived: number, finished: number): Promise<void> {
  const at = (column: string, minutes: number) => db.sql(`update public.matches set ${column} = timestamptz '2026-08-01 08:00' + make_interval(mins => $2) where id = $1`, [match.id, minutes])
  await at('arrived_at', arrived) // a point needs the arrival confirmed
  for (const [i, winner] of winners.entries()) await db.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, $2, $3)`, [match.id, ITEMS[i], winner])
  await at('finished_at', finished)
}

beforeAll(async () => {
  db = await createDb()
  await db.sql(`delete from public.events where not is_test`)
  c = await seedCarrera(db, { teams: 4, bases: 3, maxTravelMinutes: 10 })
  const [term] = await db.sql<{ id: string }>(`insert into public.terms (name) values ('2710') on conflict (name) do update set name = excluded.name returning id`)
  await db.sql(`update public.events set term_id = $2, code = '2710' where id = $1`, [c.eventId, term.id])
  const [g1, g2, g3, g4] = c.teams.map((t) => t.id)
  const [b1, b2, b3] = c.bases.map((b) => b.id)
  for (const [name, team] of [['uno', g1], ['dos', g2], ['tres', g3], ['cuatro', g4]] as const) await person(name, term.id, 'runner', team)
  await person('base.uno', term.id, 'base', b1)
  await person('base.dos', term.id, 'base', b2)
  await person('base.tres', term.id, 'base', b3)

  // three rounds without repeating a pair. Group 1 walks twice and group 4 too, on time; group 2 is late the last time; group 3 never moves
  const r1a = await insertMatch(db, c, 1, b1, g1, g2)
  const r1b = await insertMatch(db, c, 1, b2, g3, g4)
  const r2a = await insertMatch(db, c, 2, b2, g1, g3)
  const r2b = await insertMatch(db, c, 2, b3, g2, g4)
  const r3a = await insertMatch(db, c, 3, b1, g1, g4)
  const r3b = await insertMatch(db, c, 3, b2, g2, g3)
  await db.sql(`update public.events set phase = 'started' where id = $1`, [c.eventId])
  await play(r1a, [g1, g1, g1], 0, 5) // group 1 wins 3 to 0, and base 1 is quick (7.5 minutes a cruce against 10 and 13)
  await play(r1b, [g3, g4, g3], 0, 10)
  await play(r2a, [g1, g3, g1], 15, 25) // 5 minutes of walk
  await play(r2b, [g4, g2, g2], 12, 25) // the long one of base 3
  await play(r3a, [g1, g4, g1], 30, 40)
  await play(r3b, [g3, g2, g2], 50, 60) // 25 minutes: group 2 was late
  // base 2 hurries the groups of its cruce, and the coordinator hurries base 3
  await db.sql(`insert into public.alerts (event_id, match_id, message, created_by) values ($1, $2, 'Apúrense', $3)`, [c.eventId, r3b.id, c.bases[1].staff])
  await db.sql(`insert into public.alerts (event_id, match_id, message, target, created_by) values ($1, $2, 'Afán', 'base', $3)`, [c.eventId, r2b.id, c.admin])
  // the coordinator corrects one point of base 2
  await db.sql(`update public.match_scores set winner_team_id = $2 where match_id = $1 and item = 'barra'`, [r3b.id, g2])
  await db.asUser(c.admin).sql(`select public.event_action($1, 'finish')`, [c.eventId])
  await db.asUser(c.admin).sql(`select public.event_action($1, 'archive')`, [c.eventId])
})
afterAll(async () => {
  await db.close()
})

describe('what a Carrera leaves for the milestones (0079)', () => {
  it('gives each item to the group that won it the most, a sweep to who won 3 to 0, and punctual to who was never late', async () => {
    // barras: group 1 won three · preguntas: groups 2 and 4 tie with two · minijuegos: group 1 won three
    // 3 to 0: group 1 (first round) and group 2 (last round, after the correction)
    expect(await awards('uno')).toEqual(expect.arrayContaining(['barra', 'minijuego', 'punctual', 'sweep']))
    expect(await awards('dos')).toEqual(expect.arrayContaining(['pregunta', 'sweep']))
    expect(await awards('tres')).not.toContain('punctual')
    expect(await awards('cuatro')).toEqual(expect.arrayContaining(['pregunta', 'punctual']))
  })

  it('also notes what there is to laugh about (0083): the most lost, 0 to 3, the bottom of the table and arriving late', async () => {
    // the table: group 1 won seven, group 2 five, and groups 3 and 4 three each — the two last ones
    // lost: barras groups 2, 3 and 4 tie with two · preguntas groups 1 and 3 tie with two · minijuegos group 4 three
    // 0 to 3: group 2 (first round) and group 3 (last round) · late: group 2, in the last round (group 3 never moved)
    // nobody is at the bottom: groups 3 and 4 tie in third place, which is podium
    expect(await awards('uno')).toEqual(['barra', 'lost-pregunta', 'minijuego', 'punctual', 'sweep'])
    expect(await awards('dos')).toEqual(['late', 'lost-barra', 'pregunta', 'sweep', 'swept'])
    expect(await awards('tres')).toEqual(['lost-barra', 'lost-pregunta', 'swept'])
    expect(await awards('cuatro')).toEqual(['lost-barra', 'lost-minijuego', 'pregunta', 'punctual'])
  })

  it('a base is a fair judge only while none of its points had to be corrected', async () => {
    expect(await awards('base.uno')).toContain('judge')
    expect(await awards('base.dos')).not.toContain('judge')
  })

  it('and gets its own to laugh about (0083): the fastest, the slowest, who hurried, who was hurried and the corrected one', async () => {
    expect(await awards('base.uno')).toEqual(['express', 'judge'])
    expect(await awards('base.dos')).toEqual(['intense', 'var'])
    expect(await awards('base.tres')).toEqual(['judge', 'stayed', 'woken'])
  })

  it('the table and the function stay closed', async () => {
    await expect(db.asUser(people.uno).sql(`select awards from public.passport_results`)).rejects.toThrow(/permission denied/)
    await expect(db.asUser(people.uno).sql(`select public.save_passport_results($1)`, [c.eventId])).rejects.toThrow(/permission denied/)
  })
})

describe('the last three of the table (0083)', () => {
  it('are at the bottom, never who made the podium', async () => {
    const other = await createDb()
    await other.sql(`delete from public.events where not is_test`)
    const six = await seedCarrera(other, { teams: 6, bases: 3 })
    const [term] = await other.sql<{ id: string }>(`insert into public.terms (name) values ('2730') on conflict (name) do update set name = excluded.name returning id`)
    await other.sql(`update public.events set term_id = $2, code = '2730' where id = $1`, [six.eventId, term.id])
    const ids: string[] = []
    for (const [i, team] of six.teams.entries()) {
      const [u] = await other.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`grupo.${i}@carreapp.test`])
      await other.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $2)`, [u.id, `grupo.${i}`])
      await other.sql(`insert into public.passport_records (passport_id, term_id, role, career, culture, team_id) values ($1, $2, 'runner', 'Sistemas', 'nordica', $3)`, [u.id, term.id, team.id])
      ids.push(u.id)
    }
    const g = six.teams.map((t) => t.id)
    const games: [string, string, string[]][] = [[g[0], g[1], [g[0], g[0], g[0]]], [g[2], g[3], [g[2], g[2], g[3]]], [g[4], g[5], [g[4], g[4], g[5]]]]
    const matches: MatchSeed[] = []
    for (const [i, [a, b]] of games.entries()) matches.push(await insertMatch(other, six, 1, six.bases[i].id, a, b))
    await other.sql(`update public.events set phase = 'started' where id = $1`, [six.eventId])
    for (const [i, match] of matches.entries()) {
      await other.sql(`update public.matches set arrived_at = now() where id = $1`, [match.id])
      for (const [n, winner] of games[i][2].entries()) await other.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, $2, $3)`, [match.id, ITEMS[n], winner])
    }
    await other.asUser(six.admin).sql(`select public.event_action($1, 'finish')`, [six.eventId])
    await other.asUser(six.admin).sql(`select public.event_action($1, 'archive')`, [six.eventId])
    const bottom: boolean[] = []
    for (const id of ids) bottom.push((await other.asUser(id).sql<{ r: { awards: string[] }[] }>(`select public.my_passport_results() as r`))[0].r[0].awards.includes('bottom'))
    expect(bottom).toEqual([false, true, false, true, false, true])
    await other.close()
  })
})
