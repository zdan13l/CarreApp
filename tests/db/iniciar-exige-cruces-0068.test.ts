// 0068: a carrera cannot be started without its schedule; enabling it stays possible, and with a cruce it starts as always.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getAdmin, insertMatch, seedCarrera } from './seed'
import { createDb, type TestDb } from './harness'

let db: TestDb
beforeAll(async () => { db = await createDb() }, 120_000)
afterAll(async () => { await db.close() })

describe('Iniciar exige cruces (0068)', () => {
  async function enabled(withMatch: boolean) {
    const c = await seedCarrera(db, { teams: 2, bases: 1 })
    if (withMatch) await insertMatch(db, c, 1, c.bases[0].id, c.teams[0].id, c.teams[1].id)
    const admin = await getAdmin(db)
    const act = (a: string) => db.asUser(admin).sql(`select public.event_action($1, $2)`, [c.eventId, a])
    await db.sql(`update public.events set is_active = false where is_active and id <> $1`, [c.eventId])
    await act('enable')
    return { c, act }
  }

  it('refuses to start a carrera that has no cruces, and it stays enabled', async () => {
    const { c, act } = await enabled(false)
    await expect(act('start')).rejects.toThrow(/Arma los cruces antes de iniciar/)
    const [row] = await db.sql<{ phase: string }>(`select phase from public.events where id = $1`, [c.eventId])
    expect(row.phase).toBe('enabled')
  })
  it('starts it as soon as there is a cruce', async () => {
    const { c, act } = await enabled(true)
    await act('start')
    const [row] = await db.sql<{ phase: string }>(`select phase from public.events where id = $1`, [c.eventId])
    expect(row.phase).toBe('started')
  })
})
