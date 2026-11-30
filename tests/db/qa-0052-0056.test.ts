// QA (extra cases for 0052-0056): edges the per-migration tests do not cover.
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
  const name = `qa.gen.${++n}`
  const id = await addUser(db, name, 'runner')
  await db.sql(`delete from public.profiles where id = $1`, [id])
  await db.sql(`insert into public.passports (id, username, full_name, generation) values ($1, $2, $2, $3)`, [id, name, generation])
  return id
}
const generationOf = async (id: string) => (await db.sql<{ generation: string | null }>(`select generation from public.passports where id = $1`, [id]))[0].generation

describe('QA 0054 rename_generation', () => {
  it('anon cannot call it and neither can a base inductor', async () => {
    await expect(db.asAnon().sql(`select public.rename_generation('peluches', 'Otros')`)).rejects.toThrow()
    const base = await addUser(db, 'qa.base.gen', 'base')
    await expect(db.asUser(base).sql(`select public.rename_generation('peluches', 'Otros')`)).rejects.toThrow(/Solo el coordi/)
  })

  it('null or blank name is refused with the friendly message', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`select public.rename_generation('peluches', null)`)).rejects.toThrow(/entre 3 y 20/)
    await expect(db.asUser(admin).sql(`select public.rename_generation('peluches', '    ')`)).rejects.toThrow(/entre 3 y 20/)
  })

  it('a name longer than 30 characters is refused and nothing changes', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`select public.rename_generation('peluches', 'Un nombre larguísimo que no cabe en treinta')`)).rejects.toThrow(/entre 3 y 20/)
    expect((await db.sql<{ name: string }>(`select name from public.generations where key = 'peluches'`))[0].name).toBe('Peluches')
  })

  it('renaming to a name that differs only by case from ANOTHER generation is refused', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`select public.rename_generation('barbies', 'PELUCHES')`)).rejects.toThrow(/Ya existe/)
  })

  it('a person who lists the generation twice ends with it renamed twice, never lost', async () => {
    const admin = await getAdmin(db)
    await db.sql(`insert into public.generations (key, name, term, sort_order) values ('dobles', 'Dobles', '2810', 60)`)
    const p = await person('Dobles')
    await db.sql(`update public.passports set generation = 'Dobles / Dobles' where id = $1`, [p]).catch(() => null)
    await db.asUser(admin).sql(`select public.rename_generation('dobles', 'Sencillas')`)
    expect(await generationOf(p)).toMatch(/^Sencillas( \/ Sencillas)?$/)
  })

  it('a name with «/», «,» or «+» is refused, with people or without (it would split the generation of everybody who has it)', async () => {
    const admin = await getAdmin(db)
    await db.sql(`insert into public.generations (key, name, term, sort_order) values ('slashy', 'Slashy', '2810', 61)`)
    for (const bad of ['Rojos / Azules', 'Rojos, Azules', 'Rojos + Azules', 'A/B/C']) {
      await expect(db.asUser(admin).sql(`select public.rename_generation('slashy', $1)`, [bad]), bad).rejects.toThrow(/no puede llevar/)
    }
    await expect(db.sql(`insert into public.generations (key, name, sort_order) values ('malo', 'Ma/lo', 62)`)).rejects.toThrow() // the catalog refuses it too
    expect((await db.sql<{ name: string }>(`select name from public.generations where key = 'slashy'`))[0].name).toBe('Slashy')
  })

  it('a rename is atomic: if a person row refuses the new name, the catalog keeps the old one', async () => {
    const admin = await getAdmin(db)
    await db.sql(`insert into public.generations (key, name, term, sort_order) values ('atomica', 'Atomica', '2810', 62)`)
    const p = await person('Atomica')
    let failed = false
    try {
      await db.asUser(admin).sql(`select public.rename_generation('atomica', 'Verdes / Moradas')`)
    } catch {
      failed = true
    }
    const [g] = await db.sql<{ name: string }>(`select name from public.generations where key in ('atomica', 'verdesmoradas') `)
    const mine = await generationOf(p)
    console.log(`[QA] atomic rename with slash: failed=${failed} catalog=${g.name} person=${mine}`)
    if (failed) {
      expect(g.name).toBe('Atomica')
      expect(mine).toBe('Atomica')
    }
  })
})

describe('QA 0055 insignias', () => {
  const insert = async (name: string) => {
    const admin = await getAdmin(db)
    const [g] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order) values ($1, 20) returning id`, [name])
    return (await db.sql<{ key: string; name: string }>(`select key, name from public.badges where group_id = $1`, [g.id]))[0]
  }

  it('a group called General does not take the key of the general insignia', async () => {
    const b = await insert('General')
    expect(b.key).not.toBe('general')
    expect(b.key).toMatch(/^general-[0-9a-f]{5}$/)
    expect((await db.sql(`select 1 from public.badges where key = 'general' and group_id is null`)).length).toBe(1)
  })

  it('a group whose name has no letters gets the key "grupo", and a second one gets a suffix', async () => {
    const a = await insert('¿?')
    const b = await insert('!!')
    expect(a.key).toBe('grupo')
    expect(b.key).toMatch(/^grupo-[0-9a-f]{5}$/)
  })

  it('a group name of 40 characters (the maximum) still makes a valid insignia key and name', async () => {
    const name = 'Ñandú ' + 'x'.repeat(34)
    expect(name.length).toBe(40)
    const b = await insert(name)
    expect(b.key).toMatch(/^[a-z0-9_-]{2,30}$/)
    expect(b.name).toBe(name)
  })

  it('a group name of 41 characters is refused by the group itself, not by the trigger', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`insert into public.career_groups (name) values ($1)`, ['y'.repeat(41)])).rejects.toThrow(/check|name/i)
  })

  it('runners, bases and anon cannot create groups (so nobody makes insignias by the back door)', async () => {
    const r = await addUser(db, 'qa.run.grp', 'runner')
    await expect(db.asUser(r).sql(`insert into public.career_groups (name) values ('Colado')`)).rejects.toThrow()
    await expect(db.asAnon().sql(`insert into public.career_groups (name) values ('Colado2')`)).rejects.toThrow()
  })

  it('a group with careers cannot be deleted (and its insignia stays)', async () => {
    const admin = await getAdmin(db)
    const [g] = await db.asUser(admin).sql<{ id: string }>(`insert into public.career_groups (name, sort_order) values ('Con carreras', 30) returning id`)
    await db.sql(`insert into public.careers (name, group_id) values ('Carrera de prueba QA', $1)`, [g.id])
    await expect(db.asUser(admin).sql(`delete from public.career_groups where id = $1`, [g.id])).rejects.toThrow()
    expect((await db.sql(`select 1 from public.badges where group_id = $1`, [g.id])).length).toBe(1)
  })

  it('the general insignia cannot be moved (key or group) nor deleted, so it cannot be deleted by the back door', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`update public.badges set key = 'general-2' where key = 'general'`)).rejects.toThrow(/no se mueve/)
    const [g] = await db.sql<{ id: string }>(`select id from public.career_groups where id not in (select group_id from public.badges where group_id is not null) limit 1`)
    if (g) await expect(db.asUser(admin).sql(`update public.badges set group_id = $1 where key = 'general'`, [g.id])).rejects.toThrow(/no se mueve/)
    await expect(db.asUser(admin).sql(`delete from public.badges where key = 'general'`)).rejects.toThrow(/no se borra/)
    expect((await db.sql(`select 1 from public.badges where key = 'general' and group_id is null`)).length).toBe(1)
    await db.asUser(admin).sql(`update public.badges set image_path = 'badges/ok.png' where key = 'general'`) // its picture can still change
  })
})

describe('QA 0052 / 0053 / 0056 columns', () => {
  it('a colour with a trailing newline or spaces is refused', async () => {
    const admin = await getAdmin(db)
    for (const bad of ['#aabbcc\n', ' #aabbcc', '#aabbcc ', '#AABBCCDD', '']) {
      await expect(db.asUser(admin).sql(`update public.committees set color = $1 where key = 'caos'`, [bad]), JSON.stringify(bad)).rejects.toThrow()
      await expect(db.asUser(admin).sql(`update public.career_groups set color = $1 where name = (select name from public.career_groups limit 1)`, [bad]), JSON.stringify(bad)).rejects.toThrow()
    }
  })

  it('uppercase and lowercase are both stored as written (the client lower-cases with hexOfColour)', async () => {
    const admin = await getAdmin(db)
    await db.asUser(admin).sql(`update public.committees set color = '#ABCDEF' where key = 'caos'`)
    expect((await db.sql<{ color: string }>(`select color from public.committees where key = 'caos'`))[0].color).toBe('#ABCDEF')
  })

  it('only the coordi sets the colour of a group, and null clears it', async () => {
    const admin = await getAdmin(db)
    const u = await addUser(db, 'qa.base.color', 'base')
    expect(await db.asUser(u).affected(`update public.career_groups set color = '#000000'`)).toBe(0)
    await db.asUser(admin).sql(`update public.career_groups set color = '#123456' where sort_order = (select min(sort_order) from public.career_groups)`)
    await db.asUser(admin).sql(`update public.career_groups set color = null`)
    expect((await db.sql(`select 1 from public.career_groups where color is not null`)).length).toBe(0)
  })

  it('logo_path accepts only committees/..., up to 200 characters', async () => {
    const admin = await getAdmin(db)
    await expect(db.asUser(admin).sql(`update public.committees set logo_path = 'badges/x.png' where key = 'caos'`)).rejects.toThrow()
    await expect(db.asUser(admin).sql(`update public.committees set logo_path = $1 where key = 'caos'`, ['committees/' + 'a'.repeat(190)])).rejects.toThrow()
    await db.asUser(admin).sql(`update public.committees set logo_path = $1 where key = 'caos'`, ['committees/' + 'a'.repeat(189)])
  })

  it('logo_path with ".." is refused', async () => {
    const admin = await getAdmin(db)
    for (const bad of ['committees/../profiles/x.png', 'committees/a..b.png']) {
      await expect(db.asUser(admin).sql(`update public.committees set logo_path = $1 where key = 'caos'`, [bad]), bad).rejects.toThrow()
    }
    await db.asUser(admin).sql(`update public.committees set logo_path = 'committees/caos-1.png' where key = 'caos'`) // a clean one is fine
  })

  it('a non-admin cannot change the logo of a committee, even with a passport login (member)', async () => {
    const id = await person(null)
    expect(await db.asUser(id).affected(`update public.committees set logo_path = 'committees/x.png' where key = 'caos'`)).toBe(0)
  })
})
