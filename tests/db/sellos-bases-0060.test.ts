// Migration 0060: the seals of the bases are a set of at most 15 per carrera, and the coordi chooses which one each base prints.
import fs from 'node:fs'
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

const APP = ['horus', 'mjolnir', 'zeus', 'jaguar', 'dragon', 'anubis', 'loki', 'pegaso', 'aguila', 'wukong', 'khepri', 'cuervos', 'poseidon', 'mictlan', 'tigre']
const keysOf = async (eventId: string) =>
  (await db.sql<{ name: string; seal_key: string | null }>(`select name, seal_key from public.bases where event_id = $1 order by sort_order, name`, [eventId])).map((r) => r.seal_key)
const addBase = (eventId: string, name: string, n: number) => db.sql(`insert into public.bases (event_id, name, sort_order) values ($1, $2, $3)`, [eventId, name, n])
const seal = (eventId: string, name: string) =>
  db.asUser(adminId).sql<{ id: string }>(`insert into public.custom_seals (name, color, path, event_id) values ($1, '#112233', 'seals/' || $1 || '.png', $2) returning id`, [name, eventId])
let adminId = ''
async function ownTheme(): Promise<string> {
  adminId = await getAdmin(db)
  return (await db.asUser(adminId).sql<{ create_event: string }>(`select public.create_event($1)`, [await newTemplate(db)]))[0].create_event
}

describe('the seals of the bases (0060)', () => {
  it('a carrera of Mitologías has the 15 of the app: each new base takes the next free one, and a 16th prints a generic one', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 2 })
    for (let i = 3; i <= 16; i++) await addBase(c.eventId, `Base ${i}`, i)
    const keys = await keysOf(c.eventId)
    expect(keys.slice(0, 15)).toEqual(APP)
    expect(keys[15]).toBeNull()
    expect((await db.sql(`select * from public.event_seal_pool($1)`, [c.eventId])).length).toBe(15)
  })

  it('it cannot take more seals: its 15 are complete', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 1 })
    adminId = await getAdmin(db)
    await expect(seal(c.eventId, 'otro')).rejects.toThrow(/ya tiene sus 15 sellos/)
  })

  it('a carrera of another theme starts with no seals: its bases wait with the generic one, and each seal uploaded goes to one of them', async () => {
    const e = await ownTheme()
    await addBase(e, 'Faro', 1)
    await addBase(e, 'Mercado', 2)
    expect(await keysOf(e)).toEqual([null, null])
    const [a] = await seal(e, 'faro')
    expect(await keysOf(e)).toEqual([a.id, null])
    const [b] = await seal(e, 'mercado')
    expect(await keysOf(e)).toEqual([a.id, b.id])
    const [c] = await seal(e, 'sobra') // more seals than bases: it waits, unused
    expect(await keysOf(e)).toEqual([a.id, b.id])
    await addBase(e, 'Mirador', 3) // a new base takes the free one
    expect(await keysOf(e)).toEqual([a.id, b.id, c.id])
  })

  it('at most 15 uploaded seals, and none without a carrera', async () => {
    const e = await ownTheme()
    for (let i = 1; i <= 15; i++) await seal(e, `s${i}`)
    await expect(seal(e, 's16')).rejects.toThrow(/ya tiene sus 15 sellos/)
    await expect(db.asUser(adminId).sql(`insert into public.custom_seals (name, color, path) values ('suelto', '#112233', 'seals/x.png')`)).rejects.toThrow(/se sube para una carrera/)
  })

  it('the coordi chooses the seal of a base; taking one another base has, they swap; a seal of another carrera or of nobody is refused', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 3 })
    adminId = await getAdmin(db)
    const [b1, b2, b3] = c.bases.map((b) => b.id)
    expect(await keysOf(c.eventId)).toEqual(['horus', 'mjolnir', 'zeus'])
    await db.asUser(adminId).sql(`select public.set_base_seal($1, 'tigre')`, [b1]) // a free one: Horus is left unused
    expect(await keysOf(c.eventId)).toEqual(['tigre', 'mjolnir', 'zeus'])
    await db.asUser(adminId).sql(`select public.set_base_seal($1, 'zeus')`, [b1]) // the one of base 3: they swap
    expect(await keysOf(c.eventId)).toEqual(['zeus', 'mjolnir', 'tigre'])
    await db.asUser(adminId).sql(`select public.set_base_seal($1, null)`, [b2]) // none: the generic one
    expect(await keysOf(c.eventId)).toEqual(['zeus', null, 'tigre'])
    await expect(db.asUser(adminId).sql(`select public.set_base_seal($1, 'medusa')`, [b2])).rejects.toThrow(/no es de esta carrera/)
    await expect(db.asUser(adminId).sql(`update public.bases set seal_key = 'zeus' where id = $1`, [b3])).rejects.toThrow(/ya lo usa la base/)
    // the inductor of a base does not choose its seal
    await expect(db.asUser(c.bases[1].staff).sql(`select public.set_base_seal($1, 'horus')`, [b2])).rejects.toThrow(/Solo el coordi/)
    await expect(db.asUser(c.bases[1].staff).sql(`update public.bases set seal_key = 'horus' where id = $1`, [b2])).rejects.toThrow(/Solo el coordi/)
  })

  it('a seal that a base uses is not deleted; once the base has another, it is', async () => {
    const e = await ownTheme()
    await addBase(e, 'Faro', 1)
    const [s] = await seal(e, 'faro')
    await expect(db.asUser(adminId).sql(`delete from public.custom_seals where id = $1`, [s.id])).rejects.toThrow(/lo usa la base Faro/)
    const [base] = await db.sql<{ id: string }>(`select id from public.bases where event_id = $1`, [e])
    await db.asUser(adminId).sql(`select public.set_base_seal($1, null)`, [base.id])
    await db.asUser(adminId).sql(`delete from public.custom_seals where id = $1`, [s.id])
  })

  it('one of the 15 of the app can be edited for a carrera of Mitologías (once per seal), not for one of another theme', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 1 })
    adminId = await getAdmin(db)
    const put = (eventId: string, ref: string, color: string) =>
      db.asUser(adminId).sql(`insert into public.event_seals (event_id, kind, ref, shape, color) values ($1, 'seal', $2, 'shield', $3)`, [eventId, ref, color])
    await put(c.eventId, 'horus', '#aa3311')
    await expect(put(c.eventId, 'horus', '#aa3312')).rejects.toThrow()
    await expect(put(c.eventId, 'medusa', '#aa3313')).rejects.toThrow(/uno de los 15 sellos de la app/)
    await expect(put(await ownTheme(), 'horus', '#aa3314')).rejects.toThrow(/uno de los 15 sellos de la app/)
  })

  it('run over the old data: every base keeps the seal it showed, and what was edited per base goes to its seal', async () => {
    const c = await seedCarrera(db, { teams: 2, bases: 3 })
    const e = await ownTheme()
    await addBase(e, 'Faro', 1)
    await addBase(e, 'Mercado', 2)
    // the state before 0060: no seal chosen, the old per-base edits
    await db.sql(`update public.bases set seal_key = null where event_id in ($1, $2)`, [c.eventId, e])
    const [first] = await db.sql<{ id: string }>(`select id from public.bases where event_id = $1 order by id::text limit 1`, [c.eventId])
    const [faro] = await db.sql<{ id: string }>(`select id from public.bases where event_id = $1 and name = 'Faro'`, [e])
    await db.sql(`delete from public.event_seals where kind = 'seal'`)
    await db.sql(`insert into public.event_seals (event_id, kind, ref, shape, color, image_path) values ($1, 'base', $2, 'hexagon', '#123456', null), ($3, 'base', $4, 'oval', '#654321', '/prueba/sellos/faro.svg')`, [c.eventId, first.id, e, faro.id])
    await db.pg.exec(fs.readFileSync('supabase/migrations/0060_sellos_de_las_bases.sql', 'utf8'))
    // the bases of the carrera of Mitologías get the 15 by the order of their ids, as the screens dealt them
    const byId = await db.sql<{ seal_key: string }>(`select seal_key from public.bases where event_id = $1 order by id::text`, [c.eventId])
    expect(byId.map((r) => r.seal_key)).toEqual(APP.slice(0, 3))
    expect(await db.sql(`select ref, shape, color from public.event_seals where event_id = $1 and kind = 'seal'`, [c.eventId])).toEqual([{ ref: 'horus', shape: 'hexagon', color: '#123456' }])
    // in the other theme, the edited picture became a seal of the carrera, and Faro uses it; Mercado had nothing: generic
    const [up] = await db.sql<{ id: string; name: string; path: string }>(`select id, name, path from public.custom_seals where event_id = $1`, [e])
    expect(up).toMatchObject({ name: 'Faro', path: '/prueba/sellos/faro.svg' })
    expect(await keysOf(e)).toEqual([up.id, null])
    expect((await db.sql(`select 1 from public.event_seals where kind = 'base'`)).length).toBe(0)
  })
})
