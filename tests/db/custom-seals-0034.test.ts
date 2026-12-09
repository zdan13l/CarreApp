// Migration 0034: the coordinator uploads seals for the bases. (The limit of bases by seals it brought was replaced in 0060: a base without a seal
// prints a generic one, and a carrera has at most 15 seals; see sellos-bases-0060.test.ts.)
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { getAdmin, newTemplate, seedCarrera } from './seed'

let db: TestDb
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

const addBase = (eventId: string, n: number) => db.sql(`insert into public.bases (event_id, name, sort_order) values ($1, $2, $3)`, [eventId, `Base extra ${n}`, n])

describe('seals and the number of bases (0034)', () => {
  it('since 0060 a 16th base is not refused: it is left without a seal (it prints a generic one with its name)', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 1 })
    for (let i = 2; i <= 16; i++) await addBase(c.eventId, i)
    const rows = await db.sql<{ seal_key: string | null }>(`select seal_key from public.bases where event_id = $1 order by sort_order`, [c.eventId])
    expect(rows).toHaveLength(16)
    expect(rows.filter((r) => r.seal_key).length).toBe(15) // the 15 of the app, one each
    expect(rows[15].seal_key).toBeNull()
  })

  it('only the coordinator uploads seals; everybody signed in reads them', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 1 })
    const admin = await getAdmin(db)
    const [own] = await db.asUser(admin).sql<{ create_event: string }>(`select public.create_event($1)`, [await newTemplate(db)]) // another theme: room for uploaded seals
    await expect(db.asUser(c.bases[0].staff).sql(`insert into public.custom_seals (name, color, path, event_id) values ('x', '#112233', 'seals/y.png', $1)`, [own.create_event])).rejects.toThrow()
    await db.asUser(admin).sql(`insert into public.custom_seals (name, color, path, event_id) values ('Sol', '#112233', 'seals/z.png', $1)`, [own.create_event])
    expect((await db.asUser(c.bases[0].staff).sql(`select 1 from public.custom_seals`)).length).toBeGreaterThan(0)
  })

  it('a colour must be a hex value', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`insert into public.custom_seals (name, color, path, event_id) values ('Mal', 'rojo', 'seals/w.png', (select id from public.events where is_test))`)).rejects.toThrow()
  })
})
