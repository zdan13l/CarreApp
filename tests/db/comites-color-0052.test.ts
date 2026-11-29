// Migration 0052: the colour of a committee, chosen freely (#rrggbb).
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { addUser, getAdmin } from './seed'

let db: TestDb
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

describe('the free colour of a committee (0052)', () => {
  it('the committees that already existed have no colour of their own: they keep their ink', async () => {
    const rows = await db.sql<{ key: string; color: string | null; ink: number }>(`select key, color, ink from public.committees`)
    expect(rows.length).toBeGreaterThanOrEqual(6)
    for (const r of rows) {
      expect(r.color, r.key).toBeNull()
      expect(r.ink, r.key).toBeGreaterThanOrEqual(1)
    }
  })

  it('the coordi adds a committee with the colour they choose, and changes it later', async () => {
    const admin = await getAdmin(db)
    await db.asUser(admin).sql(`insert into public.committees (key, name, ink, color, sort_order) values ('taller', 'Taller', 1, '#12ab9c', 7)`)
    expect((await db.sql<{ color: string }>(`select color from public.committees where key = 'taller'`))[0].color).toBe('#12ab9c')
    await db.asUser(admin).sql(`update public.committees set color = '#FF8800' where key = 'taller'`)
    expect((await db.sql<{ color: string }>(`select color from public.committees where key = 'taller'`))[0].color).toBe('#FF8800')
  })

  it('only a hexadecimal colour is accepted', async () => {
    const admin = await getAdmin(db)
    for (const bad of ['red', '#abc', '#12345g', '123456', 'rgb(1,2,3)', '#1234567']) {
      await expect(db.asUser(admin).sql(`update public.committees set color = '${bad}' where key = 'caos'`), bad).rejects.toThrow()
    }
  })

  it('nobody but the coordi changes it', async () => {
    const user = await addUser(db, 'corredor.color', 'runner')
    expect(await db.asUser(user).affected(`update public.committees set color = '#000000' where key = 'caos'`)).toBe(0)
  })
})
