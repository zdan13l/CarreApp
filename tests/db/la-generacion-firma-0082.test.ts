// Migration 0082: what the new inductors write to the Chalecómite is signed by their whole generation.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'

let db: TestDb
let term = ''
let member = ''
beforeAll(async () => {
  db = await createDb()
  const [t] = await db.sql<{ id: string }>(`insert into public.terms (name, theme, is_current) values ('2099', 'mitologias', false) returning id`)
  term = t.id
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ('vale@carreapp.test') returning id`)
  member = u.id
  await db.sql(`insert into public.passports (id, username, full_name, nickname) values ($1, 'vale', 'Vale Apellido', 'Vale')`, [member])
  await db.sql(`insert into public.generations (key, name, term, sort_order) values ('pruebitas', 'Pruebitas', '2099', 9)`)
  await db.sql(`insert into public.passport_words (term_id, kind, committee, coordi_id, message, author_id, author_name) values ($1, 'from_neos', 'bienvenida', $2, 'Gracias', $2, 'Un neo')`, [term, member])
})
afterAll(async () => {
  await db.close()
})

const signed = async () => (await db.sql<{ author_id: string | null; author_name: string | null }>(`select author_id, author_name from public.passport_words where kind = 'from_neos'`))[0]

describe('the letter of the new inductors to a member of the Chalecómite', () => {
  it('is signed by the generation that entered in that semester, never by one person', async () => {
    expect(await signed()).toEqual({ author_id: null, author_name: 'Pruebitas' })
    expect((await db.asUser(member).sql(`select 1 from public.passport_words where kind = 'from_neos'`)).length).toBe(1)
  })
  it('keeps the signature up to date with the generations', async () => {
    await db.sql(`insert into public.generations (key, name, term, sort_order) values ('ensayos', 'Ensayos', '2099', 10)`)
    expect((await signed()).author_name).toBe('Pruebitas · Ensayos')
    await db.sql(`update public.generations set term = '2098' where key in ('pruebitas', 'ensayos')`)
    expect((await signed()).author_name).toBeNull()
  })
})
