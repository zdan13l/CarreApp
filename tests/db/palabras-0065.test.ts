// Migration 0065: one letter per coordi, the letters between a coordi and their group of careers, and the signature of all the coordis.
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, MIGRATIONS_DIR, type TestDb } from './harness'
import { getAdmin } from './seed'

let db: TestDb
let n = 0
beforeAll(async () => {
  db = await createDb()
})
afterAll(async () => {
  await db.close()
})

async function newTerm(): Promise<string> {
  const [t] = await db.sql<{ id: string }>(`insert into public.terms (name, theme) values ($1, 'mitologias') returning id`, [`2710-${++n}`])
  return t.id
}
async function person(termId: string, name: string, record: { career?: string; committee?: string; lead?: boolean; second?: string } = {}): Promise<string> {
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`c${++n}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, $3)`, [u.id, `c.${n}`, name])
  if (record.second) await db.asUser(await getAdmin(db)).sql(`update public.passports set second_career = $2 where id = $1`, [u.id, record.second])
  await db.sql(`insert into public.passport_records (passport_id, term_id, role, career, culture, committee, committee_lead) values ($1, $2, 'runner', $3, 'nordica', $4, $5)`, [u.id, termId, record.career ?? 'Ingeniería de Sistemas', record.committee ?? null, record.lead ?? false])
  return u.id
}
const add = (termId: string, kind: string, committee: string | null, coordi: string | null, message = 'Hola') =>
  db.sql(`insert into public.passport_words (term_id, kind, committee, coordi_id, message) values ($1, $2, $3, $4, $5)`, [termId, kind, committee, coordi, message])
const readBy = async (user: string, termId: string) =>
  (await db.asUser(user).sql<{ kind: string; message: string }>(`select kind, message from public.passport_words where term_id = $1`, [termId])).map((r) => `${r.kind} ${r.message}`).sort()

describe('a committee with two coordis', () => {
  it('has a letter from each, and each reads only what the committee wrote to them', async () => {
    const t = await newTerm()
    const ana = await person(t, 'Ana', { committee: 'caos', lead: true })
    const beto = await person(t, 'Beto', { committee: 'caos', lead: true })
    const member = await person(t, 'Carla', { committee: 'caos' })
    await add(t, 'committee', 'caos', ana, 'de Ana')
    await add(t, 'committee', 'caos', beto, 'de Beto')
    await add(t, 'to_lead', 'caos', ana, 'para Ana')
    await add(t, 'to_lead', 'caos', beto, 'para Beto')
    await expect(add(t, 'committee', 'caos', ana)).rejects.toThrow()
    const both = ['committee de Ana', 'committee de Beto']
    expect(await readBy(member, t)).toEqual(both)
    expect(await readBy(ana, t)).toEqual([...both, 'to_lead para Ana'])
    expect(await readBy(beto, t)).toEqual([...both, 'to_lead para Beto'])
  })
})

describe('a coordi and their group of careers', () => {
  it('only that group reads the coordi, and only the coordi reads the group', async () => {
    const t = await newTerm()
    const coordi = await person(t, 'Coordi', { career: 'Mecatrónica', committee: 'meraki', lead: true })
    const sameGroup = await person(t, 'Redes', { career: 'Redes' })
    const double = await person(t, 'Doble', { career: 'Ingeniería Civil', second: 'Ingeniería Electrónica' })
    const other = await person(t, 'Industrial', { career: 'Ingeniería Industrial' })
    await add(t, 'to_group', null, coordi, 'a los de mi carrera')
    await add(t, 'from_group', null, coordi, 'de tu carrera')
    expect(await readBy(sameGroup, t)).toEqual(['to_group a los de mi carrera'])
    expect(await readBy(double, t)).toEqual([]) // one group each since 0066: the other career of a double program does not count
    expect(await readBy(other, t)).toEqual([])
    expect(await readBy(coordi, t)).toEqual(['from_group de tu carrera', 'to_group a los de mi carrera'])
    const outsider = await person(await newTerm(), 'Otra inducción', { career: 'Redes' })
    expect(await readBy(outsider, t)).toEqual([])
  })
  it('needs to say which coordi', async () => {
    const t = await newTerm()
    await expect(add(t, 'to_group', null, null)).rejects.toThrow()
    await expect(add(t, 'from_group', null, null)).rejects.toThrow()
    const a = await person(t, 'A')
    await expect(add(t, 'to_group', 'caos', a)).rejects.toThrow()
    await expect(add(t, 'coordis', null, a)).rejects.toThrow()
  })
})

describe('the letter of all the coordis', () => {
  const signedBy = async (t: string) => (await db.sql<{ author_name: string | null; signature: string | null }>(`select author_name, signature from public.passport_words where term_id = $1 and kind = 'coordis'`, [t]))[0]

  it('is signed with all their names, the coordi of the carrera first, and follows who coordinates', async () => {
    const t = await newTerm()
    await person(t, 'Ana', { committee: 'caos', lead: true })
    const zoe = await person(t, 'Zoe', { committee: 'carrera', lead: true })
    await person(t, 'Member', { committee: 'caos' })
    await db.sql(`insert into public.passport_words (term_id, kind, message, author_name, signature) values ($1, 'coordis', 'Gracias', 'Otro', 'M1 1 L2 2')`, [t])
    expect(await signedBy(t)).toEqual({ author_name: 'Zoe · Ana', signature: null })
    const bea = await person(t, 'Bea', { committee: 'meraki', lead: true })
    expect((await signedBy(t)).author_name).toBe('Zoe · Ana · Bea')
    await db.asUser(await getAdmin(db)).sql(`update public.passports set full_name = 'Beatriz' where id = $1`, [bea])
    expect((await signedBy(t)).author_name).toBe('Zoe · Ana · Beatriz')
    await db.sql(`update public.passport_records set committee_lead = false where passport_id = $1`, [zoe])
    expect((await signedBy(t)).author_name).toBe('Ana · Beatriz')
  })
})

describe('signing with the nickname (0066)', () => {
  const rows = (t: string) => db.sql<{ kind: string; author_name: string }>(`select kind, author_name from public.passport_words where term_id = $1 order by kind`, [t])
  const nickname = async (id: string, value: string | null) => db.asUser(await getAdmin(db)).sql(`update public.passports set nickname = $2 where id = $1`, [id, value])

  it('writes the nickname of the author and of the coordis, and follows it', async () => {
    const t = await newTerm()
    const ana = await person(t, 'Ana María Torres', { committee: 'caos', lead: true })
    await nickname(ana, 'Anita')
    await db.sql(`insert into public.passport_words (term_id, kind, committee, coordi_id, message, author_id, author_name) values ($1, 'committee', 'caos', $2, 'Hola', $2, 'Ana María Torres')`, [t, ana])
    await add(t, 'coordis', null, null)
    expect(await rows(t)).toEqual([{ kind: 'committee', author_name: 'Anita' }, { kind: 'coordis', author_name: 'Anita' }])
    await nickname(ana, 'Nani')
    expect((await rows(t)).map((r) => r.author_name)).toEqual(['Nani', 'Nani'])
    await nickname(ana, null)
    expect((await rows(t)).map((r) => r.author_name)).toEqual(['Ana María Torres', 'Ana María Torres'])
  })
})

describe('what was written before', () => {
  it('goes to the coordi who signed it, or to whoever coordinates the committee', async () => {
    const t = await newTerm()
    const ana = await person(t, 'Ana', { committee: 'caos', lead: true })
    await add(t, 'committee', 'caos', null, 'copiado')
    const backfill = fs.readFileSync(path.join(MIGRATIONS_DIR, '0065_cartas_por_coordi.sql'), 'utf8').match(/^update public\.passport_words[^;]*coordi_id =[^;]*;/gm)!
    expect(backfill).toHaveLength(2)
    for (const statement of backfill) await db.sql(statement)
    expect((await db.sql<{ coordi_id: string }>(`select coordi_id from public.passport_words where term_id = $1`, [t]))[0].coordi_id).toBe(ana)
  })
})
