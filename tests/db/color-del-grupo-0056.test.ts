// Migration 0056: the colour of a group of careers, chosen freely (#rrggbb).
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

describe('the free colour of a group of careers (0056)', () => {
  it('the groups that already existed have no colour of their own: they keep theirs', async () => {
    const rows = await db.sql<{ name: string; color: string | null }>(`select name, color from public.career_groups`)
    expect(rows.length).toBeGreaterThanOrEqual(5)
    for (const r of rows) expect(r.color, r.name).toBeNull()
  })

  it('the coordi creates a group with the colour they choose, and changes it later', async () => {
    const admin = await getAdmin(db)
    const [g] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order, color) values ('Arquitectura', 9, '#12ab9c') returning id`)
    expect((await db.sql<{ color: string }>(`select color from public.career_groups where id = $1`, [g.id]))[0].color).toBe('#12ab9c')
    await db.asUser(admin).sql(`update public.career_groups set color = '#FF8800' where id = $1`, [g.id])
    expect((await db.sql<{ color: string }>(`select color from public.career_groups where id = $1`, [g.id]))[0].color).toBe('#FF8800')
  })

  it('only a hexadecimal colour is accepted', async () => {
    const admin = await getAdmin(db)
    for (const bad of ['red', '#abc', '#12345g', '123456', 'rgb(1,2,3)', '#1234567']) {
      await expect(db.asUser(admin).sql(`update public.career_groups set color = '${bad}' where name = 'Civil'`), bad).rejects.toThrow()
    }
  })

  it('nobody but the coordi changes it', async () => {
    const user = await addUser(db, 'corredor.colorgrupo', 'runner')
    expect(await db.asUser(user).affected(`update public.career_groups set color = '#000000' where name = 'Civil'`)).toBe(0)
  })
})
