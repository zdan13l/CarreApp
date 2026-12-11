// Migration 0069: the coordinator's notice centre — a notice to ALL the bases, ALL the groups, one base or one group, with «Entendido» from the phones.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createDb, type PushItem, type TestDb } from './harness'
import { activate, getAdmin, insertMatch, seedCarrera } from './seed'

let db: TestDb
beforeAll(async () => {
  db = await createDb()
  await db.sql(`insert into public.push_config (id, url, secret) values (1, 'https://carreapp.test/api/push', 's3cr3t')`)
})
afterAll(async () => {
  await db.close()
})
beforeEach(async () => {
  await db.clearHttpCalls()
  await db.sql(`update public.events set is_active = false`)
})

const items = async (): Promise<PushItem[]> => (await db.httpCalls()).flatMap((call) => call.body.notifications)

async function carrera() {
  const c = await seedCarrera(db, { teams: 4, bases: 2 })
  const m = await insertMatch(db, c, 1, c.bases[0].id, c.teams[0].id, c.teams[1].id)
  await activate(db, c)
  const admin = await getAdmin(db)
  return { c, m, admin }
}
const send = (admin: string, sql: string, params: unknown[]) => db.asUser(admin).sql<{ id: string }>(`insert into public.alerts ${sql} returning id`, params)

describe('notice centre (0069)', () => {
  it('a notice to all the bases rings every inductor of the carrera and counts them', async () => {
    const { c, admin } = await carrera()
    const [a] = await send(admin, `(event_id, message, audience, target) values ($1, 'Receso 5 min', 'all_bases', 'base')`, [c.eventId])
    const sent = await items()
    expect(sent).toHaveLength(1)
    expect(new Set(sent[0].user_ids)).toEqual(new Set(c.bases.flatMap((b) => [b.staff])))
    expect(sent[0].title).toBe('Aviso del coordi')
    const [row] = await db.sql<{ recipients: number }>(`select recipients from public.alerts where id = $1`, [a.id])
    expect(row.recipients).toBe(c.bases.length)
  })

  it('a notice to all the groups rings every runner of every group', async () => {
    const { c, admin } = await carrera()
    await send(admin, `(event_id, message, audience) values ($1, 'Vamos todos', 'all_teams')`, [c.eventId])
    const sent = await items()
    expect(new Set(sent[0].user_ids)).toEqual(new Set(c.teams.flatMap((t) => t.runners)))
    expect(sent[0].title).toBe('Aviso del coordi') // not the «apúrense» of a delay
  })

  it('a notice to one group or one base reaches only them', async () => {
    const { c, admin } = await carrera()
    await send(admin, `(event_id, message, audience, team_id) values ($1, 'Solo tú', 'team', $2)`, [c.eventId, c.teams[3].id])
    expect(new Set((await items())[0].user_ids)).toEqual(new Set(c.teams[3].runners))
    await db.clearHttpCalls()
    await send(admin, `(event_id, message, audience, base_id, target) values ($1, 'Solo tu base', 'base', $2, 'base')`, [c.eventId, c.bases[1].id])
    expect(new Set((await items())[0].user_ids)).toEqual(new Set([c.bases[1].staff]))
  })

  it('the shape is checked: no match needs a recipient, a group or base of ANOTHER carrera is refused', async () => {
    const { c, admin } = await carrera()
    await expect(send(admin, `(event_id, message, audience) values ($1, 'x', 'team')`, [c.eventId])).rejects.toThrow()
    await expect(send(admin, `(event_id, message, audience, target) values ($1, 'x', 'all_bases', 'groups')`, [c.eventId])).rejects.toThrow()
    const other = await seedCarrera(db, { teams: 2, bases: 1 })
    await expect(send(admin, `(event_id, message, audience, team_id) values ($1, 'x', 'team', $2)`, [c.eventId, other.teams[0].id])).rejects.toThrow(/no es de esta carrera/)
    await expect(send(admin, `(event_id, message, audience, base_id, target) values ($1, 'x', 'base', $2, 'base')`, [c.eventId, other.bases[0].id])).rejects.toThrow(/no es de esta carrera/)
  })

  it('each person reads only the notices meant for them', async () => {
    const { c, admin } = await carrera()
    await send(admin, `(event_id, message, audience, target) values ($1, 'a las bases', 'all_bases', 'base')`, [c.eventId])
    await send(admin, `(event_id, message, audience) values ($1, 'a los grupos', 'all_teams')`, [c.eventId])
    await send(admin, `(event_id, message, audience, team_id) values ($1, 'al grupo 4', 'team', $2)`, [c.eventId, c.teams[3].id])
    await send(admin, `(event_id, message, audience, base_id, target) values ($1, 'a la base 2', 'base', $2, 'base')`, [c.eventId, c.bases[1].id])
    const read = async (who: string) => (await db.asUser(who).sql<{ message: string }>(`select message from public.alerts order by message`)).map((r) => r.message)
    expect(await read(c.teams[0].runners[0])).toEqual(['a los grupos'])
    expect(await read(c.teams[3].runners[0])).toEqual(['a los grupos', 'al grupo 4'])
    expect(await read(c.bases[0].staff)).toEqual(['a las bases'])
    expect(await read(c.bases[1].staff)).toEqual(['a la base 2', 'a las bases'])
    expect(await read(admin)).toHaveLength(4)
  })

  it('only the coordinator sends them: a base or a runner cannot broadcast', async () => {
    const { c } = await carrera()
    await expect(
      db.asUser(c.bases[0].staff).sql(`insert into public.alerts (event_id, message, audience, target) values ($1, 'x', 'all_bases', 'base')`, [c.eventId]),
    ).rejects.toThrow()
    await expect(
      db.asUser(c.teams[0].runners[0]).sql(`insert into public.alerts (event_id, message, audience) values ($1, 'x', 'all_teams')`, [c.eventId]),
    ).rejects.toThrow()
  })

  it('a base still alerts the groups of ITS match, as before', async () => {
    const { c, m } = await carrera()
    await db.asUser(c.bases[0].staff).sql(`insert into public.alerts (event_id, match_id, message) values ($1, $2, 'Apúrense')`, [c.eventId, m.id])
    const sent = await items()
    expect(sent[0].title).toBe('Aviso: ¡apúrense!')
    expect(new Set(sent[0].user_ids)).toEqual(new Set([...c.teams[0].runners, ...c.teams[1].runners]))
  })

  it('«Entendido»: a person confirms the notices they can read, once, and the coordinator sees who', async () => {
    const { c, admin } = await carrera()
    const [a] = await send(admin, `(event_id, message, audience, target) values ($1, 'Receso', 'all_bases', 'base')`, [c.eventId])
    const ack = (who: string) => db.asUser(who).sql(`insert into public.alert_acks (alert_id) values ($1)`, [a.id])
    await ack(c.bases[0].staff)
    await expect(ack(c.bases[0].staff)).rejects.toThrow() // once
    await expect(ack(c.teams[0].runners[0])).rejects.toThrow() // a runner cannot read a notice for the bases, so cannot confirm it
    await expect(
      db.asUser(c.bases[1].staff).sql(`insert into public.alert_acks (alert_id, user_id) values ($1, $2)`, [a.id, c.bases[0].staff]),
    ).rejects.toThrow() // nor in the name of someone else
    expect(await db.asUser(c.bases[1].staff).sql(`select 1 from public.alert_acks`)).toHaveLength(0) // you read only your own
    expect(await db.asUser(admin).sql(`select 1 from public.alert_acks where alert_id = $1`, [a.id])).toHaveLength(1)
  })

  it('deactivating the carrera clears the notices and their confirmations', async () => {
    const { c, admin } = await carrera()
    const [a] = await send(admin, `(event_id, message, audience, target) values ($1, 'Receso', 'all_bases', 'base')`, [c.eventId])
    await db.asUser(c.bases[0].staff).sql(`insert into public.alert_acks (alert_id) values ($1)`, [a.id])
    await db.sql(`update public.events set is_active = false where id = $1`, [c.eventId])
    expect(await db.sql(`select 1 from public.alerts where event_id = $1`, [c.eventId])).toHaveLength(0)
    expect(await db.sql(`select 1 from public.alert_acks`)).toHaveLength(0)
  })
})
