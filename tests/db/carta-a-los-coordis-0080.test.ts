// Migrations 0080 and 0081: one letter from the inductors of an induction to its coordis, read only by them, and the one of the coordis, read
// by everybody but them.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'

let db: TestDb
let term = ''
const who: Record<string, string> = {}
beforeAll(async () => {
  db = await createDb()
  const [t] = await db.sql<{ id: string }>(`insert into public.terms (name, theme, is_current) values ('2099', 'mitologias', false) returning id`)
  term = t.id
  const add = async (nick: string, committee: string | null, lead: boolean, extra: string[] = [], extraLeads: string[] = []) => {
    const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${nick.toLowerCase()}@carreapp.test`])
    await db.sql(`insert into public.passports (id, username, full_name, nickname) values ($1, $2, $3, $4)`, [u.id, nick.toLowerCase(), `${nick} Apellido`, nick])
    await db.sql(
      `insert into public.passport_records (passport_id, term_id, role, career, culture, committee, committee_lead, extra_committees, extra_leads) values ($1, $2, 'runner', 'Sistemas', 'nordica', $3, $4, $5, $6)`,
      [u.id, term, committee, lead, extra, extraLeads],
    )
    who[nick] = u.id
  }
  await add('Sara', 'clausura', true)
  await add('Vale', 'caos', false, ['bienvenida'], ['bienvenida']) // coordinates a second committee
  await add('Dani', 'carrera', false)
  await add('Nico', null, false)
  await db.sql(`insert into public.passport_words (term_id, kind, message, author_id, author_name) values ($1, 'from_inductors', 'Gracias', $2, 'x')`, [term, who.Dani])
  await db.sql(`insert into public.passport_words (term_id, kind, message) values ($1, 'coordis', 'Gracias a todos')`, [term])
})
afterAll(async () => {
  await db.close()
})

const reads = async (nick: string) =>
  (await db.asUser(who[nick]).sql<{ message: string; author_name: string }>(`select message, author_name from public.passport_words where kind = 'from_inductors'`))

describe('the letter of the inductors to the coordis', () => {
  it('is signed with the nickname of whoever writes it', async () => {
    expect(await reads('Sara')).toEqual([{ message: 'Gracias', author_name: 'Dani' }])
  })
  it('reaches every coordi, and nobody else', async () => {
    expect((await reads('Vale')).length).toBe(1)
    expect(await reads('Dani')).toEqual([]) // not even whoever signs it
    expect(await reads('Nico')).toEqual([])
    expect((await db.asAnon().sql(`select * from public.passport_words`).catch(() => [])).length).toBe(0)
  })
  it('the one of the coordis reaches the inductors and not the coordis themselves', async () => {
    const general = async (nick: string) => (await db.asUser(who[nick]).sql(`select 1 from public.passport_words where kind = 'coordis'`)).length
    expect([await general('Sara'), await general('Vale'), await general('Dani'), await general('Nico')]).toEqual([0, 0, 1, 1])
  })
  it('stops reaching a coordi who is disabled in that induction', async () => {
    await db.sql(`update public.passport_records set disabled = true where passport_id = $1`, [who.Vale])
    expect(await reads('Vale')).toEqual([])
  })
  it('is one for each induction, of no committee and of no coordi', async () => {
    const add = (committee: string | null, coordi: string | null) =>
      db.sql(`insert into public.passport_words (term_id, kind, committee, coordi_id, message) values ($1, 'from_inductors', $2, $3, 'otra')`, [term, committee, coordi])
    await expect(add(null, null)).rejects.toThrow()
    await expect(add('caos', null)).rejects.toThrow()
    await expect(add(null, who.Sara)).rejects.toThrow()
  })
})
