// Migration 0051: the general presentation of each committee (a description and a general phrase).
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

type Row = { key: string; description: string | null; general_phrase: string | null; tagline: string | null }
const rows = () => db.sql<Row>(`select key, description, general_phrase, tagline from public.committees order by sort_order`)

describe('the general presentation of the committees (0051)', () => {
  it('the six committees come with a description, and the five that have it with their general phrase', async () => {
    const all = await rows()
    expect(all.map((c) => c.key)).toEqual(['clausura', 'meraki', 'conzumo', 'carrera', 'caos', 'bienvenida'])
    for (const c of all) expect((c.description ?? '').length, c.key).toBeGreaterThan(60)
    const phrase = Object.fromEntries(all.map((c) => [c.key, c.general_phrase]))
    expect(phrase.meraki).toBe('Con el alma, la pasión y el corazón')
    for (const k of ['clausura', 'conzumo', 'carrera', 'caos']) expect(phrase[k], k).toBeTruthy()
    expect(phrase.bienvenida).toBeNull() // pending
  })

  it('the phrase of the Mitologías theme stays apart: the old tagline is not touched', async () => {
    const all = await rows()
    expect(all.find((c) => c.key === 'clausura')?.tagline).toBe('La bata de Homero')
    expect(all.find((c) => c.key === 'conzumo')?.tagline).toBe('La copa de Dionisio')
  })

  it('the coordi edits them and nobody else does', async () => {
    const admin = await getAdmin(db)
    await db.asUser(admin).sql(`update public.committees set description = 'Nueva descripción de la bienvenida a los nuevos inductores.', general_phrase = 'Quien te recibe' where key = 'bienvenida'`)
    expect((await rows()).find((c) => c.key === 'bienvenida')?.general_phrase).toBe('Quien te recibe')
    const user = await addUser(db, 'corredor.presentacion', 'runner')
    expect(await db.asUser(user).affected(`update public.committees set description = 'x' where key = 'caos'`)).toBe(0)
  })

  it('a description is at most 600 letters and a phrase 80', async () => {
    await expect(db.sql(`update public.committees set description = $1 where key = 'caos'`, ['x'.repeat(601)])).rejects.toThrow(/check|description/i)
    await expect(db.sql(`update public.committees set general_phrase = $1 where key = 'caos'`, ['x'.repeat(81)])).rejects.toThrow(/check|general_phrase/i)
  })
})
