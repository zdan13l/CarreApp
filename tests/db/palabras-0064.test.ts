// Migration 0064: the words of the passports, each signed, and who may read each one.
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

async function newTerm(): Promise<{ id: string; name: string }> {
  const name = `2710-${++n}`
  const [t] = await db.sql<{ id: string }>(`insert into public.terms (name, theme) values ($1, 'mitologias') returning id`, [name])
  return { id: t.id, name }
}
async function person(termId: string, record: { committee?: string; lead?: boolean; extra?: string[]; extraLeads?: string[] } = {}, joined: string | null = null): Promise<string> {
  const [u] = await db.sql<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [`w${++n}@carreapp.test`])
  await db.sql(`insert into public.passports (id, username, full_name) values ($1, $2, 'Persona')`, [u.id, `w.${n}`])
  if (joined) await db.sql(`update public.passports set joined_term = $2 where id = $1`, [u.id, joined])
  await db.sql(
    `insert into public.passport_records (passport_id, term_id, role, career, culture, committee, committee_lead, extra_committees, extra_leads)
     values ($1, $2, 'runner', 'Ingeniería de Sistemas', 'nordica', $3, $4, $5, $6)`,
    [u.id, termId, record.committee ?? null, record.lead ?? false, record.extra ?? [], record.extraLeads ?? []],
  )
  return u.id
}
const add = (termId: string, kind: string, committee: string | null, message = 'Hola', signature: string | null = null, coordi: string | null = null) =>
  db.sql(`insert into public.passport_words (term_id, kind, committee, message, signature, coordi_id) values ($1, $2, $3, $4, $5, $6)`, [termId, kind, committee, message, signature, coordi])
const kindsFor = async (user: string, termId: string) =>
  (await db.asUser(user).sql<{ kind: string; committee: string | null }>(`select kind, committee from public.passport_words where term_id = $1`, [termId])).map((r) => `${r.kind}:${r.committee ?? ''}`).sort()

describe('who reads each text', () => {
  it('the coordis are read by everybody but the coordis themselves (0081); each other text only by who it is written to', async () => {
    const t = await newTerm()
    const member = await person(t.id, { committee: 'caos' })
    const lead = await person(t.id, { committee: 'caos', lead: true })
    const extraLead = await person(t.id, { committee: 'meraki', extra: ['caos'], extraLeads: ['caos'] })
    const welcoming = await person(t.id, { committee: 'meraki', extra: ['bienvenida'] })
    const other = await person(t.id, { committee: 'bienvenida' })
    const neo = await person(t.id, {}, t.name)
    await add(t.id, 'coordis', null)
    await add(t.id, 'committee', 'caos')
    await add(t.id, 'to_lead', 'caos')
    await add(t.id, 'to_neos', 'bienvenida') // the app no longer writes it (0078); the database still takes it
    await add(t.id, 'from_neos', 'bienvenida', 'Hola', null, welcoming)
    const caos = ['committee:caos', 'coordis:'] // the letter of a committee is read by its people only (0078)
    expect(await kindsFor(member, t.id)).toEqual(caos)
    expect(await kindsFor(lead, t.id)).toEqual(['committee:caos', 'to_lead:caos'])
    expect(await kindsFor(extraLead, t.id)).toEqual(['committee:caos', 'to_lead:caos'])
    expect(await kindsFor(welcoming, t.id)).toEqual(['coordis:', 'from_neos:bienvenida']) // what the new inductors wrote to them
    expect(await kindsFor(other, t.id)).toEqual(['coordis:']) // another member of the same committee does not read it
    expect(await kindsFor(neo, t.id)).toEqual(['coordis:', 'to_neos:bienvenida'])
    await expect(add(t.id, 'from_neos', 'bienvenida')).rejects.toThrow() // a letter of the new inductors names who receives it
    expect((await kindsFor(await getAdmin(db), t.id)).length).toBe(5)
    expect((await db.asAnon().sql(`select * from public.passport_words`).catch(() => [])).length).toBe(0)
  })
})

describe('what can be written', () => {
  it('only the coordinator writes, edits or removes', async () => {
    const t = await newTerm()
    const admin = await getAdmin(db)
    const someone = await person(t.id, { committee: 'caos', lead: true })
    expect(await db.asUser(admin).affected(`insert into public.passport_words (term_id, kind, committee, message) values ($1, 'committee', 'caos', 'Somos fuego')`, [t.id])).toBe(1)
    await expect(db.asUser(someone).sql(`insert into public.passport_words (term_id, kind, committee, message) values ($1, 'to_lead', 'caos', 'x')`, [t.id])).rejects.toThrow()
    expect(await db.asUser(someone).affected(`update public.passport_words set message = 'x'`)).toBe(0)
    expect(await db.asUser(someone).affected(`delete from public.passport_words`)).toBe(0)
  })
  it('one text of each kind per induction and committee, with a committee exactly when it has one', async () => {
    const t = await newTerm()
    await add(t.id, 'coordis', null)
    await expect(add(t.id, 'coordis', null)).rejects.toThrow()
    await add(t.id, 'committee', 'caos')
    await expect(add(t.id, 'committee', 'caos')).rejects.toThrow()
    await expect(add(t.id, 'coordis', 'caos')).rejects.toThrow()
    await expect(add(t.id, 'to_lead', null)).rejects.toThrow()
    await expect(add(t.id, 'to_neos', 'caos')).rejects.toThrow() // the new inductors write to Bienvenida only
    await expect(add(t.id, 'to_lead', 'meraki', 'm'.repeat(3001))).rejects.toThrow() // 700 until 0075
    await expect(add(t.id, 'to_lead', 'meraki', '   ')).rejects.toThrow()
  })
  it('takes a drawn stroke or a PNG as signature, and nothing else', async () => {
    const t = await newTerm()
    await add(t.id, 'coordis', null, 'Hola', 'M10 20 L30 40 M5 5 L5 5')
    await add(t.id, 'committee', 'caos', 'Hola', 'data:image/png;base64,iVBORw0KGgo=')
    for (const bad of ['<script>', 'M1 1"/><image href=x>', 'https://example.com/firma.png', 'data:image/svg+xml;base64,AAAA']) {
      await expect(add(t.id, 'to_lead', 'meraki', 'Hola', bad), bad).rejects.toThrow()
    }
  })
  it('go away with their induction', async () => {
    const t = await newTerm()
    await add(t.id, 'coordis', null)
    await db.sql(`delete from public.terms where id = $1`, [t.id])
    expect((await db.sql(`select 1 from public.passport_words where term_id = $1`, [t.id])).length).toBe(0)
  })
})

describe('what was already written', () => {
  it('is copied by the migration', async () => {
    const fresh = await createDb()
    const [t] = await fresh.sql<{ id: string }>(`insert into public.terms (name, theme, welcome) values ('2700', 'mitologias', 'Bienvenidos') returning id`)
    await fresh.sql(`insert into public.term_committees (term_id, committee, message) values ($1, 'caos', 'Fuego')`, [t.id])
    // the copying statements of the migration, run over words written before it
    const copies = fs.readFileSync(path.join(MIGRATIONS_DIR, '0064_palabras_con_firma.sql'), 'utf8').match(/^insert into public\.passport_words[\s\S]*?;/gm)!
    expect(copies).toHaveLength(2)
    for (const copy of copies) await fresh.sql(copy)
    const rows = await fresh.sql<{ kind: string; committee: string | null; message: string }>(`select kind, committee, message from public.passport_words where term_id = $1 order by kind`, [t.id])
    expect(rows).toEqual([{ kind: 'committee', committee: 'caos', message: 'Fuego' }, { kind: 'coordis', committee: null, message: 'Bienvenidos' }])
    await fresh.close()
  })
})
