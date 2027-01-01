import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { WORDS_MAX } from '../../src/lib/passportWords'
import { createDb, type TestDb } from './harness'

// 0075: the letters of the passport may be long. The limit of the database is the one the editor shows.
describe('long letters (0075)', () => {
  let db: TestDb
  let term: string

  beforeAll(async () => {
    db = await createDb()
    term = (await db.sql<{ id: string }>(`insert into public.terms (name, theme) values ('2750', 'mitologias') returning id`))[0].id
  })

  afterAll(async () => {
    await db.close()
  })

  const write = (message: string) => db.sql(`insert into public.passport_words (term_id, kind, message) values ($1, 'coordis', $2)
    on conflict (term_id, kind, committee, coordi_id) do update set message = excluded.message`, [term, message])

  it('takes a letter as long as the editor allows', async () => {
    await write('a'.repeat(WORDS_MAX))
    const [row] = await db.sql<{ n: number }>(`select length(message)::int as n from public.passport_words where term_id = $1`, [term])
    expect(row.n).toBe(WORDS_MAX)
  })

  it('refuses one character more, and an empty one', async () => {
    await expect(write('a'.repeat(WORDS_MAX + 1))).rejects.toThrow(/passport_words_message_check/)
    await expect(write('   ')).rejects.toThrow(/passport_words_message_check/)
  })
})
