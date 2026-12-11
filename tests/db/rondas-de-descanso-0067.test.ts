// Migration 0067: in a rest round every base only plays the question, and one point finishes the cruce.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { activate, insertMatch, seedCarrera } from './seed'

let db: TestDb
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

async function setup() {
  const c = await seedCarrera(db, { teams: 4, bases: 2 })
  const [a, b, x, y] = c.teams.map((t) => t.id)
  const one = await insertMatch(db, c, 1, c.bases[0].id, a, b)
  const two = await insertMatch(db, c, 2, c.bases[0].id, a, x)
  const other = await insertMatch(db, c, 1, c.bases[1].id, x, y)
  await activate(db, c)
  return { c, a, x, one, two, other, admin: db.asUser(c.admin), base: db.asUser(c.bases[0].staff) }
}
const rest = (s: Awaited<ReturnType<typeof setup>>, rounds: number[]) => s.admin.sql(`update public.events set rest_rounds = $2 where id = $1`, [s.c.eventId, rounds])
const score = (who: ReturnType<TestDb['asUser']>, match: string, item: string, winner: string) =>
  who.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, $2, $3)`, [match, item, winner])
const state = async (id: string) => (await db.sql<{ status: string; done: boolean }>(`select status, finished_at is not null as done from public.matches where id = $1`, [id]))[0]

describe('a rest round', () => {
  it('is finished with the question alone, and refuses the barra and the minigame even from the coordinator', async () => {
    const s = await setup()
    await rest(s, [1])
    await s.base.sql(`select public.confirm_arrival($1)`, [s.one.id])
    await expect(score(s.base, s.one.id, 'barra', s.a)).rejects.toThrow(/solo se juega la pregunta/)
    await expect(score(s.base, s.one.id, 'minijuego', s.a)).rejects.toThrow(/solo se juega la pregunta/)
    await expect(score(s.admin, s.one.id, 'barra', s.a)).rejects.toThrow(/solo se juega la pregunta/)
    await score(s.base, s.one.id, 'pregunta', s.a)
    expect(await state(s.one.id)).toEqual({ status: 'finished', done: true })
    // and the base goes on to the next round as usual
    await s.base.sql(`select public.confirm_arrival($1)`, [s.two.id])
    await score(s.base, s.two.id, 'pregunta', s.x)
    expect(await state(s.two.id)).toEqual({ status: 'in_progress', done: false }) // round 2 is a normal one: two items are still missing
    await s.admin.sql(`delete from public.match_scores where match_id = $1`, [s.one.id])
    expect(await state(s.one.id)).toEqual({ status: 'in_progress', done: false })
  })

  it('cannot be set or removed once that round has points; the other rounds still can', async () => {
    const s = await setup()
    await s.base.sql(`select public.confirm_arrival($1)`, [s.one.id])
    await score(s.base, s.one.id, 'pregunta', s.a)
    await expect(rest(s, [1])).rejects.toThrow(/ya tiene puntos/)
    await rest(s, [2])
    await rest(s, [])
  })

  it('is only the coordinator who marks it', async () => {
    const s = await setup()
    await s.base.sql(`update public.events set rest_rounds = '{1}' where id = $1`, [s.c.eventId])
    expect((await db.sql<{ n: number }>(`select cardinality(rest_rounds) as n from public.events where id = $1`, [s.c.eventId]))[0].n).toBe(0)
  })
})
