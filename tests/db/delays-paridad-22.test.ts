// check_delays() (SQL, pg_cron every 30 s -> push) and lateTeams() (client, banners + sound) are the SAME rule written twice (CLAUDE.md: «keep both in sync»).
// With the ring of the real day (11 bases, 22 groups, 121 cruces, legs with their own time, rotation notices) this fuzzes random states of the race and
// demands that both name exactly the same (cruce, group) pairs. Every time is x min + 30 s so no case sits on the 10-minute boundary.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { lateTeams, type RotationTimes, type TimedMatch } from '../../src/lib/delays'
import { legKey } from '../../src/lib/travel'
import { ringSchedule } from '../../src/lib/rotation'
import { createDb, type TestDb } from './harness'
import { seedCarrera, type CarreraSeed } from './seed'

let db: TestDb
let c: CarreraSeed

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

beforeAll(async () => {
  db = await createDb()
  await db.sql(`insert into public.push_config (id, url, secret) values (1, 'https://carreapp.test/api/push', 'secret')`)
  c = await seedCarrera(db, { teams: 22, bases: 11, runnersPerTeam: 2, maxTravelMinutes: 10 })
  const planned = ringSchedule(c.bases.map((b, i) => ({ baseId: b.id, clockwise: c.teams[2 * i].id, counter: c.teams[2 * i + 1].id })), 11)
  await db.sql(
    `insert into public.matches (event_id, base_id, round_number, team_a, team_b)
     select $1, x.base_id, x.round_number, x.team_a, x.team_b from jsonb_to_recordset($2::jsonb) as x(base_id uuid, round_number int, team_a uuid, team_b uuid)`,
    [c.eventId, JSON.stringify(planned)],
  )
  await db.asUser(c.admin).sql(`select public.event_action($1, 'enable')`, [c.eventId])
  await db.asUser(c.admin).sql(`select public.event_action($1, 'start')`, [c.eventId])
}, 240_000)
afterAll(async () => {
  await db.close()
})

describe('check_delays() and lateTeams() with the 22-group ring', () => {
  it('name the same groups in 40 random states of the race (own leg times, rotation notices, partial arrivals)', async () => {
    const random = rng(4411)
    const matches = await db.sql<{ id: string; round_number: number; base_id: string }>(`select id, round_number, base_id from public.matches where event_id = $1`, [c.eventId])
    let totalLate = 0
    let statesWithLate = 0

    for (let iter = 0; iter < 40; iter++) {
      await db.sql(`delete from public.round_rotations where event_id = $1`, [c.eventId])
      await db.sql(`delete from public.base_travel_times where event_id = $1`, [c.eventId])
      const current = 2 + Math.floor(random() * 9) // the round about to be played / being played: 2..10
      const ago = (minutes: number) => `now() - interval '${minutes * 60 + 30} seconds'` // x min + 30 s

      // legs with their own time (some), the rest fall back to max_travel_minutes = 10
      const legs: { from: string; to: string; minutes: number }[] = []
      for (let i = 0; i < 11; i++) {
        for (const d of [1, 10]) if (random() < 0.4) legs.push({ from: c.bases[i].id, to: c.bases[(i + d) % 11].id, minutes: 4 + Math.floor(random() * 10) })
      }
      for (const l of legs) await db.sql(`insert into public.base_travel_times (event_id, from_base_id, to_base_id, minutes) values ($1, $2, $3, $4)`, [c.eventId, l.from, l.to, l.minutes])

      // earlier rounds are finished a while ago; the current round is a mix of finished / arrived / still walking
      const finishedAgo = new Map<number, number>()
      for (let r = 1; r < current; r++) finishedAgo.set(r, (current - r) * 3 + Math.floor(random() * 14))
      for (const m of matches) {
        if (m.round_number < current) {
          await db.sql(`update public.matches set status = 'finished', arrived_at = ${ago(finishedAgo.get(m.round_number)! + 2)}, finished_at = ${ago(finishedAgo.get(m.round_number)! + Math.floor(random() * 3))} where id = $1`, [m.id])
        } else if (m.round_number === current) {
          const roll = random()
          if (roll < 0.35) await db.sql(`update public.matches set status = 'finished', arrived_at = ${ago(25)}, finished_at = ${ago(20)} where id = $1`, [m.id])
          else if (roll < 0.55) await db.sql(`update public.matches set status = 'in_progress', arrived_at = ${ago(1)}, finished_at = null where id = $1`, [m.id])
          else await db.sql(`update public.matches set status = 'pending', arrived_at = null, finished_at = null where id = $1`, [m.id])
        } else {
          const arrived = random() < 0.15
          await db.sql(`update public.matches set status = '${arrived ? 'in_progress' : 'pending'}', arrived_at = ${arrived ? ago(1) : 'null'}, finished_at = null where id = $1`, [m.id])
        }
      }
      // the previous round may have a rotation notice, created some minutes after it ended or a little ago
      if (current > 1 && random() < 0.6) {
        const r = current - 1
        await db.sql(`insert into public.round_rotations (event_id, round_number, created_at) values ($1, $2, ${ago(Math.floor(random() * 10))})`, [c.eventId, r])
      }
      if (current > 2 && random() < 0.3) await db.sql(`insert into public.round_rotations (event_id, round_number, created_at) values ($1, $2, ${ago(15)})`, [c.eventId, current - 2])

      const rows = await db.sql<TimedMatch>(
        `select id, round_number, base_id, team_a, team_b, status, to_json(arrived_at)#>>'{}' as arrived_at, to_json(finished_at)#>>'{}' as finished_at from public.matches where event_id = $1`,
        [c.eventId],
      )
      const travel = new Map(legs.map((l) => [legKey(l.from, l.to), l.minutes]))
      const rotations: RotationTimes = new Map(
        (await db.sql<{ round_number: number; at: string }>(`select round_number, to_json(created_at)#>>'{}' as at from public.round_rotations where event_id = $1`, [c.eventId])).map((r) => [r.round_number, new Date(r.at).getTime()]),
      )
      const client = lateTeams(rows, 10, Date.now(), travel, rotations)
      const clientTags = new Set(client.map((l) => `late-${l.matchId}-${l.teamId}`))

      await db.clearHttpCalls()
      await db.sql(`delete from public.delay_reminders`) // every state is judged on its own: the cap (0070) is tested elsewhere
      await db.sql(`select public.check_delays()`)
      const sql = (await db.httpCalls()).flatMap((call) => call.body.notifications)
      const sqlTags = new Set(sql.map((n) => n.tag))
      expect(sql.length, 'a tag is sent once per run').toBe(sqlTags.size)
      expect([...sqlTags].sort(), `state ${iter} (round ${current}): SQL and client disagree`).toEqual([...clientTags].sort())
      totalLate += clientTags.size
      if (clientTags.size) statesWithLate++
    }
    // the fuzz must actually exercise late groups, not just empty sets
    expect(statesWithLate).toBeGreaterThan(10)
    expect(totalLate).toBeGreaterThan(100)
  })
})
