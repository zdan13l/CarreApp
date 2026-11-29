// Migration 0053: the picture of the logo of a committee (committees.logo_path).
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

describe('the picture of the logo of a committee (0053)', () => {
  it('the committees that exist have none: they keep their logo of always', async () => {
    const rows = await db.sql<{ key: string; logo_path: string | null }>(`select key, logo_path from public.committees`)
    expect(rows.length).toBeGreaterThanOrEqual(6)
    for (const r of rows) expect(r.logo_path, r.key).toBeNull()
  })

  it('the coordi keeps the path of a picture and takes it away', async () => {
    const admin = await getAdmin(db)
    await db.asUser(admin).sql(`update public.committees set logo_path = 'committees/caos-1234.png' where key = 'caos'`)
    expect((await db.sql<{ logo_path: string }>(`select logo_path from public.committees where key = 'caos'`))[0].logo_path).toBe('committees/caos-1234.png')
    await db.asUser(admin).sql(`update public.committees set logo_path = null where key = 'caos'`)
    expect((await db.sql<{ logo_path: string | null }>(`select logo_path from public.committees where key = 'caos'`))[0].logo_path).toBeNull()
  })

  it('only a path inside committees/ is accepted', async () => {
    const admin = await getAdmin(db)
    for (const bad of ['teams/x.png', '../x.png', 'x.png']) {
      await expect(db.asUser(admin).sql(`update public.committees set logo_path = '${bad}' where key = 'caos'`), bad).rejects.toThrow()
    }
  })

  it('nobody but the coordi changes it', async () => {
    const user = await addUser(db, 'corredor.logo', 'runner')
    expect(await db.asUser(user).affected(`update public.committees set logo_path = 'committees/x.png' where key = 'caos'`)).toBe(0)
  })
})
