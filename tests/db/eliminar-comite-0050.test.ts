// Migration 0050: a committee with people in their passports is kept; one nobody has is deleted with what hangs from it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { addUser, getAdmin, newTemplate } from './seed'

let db: TestDb
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

let n = 0
const committee = async (key: string) => db.sql(`insert into public.committees (key, name, sort_order) values ($1, $2, 50)`, [key, key.toUpperCase()])
const person = async () => {
  const name = `comite.${++n}`
  const id = await addUser(db, name, 'runner')
  await db.sql(`delete from public.profiles where id = $1`, [id])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $2)`, [id, name])
  return id
}
const term = async (name: string) => (await db.sql<{ id: string }>(`insert into public.terms (name, theme) values ($1, 'mitologias') returning id`, [name]))[0].id

describe('deleting a committee (0050)', () => {
  it('one nobody has is deleted, with its assignment to the carreras, its seals by induction and its words', async () => {
    const admin = await getAdmin(db)
    await committee('logistica')
    const [r] = await db.asUser(admin).sql<{ create_event: string }>(`select public.create_event($1)`, [await newTemplate(db)])
    const [e] = await db.sql<{ id: string; term_id: string }>(`select id, term_id from public.events where id = $1`, [r.create_event])
    await db.sql(`insert into public.event_committees (event_id, committee_key) values ($1, 'logistica') on conflict do nothing`, [e.id])
    await db.sql(`insert into public.event_seals (event_id, kind, ref, shape, color) values ($1, 'committee', 'logistica', 'hexagon', '#123456')`, [e.id])
    await db.sql(`insert into public.term_committees (term_id, committee, message) values ($1, 'logistica', 'Gracias')`, [e.term_id])

    await db.asUser(admin).sql(`delete from public.committees where key = 'logistica'`)

    expect((await db.sql(`select 1 from public.committees where key = 'logistica'`)).length).toBe(0)
    expect((await db.sql(`select 1 from public.event_committees where committee_key = 'logistica'`)).length).toBe(0)
    expect((await db.sql(`select 1 from public.event_seals where kind = 'committee' and ref = 'logistica'`)).length).toBe(0)
    expect((await db.sql(`select 1 from public.term_committees where committee = 'logistica'`)).length).toBe(0)
  })

  it('one that a person has as their committee, or as an extra one, is not deleted and can still be removed from the offer', async () => {
    const admin = await getAdmin(db)
    await committee('protocolo')
    await committee('gestion')
    const a = await person()
    const b = await person()
    const t = await term('9920')
    await db.sql(`insert into public.passport_records (passport_id, term_id, role, career, culture, committee) values ($1, $2, 'runner', 'Sistemas', 'nordica', 'protocolo')`, [a, t])
    await db.sql(`insert into public.passport_records (passport_id, term_id, role, career, culture, committee, extra_committees) values ($1, $2, 'runner', 'Sistemas', 'nordica', 'caos', array['gestion'])`, [b, t])

    await expect(db.asUser(admin).sql(`delete from public.committees where key = 'protocolo'`)).rejects.toThrow(/tiene personas en sus pasaportes/)
    await expect(db.asUser(admin).sql(`delete from public.committees where key = 'gestion'`)).rejects.toThrow(/tiene personas en sus pasaportes/)
    expect((await db.sql(`select 1 from public.committees where key in ('protocolo', 'gestion')`)).length).toBe(2)

    await db.asUser(admin).sql(`update public.committees set active = false where key = 'protocolo'`)
    expect((await db.sql<{ active: boolean }>(`select active from public.committees where key = 'protocolo'`))[0].active).toBe(false)
  })

  it('only the coordi deletes a committee', async () => {
    await committee('otro')
    const user = await addUser(db, 'corredor.comite', 'runner')
    expect(await db.asUser(user).affected(`delete from public.committees where key = 'otro'`)).toBe(0)
    expect((await db.sql(`select 1 from public.committees where key = 'otro'`)).length).toBe(1)
  })
})
