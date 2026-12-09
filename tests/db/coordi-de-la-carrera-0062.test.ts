// Migration 0062: the coordi of a carrera is whoever coordinates the committee «Carrera» in that carrera's semester.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { getAdmin, newTemplate } from './seed'

let db: TestDb
let n = 0
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

async function newCarrera() {
  const admin = await getAdmin(db)
  const [r] = await db.asUser(admin).sql<{ create_event: string }>(`select public.create_event($1)`, [await newTemplate(db)])
  const [e] = await db.sql<{ id: string; term_id: string }>(`select id, term_id from public.events where id = $1`, [r.create_event])
  return e
}
async function addPerson(term: string, committee: string | null, lead: boolean, extra: { extra?: string; leads?: string } = {}) {
  const username = `c.${++n}`
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${username}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [u.id, username, `Persona ${n}`])
  const [r] = await db.sql<{ id: string }>(
    `insert into public.passport_records (passport_id, term_id, role, career, culture, committee, committee_lead, extra_committees, extra_leads) values ($1, $2, 'runner', 'Sistemas', 'nordica', $3, $4, $5::text[], $6::text[]) returning id`,
    [u.id, term, committee, lead, extra.extra ?? '{}', extra.leads ?? '{}'],
  )
  return { passport: u.id, record: r.id }
}
const coordi = async (event: string) => (await db.sql<{ coordinator_id: string | null }>(`select coordinator_id from public.events where id = $1`, [event]))[0].coordinator_id

describe('the coordi of the carrera is the one of the committee Carrera (0062)', () => {
  it('has nobody until someone coordinates the committee Carrera, and coordinating another committee does not count', async () => {
    const e = await newCarrera()
    await addPerson(e.term_id, 'caos', true)
    await addPerson(e.term_id, 'carrera', false) // a member, not the coordi
    expect(await coordi(e.id)).toBeNull()
  })

  it('whoever is marked as coordinating the committee becomes the coordi, takes the golden seal and the role coordinator', async () => {
    const e = await newCarrera()
    const p = await addPerson(e.term_id, 'carrera', false)
    await db.sql(`update public.passport_records set committee_lead = true where id = $1`, [p.record])
    expect(await coordi(e.id)).toBe(p.passport)
    expect((await db.sql<{ ref: string }>(`select ref from public.event_seals where event_id = $1 and kind = 'coordinator'`, [e.id])).map((x) => x.ref)).toEqual([p.passport])
    expect((await db.sql<{ role: string }>(`select role from public.passport_records where id = $1`, [p.record]))[0].role).toBe('coordinator')
  })

  it('also when Carrera is one of the other committees of the person', async () => {
    const e = await newCarrera()
    const p = await addPerson(e.term_id, 'caos', true, { extra: '{carrera}', leads: '{carrera}' })
    expect(await coordi(e.id)).toBe(p.passport)
  })

  it('keeps the one that was already the coordi when two coordinate it, and leaves nobody when none does', async () => {
    const e = await newCarrera()
    const a = await addPerson(e.term_id, 'carrera', true)
    const b = await addPerson(e.term_id, 'carrera', true)
    expect(await coordi(e.id)).toBe(a.passport)
    await db.sql(`update public.passport_records set committee_lead = false where id = $1`, [a.record])
    expect(await coordi(e.id)).toBe(b.passport) // the other one takes over
    await db.sql(`update public.passport_records set committee_lead = false where id = $1`, [b.record])
    expect(await coordi(e.id)).toBeNull()
    expect((await db.sql(`select 1 from public.event_seals where event_id = $1 and kind = 'coordinator'`, [e.id])).length).toBe(0)
  })

  it('a disabled person or one who leaves the carrera does not count, and another carrera is not touched', async () => {
    const e = await newCarrera()
    const other = await newCarrera()
    const a = await addPerson(e.term_id, 'carrera', true)
    await addPerson(other.term_id, 'caos', true)
    expect(await coordi(e.id)).toBe(a.passport)
    await db.sql(`update public.passport_records set disabled = true where id = $1`, [a.record])
    expect(await coordi(e.id)).toBeNull()
    await db.sql(`update public.passport_records set disabled = false where id = $1`, [a.record])
    expect(await coordi(e.id)).toBe(a.passport)
    await db.sql(`delete from public.passport_records where id = $1`, [a.record])
    expect(await coordi(e.id)).toBeNull()
    expect(await coordi(other.id)).toBeNull()
  })
})
