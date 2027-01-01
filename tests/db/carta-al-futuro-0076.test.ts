// Migration 0076: the letter to your future self. It stays sealed, for everybody, until the next induction starts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type TestDb } from './harness'
import { getAdmin, insertMatch, seedCarrera } from './seed'

interface Letters { next: string; letters: { opens_in: string; opened: boolean; message: string | null }[] }

let db: TestDb
let admin: string
let ana: string
let luis: string

async function person(name: string): Promise<string> {
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`${name}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [u.id, name, name])
  return u.id
}
const mine = async (user: string) => (await db.asUser(user).sql<{ l: Letters | null }>(`select public.my_future_letters() as l`))[0].l
const write = async (user: string, message: string) => (await db.asUser(user).sql<{ c: string }>(`select public.write_future_letter($1) as c`, [message]))[0].c
/** A carrera with that code, complete enough to be started. */
async function carrera(code: string): Promise<string> {
  const c = await seedCarrera(db, { teams: 2, bases: 1 })
  await insertMatch(db, c, 1, c.bases[0].id, c.teams[0].id, c.teams[1].id)
  await db.sql(`update public.events set code = $2 where id = $1`, [c.eventId, code])
  return c.eventId
}
const move = (id: string, phase: string) => db.sql(`update public.events set phase = $2 where id = $1`, [id, phase])

beforeAll(async () => {
  db = await createDb()
  admin = await getAdmin(db)
  await db.sql(`delete from public.events where not is_test`) // the empty 2710 the migrations leave: these tests make their own
  ana = await person('ana.ruiz')
  luis = await person('luis.gil')
})
afterAll(async () => {
  await db.close()
})

describe('the letter to your future self (0076)', () => {
  let first: string

  it('before any induction has started, it waits for the one after the first', async () => {
    first = await carrera('2710')
    expect((await mine(ana))!.next).toBe('2730')
    expect(await write(ana, 'Hola, yo del futuro')).toBe('2730')
  })

  it('is sealed: not even its author reads it, and writing again writes over it', async () => {
    await write(ana, 'Segunda versión')
    const got = (await mine(ana))!
    expect(got.letters).toEqual([expect.objectContaining({ opens_in: '2730', opened: false, message: null })])
    expect((await db.sql(`select message from public.future_letters where passport_id = $1`, [ana])).map((r) => (r as { message: string }).message)).toEqual(['Segunda versión'])
  })

  it('no role reads or writes the table itself', async () => {
    for (const who of [ana, admin]) {
      await expect(db.asUser(who).sql(`select * from public.future_letters`)).rejects.toThrow(/permission denied/)
      await expect(db.asUser(who).sql(`insert into public.future_letters (passport_id, opens_in, message) values ($1, '2730', 'x')`, [ana])).rejects.toThrow(/permission denied/)
    }
    await expect(db.asAnon().sql(`select public.my_future_letters()`)).rejects.toThrow(/permission denied/)
    expect((await mine(luis))!.letters).toEqual([])
    expect(await mine(admin)).toBeNull() // the coordinator of the app has no passport
    await expect(write(admin, 'x')).rejects.toThrow(/pasaporte/)
  })

  it('takes up to 3000 characters and refuses an empty one', async () => {
    await expect(write(luis, '   ')).rejects.toThrow()
    await expect(write(luis, 'a'.repeat(3001))).rejects.toThrow()
    await write(luis, 'a'.repeat(3000))
  })

  it('stays sealed while its induction is only being prepared, and opens when it starts', async () => {
    await move(first, 'started')
    await move(first, 'finished')
    await move(first, 'archived')
    const second = await carrera('2730')
    expect((await mine(ana))!.letters[0].opened).toBe(false)
    await move(second, 'enabled')
    expect((await mine(ana))!.letters[0].message).toBeNull()
    await move(second, 'started')
    const got = (await mine(ana))!
    expect(got.letters[0]).toMatchObject({ opened: true, message: 'Segunda versión' })
    expect(got.next).toBe('2810') // and the next one can already be written
    // once open it stays open, even if that carrera is taken back
    await move(second, 'disabled')
    expect((await mine(ana))!.letters[0].opened).toBe(true)
  })

  it('goes away with the person', async () => {
    await db.sql(`delete from public.passports where id = $1`, [luis])
    expect(await db.sql(`select 1 from public.future_letters where passport_id = $1`, [luis])).toHaveLength(0)
  })
})
