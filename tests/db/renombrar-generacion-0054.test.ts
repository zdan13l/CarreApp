// Migration 0054: renaming a generation changes it everywhere a person keeps it.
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

let n = 0
const person = async (generation: string | null) => {
  const name = `gen.renombre.${++n}`
  const id = await addUser(db, name, 'runner')
  await db.sql(`delete from public.profiles where id = $1`, [id])
  await db.sql(`insert into public.passports (id, username, full_name, generation) values ($1, $2, $2, $3)`, [id, name, generation])
  return id
}
const generationOf = async (id: string) => (await db.sql<{ generation: string | null }>(`select generation from public.passports where id = $1`, [id]))[0].generation
const keys = async () => (await db.sql<{ key: string }>(`select key from public.generations order by key`)).map((r) => r.key)
const add = (key: string, name: string) => db.sql(`insert into public.generations (key, name, term, sort_order) values ($1, $2, '2810', 50)`, [key, name])

describe('renaming a generation (0054)', () => {
  it('changes the name and the key in the catalog and the name every person keeps, without touching their other generations', async () => {
    const admin = await getAdmin(db)
    await add('viejas', 'Viejas')
    const a = await person('Viejas')
    const b = await person('Barbies / Viejas')
    const c = await person('Viejas, Peluches')
    const other = await person('Peluches')
    await db.asUser(admin).sql(`select public.rename_generation('viejas', '  Mariposas   Nuevas ')`)

    expect(await keys()).toContain('mariposasnuevas')
    expect(await keys()).not.toContain('viejas')
    const [g] = await db.sql<{ name: string; term: string; sort_order: number }>(`select name, term, sort_order from public.generations where key = 'mariposasnuevas'`)
    expect(g).toEqual({ name: 'Mariposas Nuevas', term: '2810', sort_order: 50 }) // the semester and the order stay
    expect(await generationOf(a)).toBe('Mariposas Nuevas')
    expect(await generationOf(b)).toBe('Barbies / Mariposas Nuevas')
    expect(await generationOf(c)).toBe('Mariposas Nuevas / Peluches')
    expect(await generationOf(other)).toBe('Peluches') // nobody else is touched
  })

  it('keeps its seal (shape, colour and picture)', async () => {
    const admin = await getAdmin(db)
    await add('conselo', 'Conselo')
    await db.sql(`update public.generations set shape = 'shield', color = '#8948d4', image_path = 'seals/x.png' where key = 'conselo'`)
    await db.asUser(admin).sql(`select public.rename_generation('conselo', 'Con Sello')`)
    expect((await db.sql(`select shape, color, image_path from public.generations where key = 'consello'`))[0]).toEqual({ shape: 'shield', color: '#8948d4', image_path: 'seals/x.png' })
  })

  it('a name that only changes its capitals or accents keeps the same key and still updates the people', async () => {
    const admin = await getAdmin(db)
    await add('ninos', 'Ninos')
    const p = await person('Ninos')
    await db.asUser(admin).sql(`select public.rename_generation('ninos', 'Niños')`)
    expect(await keys()).toContain('ninos')
    expect((await db.sql<{ name: string }>(`select name from public.generations where key = 'ninos'`))[0].name).toBe('Niños')
    expect(await generationOf(p)).toBe('Niños')
  })

  it('refuses a name that already exists, one that is too short, and one that does not exist, and nothing changes', async () => {
    const admin = await getAdmin(db)
    await add('unas', 'Unas')
    const p = await person('Unas')
    await expect(db.asUser(admin).sql(`select public.rename_generation('unas', 'Peluches')`)).rejects.toThrow(/Ya existe/)
    await expect(db.asUser(admin).sql(`select public.rename_generation('unas', 'Ab')`)).rejects.toThrow(/entre 3 y 20/)
    await expect(db.asUser(admin).sql(`select public.rename_generation('unas', '12345')`)).rejects.toThrow(/entre 3 y 20/)
    await expect(db.asUser(admin).sql(`select public.rename_generation('noexiste', 'Algo largo')`)).rejects.toThrow(/no existe/)
    expect(await generationOf(p)).toBe('Unas')
    expect(await keys()).toContain('unas')
  })

  it('only the coordi renames a generation, and a loose UPDATE of the name is still refused', async () => {
    const user = await addUser(db, 'corredor.gen.renombre', 'runner')
    await expect(db.asUser(user).sql(`select public.rename_generation('peluches', 'Otros nombres')`)).rejects.toThrow(/Solo el coordi/)
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`update public.generations set name = 'Otro', key = 'otro' where key = 'peluches'`)).rejects.toThrow(/Generaciones/)
  })

  it('a generation with people still cannot be deleted', async () => {
    const admin = await getAdmin(db)
    await add('borrable', 'Borrable')
    await person('Borrable')
    await expect(db.asUser(admin).sql(`delete from public.generations where key = 'borrable'`)).rejects.toThrow(/hay personas/)
  })
})
