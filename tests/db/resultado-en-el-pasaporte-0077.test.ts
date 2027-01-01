// Migration 0077: each person's arrival (the place of their group and its matches) shows in their passport only once the Carrera is finished.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { insertMatch, playMatch, seedCarrera, type CarreraSeed } from './seed'

interface Row { record_id: string; announced: boolean; team?: string | null; place?: number | null; teams?: number; matches?: { base: string; rival: string; outcome: string; round: number }[]; podium?: { place: number; team: string }[] }

let db: TestDb
let c: CarreraSeed
let runner: string // walked with Grupo 1
let staff: string // staffed a base
let last: string // walked with Grupo 2

async function person(name: string, term: string, role: 'runner' | 'base', team: string | null): Promise<string> {
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${name}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [u.id, name, name])
  await db.sql(`insert into public.passport_records (passport_id, term_id, role, career, culture, team_id) values ($1, $2, $3, 'Sistemas', 'nordica', $4)`, [u.id, term, role, team])
  return u.id
}
const mine = async (user: string) => (await db.asUser(user).sql<{ r: Row[] | null }>(`select public.my_passport_results() as r`))[0].r
const action = (a: string) => db.asUser(c.admin).sql(`select public.event_action($1, $2)`, [c.eventId, a])

beforeAll(async () => {
  db = await createDb()
  await db.sql(`delete from public.events where not is_test`)
  c = await seedCarrera(db, { teams: 2, bases: 2 })
  const [term] = await db.sql<{ id: string }>(`insert into public.terms (name) values ('2710') on conflict (name) do update set name = excluded.name returning id`)
  await db.sql(`update public.events set term_id = $2, code = '2710' where id = $1`, [c.eventId, term.id])
  runner = await person('ana.ruiz', term.id, 'runner', c.teams[0].id)
  last = await person('luis.gil', term.id, 'runner', c.teams[1].id)
  staff = await person('sara.paz', term.id, 'base', null)
})
afterAll(async () => {
  await db.close()
})

describe('the arrival in the passport (0077)', () => {
  it('says nothing while the Carrera has not been finished', async () => {
    expect(await mine(runner)).toEqual([expect.objectContaining({ announced: false })])
    const first = await insertMatch(db, c, 1, c.bases[0].id, c.teams[0].id, c.teams[1].id)
    await db.sql(`update public.events set phase = 'started' where id = $1`, [c.eventId])
    const [a, b] = [c.teams[0].id, c.teams[1].id]
    await playMatch(db, c, first, [a, a, b])
    await action('finish')
    const got = (await mine(runner))![0]
    expect(got.announced).toBe(false)
    expect(got.place).toBeUndefined()
  })

  it('announces the place of the group and its matches when the coordi finishes it', async () => {
    await action('archive')
    expect(await mine(runner)).toEqual([expect.objectContaining({ announced: true, team: 'Grupo 1', place: 1, teams: 2, matches: [{ round: 1, base: 'Base 1', rival: 'Grupo 2', outcome: 'won' }], podium: [] })])
    expect((await mine(last))![0]).toMatchObject({ place: 2, matches: [expect.objectContaining({ rival: 'Grupo 1', outcome: 'lost' })] })
  })

  it('gives the podium to whoever did not walk with a group', async () => {
    expect((await mine(staff))![0]).toMatchObject({ announced: true, place: null, matches: [], podium: [{ place: 1, team: 'Grupo 1' }, { place: 2, team: 'Grupo 2' }] })
  })

  it('goes quiet again if the Carrera is reopened', async () => {
    await action('reopen')
    expect((await mine(runner))![0].announced).toBe(false)
    await action('archive')
    expect((await mine(runner))![0].announced).toBe(true)
  })

  it('no role reads or writes the table itself, and each one only gets their own', async () => {
    for (const who of [runner, c.admin]) {
      await expect(db.asUser(who).sql(`select * from public.passport_results`)).rejects.toThrow(/permission denied/)
      await expect(db.asUser(who).sql(`select public.save_passport_results($1)`, [c.eventId])).rejects.toThrow(/permission denied/)
    }
    await expect(db.asAnon().sql(`select public.my_passport_results()`)).rejects.toThrow(/permission denied/)
    expect(await mine(c.admin)).toBeNull()
    expect(await mine(runner)).toHaveLength(1)
  })

  it('keeps the arrival when a finished Carrera is disabled instead, even though that clears the scores', async () => {
    await action('reopen')
    await action('disable')
    expect(await db.sql(`select 1 from public.match_scores`)).toHaveLength(0)
    expect((await mine(runner))![0]).toMatchObject({ announced: true, place: 1 })
  })
})
