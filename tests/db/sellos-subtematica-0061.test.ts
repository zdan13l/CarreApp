// Migration 0061: a seal uploaded for the bases carries a subtheme of ITS carrera (or none), not one of Mitologías.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { getAdmin } from './seed'

let db: TestDb
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

describe('the subtheme of an uploaded seal (0061)', () => {
  it('the test carrera takes its own subthemes, «otra», or nothing; not a culture of Mitologías', async () => {
    const admin = await getAdmin(db)
    const [t] = await db.sql<{ id: string }>(`select id from public.events where is_test`)
    const [sub] = await db.sql<{ key: string }>(
      `select c.key from public.theme_cultures c join public.themes th on th.key = c.theme_key join public.events e on e.term_id = th.term_id where e.id = $1 order by c.sort_order limit 1`,
      [t.id],
    )
    expect(sub?.key).toBeTruthy()
    const up = (name: string, culture: string | null) =>
      db.asUser(admin).sql<{ culture: string }>(`insert into public.custom_seals (name, culture, color, path, event_id) values ($1, coalesce($2, 'otra'), '#123456', 'seals/' || $1 || '.png', $3) returning culture`, [name, culture, t.id])
    expect((await up('fruta', sub.key))[0].culture).toBe(sub.key)
    expect((await up('libre', 'otra'))[0].culture).toBe('otra')
    await expect(up('ajena', 'nordica')).rejects.toThrow(/una de la temática de su carrera/)
    await expect(up('inventada', 'marciana')).rejects.toThrow(/una de la temática de su carrera/) // the old check is gone, the new rule holds
    // changing it later follows the same rule
    await expect(db.asUser(admin).sql(`update public.custom_seals set culture = 'griega' where name = 'fruta' and event_id = $1`, [t.id])).rejects.toThrow(/una de la temática de su carrera/)
  })
})
