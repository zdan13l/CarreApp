// Migration 0073: each insignia can carry the text the passport shows under its medal.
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

describe('the text of an insignia (0073)', () => {
  it('starts empty, so the passport keeps the text the app brings', async () => {
    const rows = await db.sql<{ passport_text: string | null }>(`select passport_text from public.badges`)
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) expect(r.passport_text).toBeNull()
  })

  it('the coordinator writes it and clears it; anybody who signed in can read it', async () => {
    const admin = await getAdmin(db)
    await db.asUser(admin).sql(`update public.badges set passport_text = 'Tu ingeniería es otra cosa.' where key = 'sistemas'`)
    const runner = await addUser(db, 'lector', 'runner')
    const [row] = await db.asUser(runner).sql<{ passport_text: string }>(`select passport_text from public.badges where key = 'sistemas'`)
    expect(row.passport_text).toBe('Tu ingeniería es otra cosa.')
    await db.asUser(admin).sql(`update public.badges set passport_text = null where key = 'sistemas'`)
    const [back] = await db.asUser(runner).sql<{ passport_text: string | null }>(`select passport_text from public.badges where key = 'sistemas'`)
    expect(back.passport_text).toBeNull()
  })

  it('nobody else can change it', async () => {
    const runner = await addUser(db, 'curioso', 'runner')
    const changed = await db.asUser(runner).sql(`update public.badges set passport_text = 'hackeado' where key = 'civil' returning key`)
    expect(changed).toHaveLength(0)
    const [row] = await db.sql<{ passport_text: string | null }>(`select passport_text from public.badges where key = 'civil'`)
    expect(row.passport_text).toBeNull()
  })

  it('refuses a text longer than 1500 characters', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`update public.badges set passport_text = $1 where key = 'civil'`, ['x'.repeat(1501)])).rejects.toThrow()
    await db.asUser(admin).sql(`update public.badges set passport_text = $1 where key = 'civil'`, ['x'.repeat(1500)])
  })
})
