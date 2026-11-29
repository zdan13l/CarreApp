// Migration 0055: one insignia per group of careers, plus the general one.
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

type Badge = { key: string; name: string; group_id: string | null; sort_order: number }
const badges = () => db.sql<Badge>(`select key, name, group_id, sort_order from public.badges order by sort_order, name`)
const badgeOf = async (groupId: string) => (await db.sql<Badge>(`select key, name, group_id, sort_order from public.badges where group_id = $1`, [groupId]))

describe('one insignia per group, plus the general one (0055)', () => {
  it('the general insignia exists, belongs to no group, and every group has exactly one insignia', async () => {
    const all = await badges()
    const general = all.filter((b) => b.key === 'general')
    expect(general).toHaveLength(1)
    expect(general[0].group_id).toBeNull()
    const groups = await db.sql<{ id: string }>(`select id from public.career_groups`)
    expect(groups.length).toBeGreaterThanOrEqual(5)
    for (const g of groups) expect(await badgeOf(g.id), g.id).toHaveLength(1)
    expect(all.length).toBe(groups.length + 1) // the groups' insignias and the general one: nothing else
  })

  it('a new group brings its insignia with its name, and a name that gives the same key gets another one', async () => {
    const admin = await getAdmin(db)
    const [g] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order) values ('Arquitectura y Diseño', 9) returning id`)
    const [b] = await badgeOf(g.id)
    expect(b).toMatchObject({ key: 'arquitectura-y-diseno', name: 'Arquitectura y Diseño', sort_order: 9 })
    const [g2] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order) values ('Arquitectura y diseño!', 10) returning id`)
    const [b2] = await badgeOf(g2.id)
    expect(b2.key).not.toBe(b.key)
    expect(b2.key).toMatch(/^arquitectura-y-diseno|^arquitectura-y-dise/)
    expect(b2.key).toMatch(/^[a-z0-9_-]{2,30}$/)
  })

  it('renaming the group renames its insignia, and the key stays', async () => {
    const admin = await getAdmin(db)
    const [g] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order) values ('Salud', 11) returning id`)
    const key = (await badgeOf(g.id))[0].key
    await db.asUser(admin).sql(`update public.career_groups set name = 'Ciencias de la Salud' where id = $1`, [g.id])
    expect((await badgeOf(g.id))[0]).toMatchObject({ key, name: 'Ciencias de la Salud' })
  })

  it('deleting a group takes its insignia away, and the general one cannot be deleted', async () => {
    const admin = await getAdmin(db)
    const [g] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order) values ('Temporal', 12) returning id`)
    expect(await badgeOf(g.id)).toHaveLength(1)
    await db.asUser(admin).sql(`delete from public.career_groups where id = $1`, [g.id])
    expect(await badgeOf(g.id)).toHaveLength(0)
    expect((await badges()).some((b) => b.name === 'Temporal')).toBe(false)
    await expect(db.asUser(admin).sql(`delete from public.badges where key = 'general'`)).rejects.toThrow(/general no se borra/)
  })

  it('a group cannot have two insignias', async () => {
    const admin = await getAdmin(db)
    const [g] = await db.sql<{ id: string }>(`select id from public.career_groups order by sort_order limit 1`)
    await expect(db.asUser(admin).sql(`insert into public.badges (key, name, group_id) values ('otra-insignia', 'Otra', $1)`, [g.id])).rejects.toThrow(/unique|duplicate/i)
  })

  it('only the coordi changes the picture of an insignia', async () => {
    const admin = await getAdmin(db)
    await db.asUser(admin).sql(`update public.badges set image_path = 'badges/x.png' where key = 'general'`)
    expect((await db.sql<{ image_path: string }>(`select image_path from public.badges where key = 'general'`))[0].image_path).toBe('badges/x.png')
    const user = await addUser(db, 'corredor.insignia', 'runner')
    expect(await db.asUser(user).affected(`update public.badges set image_path = null where key = 'general'`)).toBe(0)
  })
})
