// Migration 0063: groups of up to three, who stops being the coordi runs again, and the subtheme of each inductor follows Temática.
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
async function addPerson(term: string, over: { committee?: string; lead?: boolean; career?: string; culture?: string; team?: string } = {}) {
  const username = `i.${++n}`
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${username}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [u.id, username, `Inductor ${n}`])
  const [r] = await db.sql<{ id: string }>(
    `insert into public.passport_records (passport_id, term_id, role, career, culture, committee, committee_lead, team_id) values ($1, $2, 'runner', $3, $4, $5, $6, $7) returning id`,
    [u.id, term, over.career ?? 'Sistemas', over.culture ?? 'nordica', over.committee ?? null, over.lead ?? false, over.team ?? null],
  )
  return r.id
}
const record = async (id: string) => (await db.sql<{ role: string; culture: string }>(`select role, culture from public.passport_records where id = $1`, [id]))[0]

describe('inductores (0063)', () => {
  it('a group takes one, two or three people, not a fourth', async () => {
    const e = await newCarrera()
    const [team] = await db.sql<{ id: string }>(`insert into public.teams (event_id, name) values ($1, 'Vikingos') returning id`, [e.id])
    for (let i = 0; i < 3; i++) await addPerson(e.term_id, { team: team.id })
    await expect(addPerson(e.term_id, { team: team.id })).rejects.toThrow(/tres personas/)
  })

  it('who stops coordinating the committee Carrera runs again; coordinating another committee never stops anybody from running', async () => {
    const e = await newCarrera()
    const a = await addPerson(e.term_id, { committee: 'carrera', lead: true })
    const b = await addPerson(e.term_id, { committee: 'caos', lead: true })
    expect((await record(a)).role).toBe('coordinator')
    expect((await record(b)).role).toBe('runner')
    await db.sql(`update public.passport_records set committee_lead = false where id = $1`, [a])
    expect((await record(a)).role).toBe('runner')
    expect((await db.sql<{ coordinator_id: string | null }>(`select coordinator_id from public.events where id = $1`, [e.id]))[0].coordinator_id).toBeNull()
  })

  it('changing which subtheme a group of careers takes updates the inductors of a carrera being prepared', async () => {
    const e = await newCarrera()
    const [{ theme }] = await db.sql<{ theme: string }>(`select theme from public.terms where id = $1`, [e.term_id])
    const id = await addPerson(e.term_id, { career: 'Sistemas', culture: 'nordica' })
    const [group] = await db.sql<{ id: string }>(`select ca.group_id as id from public.careers ca where ca.name ilike '%sistemas%' limit 1`)
    const [other] = await db.sql<{ key: string }>(`select key from public.theme_cultures where theme_key = $1 and key <> 'nordica' order by sort_order limit 1`, [theme])
    await db.sql(`insert into public.group_cultures (theme_key, group_id, culture_key) values ($1, $2, $3) on conflict (theme_key, group_id) do update set culture_key = excluded.culture_key`, [theme, group.id, other.key])
    expect((await record(id)).culture).toBe(other.key)
    const unknown = await addPerson(e.term_id, { career: 'Una carrera sin grupo', culture: 'nordica' })
    await db.sql(`delete from public.group_cultures where theme_key = $1`, [theme])
    expect((await record(id)).culture).toBe(other.key) // without a rule it keeps what it had
    expect((await record(unknown)).culture).toBe('nordica')
  })
})
