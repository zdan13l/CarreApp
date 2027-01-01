// Migration 0078: the passport knows who coordinates the reader's career, so it can announce their letter by name.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'

let db: TestDb
let term = ''
const who: Record<string, string> = {}
beforeAll(async () => {
  db = await createDb()
  const [t] = await db.sql<{ id: string }>(`insert into public.terms (name, theme, is_current) values ('2099', 'mitologias', false) returning id`)
  term = t.id
  const add = async (nick: string, career: string, committee: string | null, lead: boolean, extra: string[] = [], extraLeads: string[] = []) => {
    const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${nick.toLowerCase()}@carreapp.test`])
    await db.sql(`insert into public.passports (id, username, full_name, nickname) values ($1, $2, $3, $4)`, [u.id, nick.toLowerCase(), `${nick} Apellido`, nick])
    await db.sql(
      `insert into public.passport_records (passport_id, term_id, role, career, culture, committee, committee_lead, extra_committees, extra_leads) values ($1, $2, 'runner', $3, 'nordica', $4, $5, $6, $7)`,
      [u.id, term, career, committee, lead, extra, extraLeads],
    )
    who[nick] = u.id
  }
  await add('Dani', 'Ingeniería de Sistemas', 'carrera', false)
  await add('Sara', 'Sistemas', 'clausura', true)
  await add('Vale', 'Ingeniería de Sistemas', 'bienvenida', true, ['carrera'])
  await add('Lau', 'Ingeniería Civil', 'conzumo', true)
  await add('Juli', 'Ingeniería Civil', 'bienvenida', true, ['caos'], ['caos'])
  await add('Nico', 'Ingeniería Civil', 'carrera', false)
})
afterAll(async () => {
  await db.close()
})

const coordisFor = async (nick: string) =>
  (await db.asUser(who[nick]).sql<{ nickname: string }>(`select nickname from public.my_passport_people() where kind = 'career' order by nickname`)).map((r) => r.nickname)

describe('the coordi of my career', () => {
  it('is whoever studies it and coordinates a committee other than the one of the new inductors', async () => {
    expect(await coordisFor('Dani')).toEqual(['Sara']) // Vale only coordinates the Chalecómite: not the coordi of Sistemas
    expect(await coordisFor('Vale')).toEqual(['Sara']) // she still belongs to Sistemas
    expect(await coordisFor('Nico')).toEqual(['Juli', 'Lau']) // who coordinates the Chalecómite AND another committee counts
  })
  it('is never the reader', async () => {
    expect(await coordisFor('Sara')).toEqual([])
    expect(await coordisFor('Lau')).toEqual(['Juli'])
  })
  it('says nothing to someone who is not signed in', async () => {
    expect((await db.asAnon().sql(`select * from public.my_passport_people()`).catch(() => [])).length).toBe(0)
  })
})
