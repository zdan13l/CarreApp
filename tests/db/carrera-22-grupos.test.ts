// The target scenario of the real day: ONE Carrera with 11 bases (an odd ring) and 22 groups, two per base, 44 runners and 11 inductors.
//   npx vitest run tests/db/carrera-22-grupos.test.ts
//
// Against the REAL migrations (PGlite): the schedule written by lib/rotation (what /admin/.../cruces does), start (0068), every one of the 11
// rounds played with the real rules (arrival first, minijuego -> pregunta -> barra, two rest rounds where only the question is played, an item
// voided, a score corrected, a group that never shows up, a base that falls behind, a cancelled cruce), the rotation notices and their acks (0029),
// the coordinator's notice centre (0069) with everybody at once, check_delays() against lateTeams() with 22 groups walking, GPS of the 22
// designated runners fed into the Radar and its ring, privacy and escalation attempts, and then Terminar -> Finalizar -> Reabrir -> Reiniciar.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { closureReport } from '../../src/lib/closure'
import { lateTeams, type RotationTimes, type TimedMatch } from '../../src/lib/delays'
import { airportCode, flightCodes } from '../../src/lib/flight'
import { audienceLabel, noticeStatus, pendingNotices, statusText, type NoticeRow } from '../../src/lib/notices'
import { radarBases, radarTeams } from '../../src/lib/radar'
import { ringLayout } from '../../src/lib/radarRing'
import { itemsOf } from '../../src/lib/rest'
import { ringProblem, ringSchedule, type Start } from '../../src/lib/rotation'
import type { ScoreItem } from '../../src/types'
import { createDb, type PushItem, type TestDb } from './harness'
import { seedCarrera, type CarreraSeed } from './seed'

const N_BASES = 11
const N_TEAMS = 22
const REST_ROUNDS = [4, 9]

let db: TestDb
let c: CarreraSeed
let admin: ReturnType<TestDb['asUser']>
let matches: { id: string; round: number; baseId: string; teamA: string; teamB: string }[] = []
const timings: string[] = []
const log: string[] = []
const say = (line: string) => log.push(line)
const time = async <T>(label: string, run: () => Promise<T>): Promise<T> => {
  const t0 = performance.now()
  const out = await run()
  timings.push(`${label}: ${Math.round(performance.now() - t0)} ms`)
  return out
}

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const random = rng(2201)

const expected = new Map<string, number>()
let correctedItems = 0
let voidedItems = 0
let scoreRows = 0

const teamName = (id: string) => c.teams.find((t) => t.id === id)!.name
const baseIndex = (id: string) => c.bases.findIndex((b) => b.id === id)
const ofRound = (r: number) => matches.filter((m) => m.round === r)
const isRest = (r: number) => REST_ROUNDS.includes(r)
const phaseOf = async () => (await db.sql<{ phase: string }>(`select phase from public.events where id = $1`, [c.eventId]))[0].phase
const action = (a: string) => admin.sql(`select public.event_action($1, $2)`, [c.eventId, a])
const sentItems = async (): Promise<PushItem[]> => (await db.httpCalls()).flatMap((call) => call.body.notifications)

type M = (typeof matches)[number]
async function timedMatches(): Promise<TimedMatch[]> {
  return db.sql<TimedMatch>(
    `select id, round_number, base_id, team_a, team_b, status,
            to_json(arrived_at)#>>'{}' as arrived_at, to_json(finished_at)#>>'{}' as finished_at
       from public.matches where event_id = $1`,
    [c.eventId],
  )
}

/** The base confirms the arrival and scores the items of its cruce the way the screen does (minijuego, pregunta, barra; only the question in a rest round). */
async function playBase(m: M, opts: { voidItem?: ScoreItem } = {}) {
  const as = db.asUser(c.bases[baseIndex(m.baseId)].staff)
  await as.sql(`select public.confirm_arrival($1)`, [m.id])
  for (const item of itemsOf(isRest(m.round))) {
    scoreRows++
    if (opts.voidItem === item) {
      await admin.sql(`insert into public.match_scores (match_id, item, winner_team_id, voided) values ($1, $2, null, true)`, [m.id, item])
      voidedItems++
      continue
    }
    const winner = random() < 0.5 ? m.teamA : m.teamB
    await as.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, $2, $3)`, [m.id, item, winner])
    expected.set(winner, (expected.get(winner) ?? 0) + 1)
  }
}

const statusOf = async (id: string) => (await db.sql<{ status: string; done: boolean }>(`select status, finished_at is not null as done from public.matches where id = $1`, [id]))[0]

async function expectRoundFinished(r: number) {
  for (const m of ofRound(r)) expect(await statusOf(m.id), `round ${r} ${teamName(m.teamA)} vs ${teamName(m.teamB)}`).toEqual({ status: 'finished', done: true })
}

/** The coordinator announces the rotation of a round and every base says «ya los dejé ir». */
async function rotate(r: number) {
  const [{ id }] = await db.sql<{ id: string }>(
    `insert into public.round_rotations (event_id, round_number) values ($1, $2) on conflict (event_id, round_number) do update set round_number = excluded.round_number returning id`,
    [c.eventId, r],
  )
  for (const b of c.bases) await db.asUser(b.staff).sql(`insert into public.rotation_acks (rotation_id, base_id) values ($1, $2)`, [id, b.id])
  expect(await admin.sql(`select 1 from public.rotation_acks where rotation_id = $1`, [id])).toHaveLength(N_BASES)
}

beforeAll(async () => {
  db = await createDb()
  await db.sql(`insert into public.push_config (id, url, secret) values (1, 'https://carreapp.test/api/push', 'secret')`)
  c = await time('seedCarrera 22 grupos / 11 bases / 44 corredores', () => seedCarrera(db, { teams: N_TEAMS, bases: N_BASES, runnersPerTeam: 2, maxTravelMinutes: 10 }))
  admin = db.asUser(c.admin)
  for (const t of c.teams) expected.set(t.id, 0)
}, 240_000)
afterAll(async () => {
  console.info(`\n──────── CARRERA DE 22 GRUPOS / 11 BASES ────────\n${log.join('\n')}\n\nTiempos:\n  ${timings.join('\n  ')}\n`)
  await db.close()
})

describe('the circle for 11 bases and 22 groups', () => {
  const starts = (): Start[] => c.bases.map((b, i) => ({ baseId: b.id, clockwise: c.teams[2 * i].id, counter: c.teams[2 * i + 1].id }))

  it('lib/rotation accepts it and writes 11 rounds x 11 cruces with no repeated pair', () => {
    expect(ringProblem(N_TEAMS, N_BASES)).toBeNull()
    const planned = ringSchedule(starts(), N_BASES)
    expect(planned).toHaveLength(121)
    expect(new Set(planned.map((p) => [p.team_a, p.team_b].sort().join('|'))).size).toBe(121)
    for (let r = 1; r <= N_BASES; r++) {
      const round = planned.filter((p) => p.round_number === r)
      expect(new Set(round.flatMap((p) => [p.team_a, p.team_b])).size).toBe(22) // everybody plays
      expect(new Set(round.map((p) => p.base_id)).size).toBe(11) // every base hosts one
    }
    // a group meets 11 of the 21 others in the lap (it never meets the groups that go the same way)
    for (const t of c.teams) expect(new Set(planned.filter((p) => p.team_a === t.id || p.team_b === t.id).map((p) => p.base_id)).size).toBe(11)
  })

  it('the carrera is complete (event_problems empty) and is enabled; enabled does not let a base act yet', async () => {
    const [{ p }] = await db.sql<{ p: string[] }>(`select public.event_problems($1) as p`, [c.eventId])
    expect(p).toEqual([])
    await action('enable')
    expect(await phaseOf()).toBe('enabled')
    await expect(action('start')).rejects.toThrow(/Arma los cruces antes de iniciar/) // 0068
  })

  it('the coordinator writes the schedule (one bulk insert, RLS applies) and the database re-checks every rule', async () => {
    const planned = ringSchedule(starts(), N_BASES)
    await time('insert 121 cruces como coordinador', () =>
      admin.sql(
        `insert into public.matches (event_id, base_id, round_number, team_a, team_b)
         select $1, x.base_id, x.round_number, x.team_a, x.team_b
           from jsonb_to_recordset($2::jsonb) as x(base_id uuid, round_number int, team_a uuid, team_b uuid)`,
        [c.eventId, JSON.stringify(planned)],
      ),
    )
    const rows = await db.sql<{ id: string; round_number: number; base_id: string; team_a: string; team_b: string }>(`select id, round_number, base_id, team_a, team_b from public.matches where event_id = $1 order by round_number, base_id`, [c.eventId])
    expect(rows).toHaveLength(121)
    matches = rows.map((r) => ({ id: r.id, round: r.round_number, baseId: r.base_id, teamA: r.team_a, teamB: r.team_b }))
    say(`Cronograma: ${matches.length} cruces en 11 rondas (anillo de 11 bases, 2 grupos por base). Rondas de descanso: ${REST_ROUNDS.join(' y ')}.`)
  })

  it('the database refuses a repeated pair, a group twice in a round, a base twice in a round and foreign groups', async () => {
    const insert = (round: number, base: string, a: string, b: string) =>
      admin.sql(`insert into public.matches (event_id, base_id, round_number, team_a, team_b) values ($1, $2, $3, $4, $5)`, [c.eventId, base, round, a, b])
    // a pair that already met (round 3) cannot meet again in a new round 12
    const met = matches.find((m) => m.round === 3)!
    await expect(insert(12, c.bases[0].id, met.teamA, met.teamB)).rejects.toThrow()
    // a base twice in the same round
    await expect(insert(1, ofRound(1)[0].baseId, c.teams[20].id, c.teams[21].id)).rejects.toThrow()
    // a group twice in the same round: H0 and H1 never meet, so round 12 at base 1 is fine and the second use of Grupo 1 in round 12 is not
    await insert(12, c.bases[0].id, c.teams[0].id, c.teams[2].id)
    await expect(insert(12, c.bases[1].id, c.teams[0].id, c.teams[4].id)).rejects.toThrow(/dos bases durante la misma ronda/)
    // a group of ANOTHER carrera
    const other = await seedCarrera(db, { teams: 2, bases: 1 })
    await expect(insert(12, c.bases[2].id, c.teams[6].id, other.teams[0].id)).rejects.toThrow(/misma Carrera/)
    await db.sql(`delete from public.matches where event_id = $1 and round_number = 12`, [c.eventId])
    expect(await db.sql(`select 1 from public.matches where event_id = $1`, [c.eventId])).toHaveLength(121)
  })

  it('the SQL view of the schedule agrees: each group plays once per round, each base hosts once per round', async () => {
    const perTeam = await db.sql<{ n: string }>(
      `select count(*)::text as n from (select team, round_number from (select team_a as team, round_number from public.matches where event_id = $1 union all select team_b, round_number from public.matches where event_id = $1) x group by team, round_number having count(*) > 1) y`,
      [c.eventId],
    )
    expect(perTeam[0].n).toBe('0')
    const perBase = await db.sql<{ n: string }>(`select count(*)::text as n from (select base_id, round_number from public.matches where event_id = $1 group by 1, 2 having count(*) > 1) y`, [c.eventId])
    expect(perBase[0].n).toBe('0')
  })

  it('the coordinator marks two rest rounds before starting; a base cannot act while the carrera is only enabled', async () => {
    await admin.sql(`update public.events set rest_rounds = $2 where id = $1`, [c.eventId, REST_ROUNDS])
    await expect(db.asUser(c.bases[0].staff).sql(`select public.confirm_arrival($1)`, [ofRound(1)[0].id])).rejects.toThrow()
    await action('start')
    expect(await phaseOf()).toBe('started')
  })
})

describe('the 11 rounds', () => {
  it('round 1: every base confirms and scores its cruce', async () => {
    await time('ronda 1 (11 cruces)', async () => {
      for (const m of ofRound(1)) await playBase(m)
    })
    await expectRoundFinished(1)
    await rotate(1)
  })

  it('a double tap on «send» cannot double-count: the second insert of the same item is refused, even two at once', async () => {
    const m = ofRound(1)[0]
    const as = db.asUser(c.bases[baseIndex(m.baseId)].staff)
    await expect(as.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'barra', $2)`, [m.id, m.teamA])).rejects.toThrow(/duplicate key/)
    const results = await Promise.allSettled([
      admin.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'barra', $2)`, [m.id, m.teamA]),
      admin.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'barra', $2)`, [m.id, m.teamB]),
    ])
    expect(results.every((r) => r.status === 'rejected')).toBe(true)
    expect(await db.sql(`select 1 from public.match_scores where match_id = $1`, [m.id])).toHaveLength(3)
  })

  it('round 2: the coordinator voids the minigame of one cruce (nobody had time)', async () => {
    const [first, ...rest] = ofRound(2)
    await playBase(first, { voidItem: 'minijuego' })
    for (const m of rest) await playBase(m)
    await expectRoundFinished(2)
    say(`Ronda 2: ${c.bases[baseIndex(first.baseId)].name} — minijuego invalidado.`)
    await rotate(2)
  })

  it('round 3, then the coordinator corrects a score a base already sent (a base cannot)', async () => {
    for (const m of ofRound(3)) await playBase(m)
    await expectRoundFinished(3)
    const m = ofRound(3)[1]
    const [row] = await db.sql<{ winner_team_id: string }>(`select winner_team_id from public.match_scores where match_id = $1 and item = 'barra'`, [m.id])
    const other = row.winner_team_id === m.teamA ? m.teamB : m.teamA
    expect(await db.asUser(c.bases[baseIndex(m.baseId)].staff).affected(`update public.match_scores set winner_team_id = $2 where match_id = $1 and item = 'barra'`, [m.id, other])).toBe(0)
    expect(await admin.affected(`update public.match_scores set winner_team_id = $2 where match_id = $1 and item = 'barra'`, [m.id, other])).toBe(1)
    expected.set(row.winner_team_id, expected.get(row.winner_team_id)! - 1)
    expected.set(other, (expected.get(other) ?? 0) + 1)
    correctedItems++
    await rotate(3)
  })

  it('round 4 is a REST round: only the question, the barra and the minigame are refused even to the coordinator; one point finishes the cruce', async () => {
    const m = ofRound(4)[0]
    const as = db.asUser(c.bases[baseIndex(m.baseId)].staff)
    await as.sql(`select public.confirm_arrival($1)`, [m.id])
    await expect(as.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'barra', $2)`, [m.id, m.teamA])).rejects.toThrow(/solo se juega la pregunta/)
    await expect(admin.sql(`insert into public.match_scores (match_id, item, winner_team_id, voided) values ($1, 'minijuego', null, true)`, [m.id])).rejects.toThrow(/solo se juega la pregunta/)
    for (const x of ofRound(4)) await playBase(x)
    await expectRoundFinished(4)
    expect(await db.sql(`select 1 from public.match_scores s join public.matches m on m.id = s.match_id where m.round_number = 4 and m.event_id = $1`, [c.eventId])).toHaveLength(11)
    await rotate(4)
  })

  it('round 5 ends; before the coordinator announces the rotation 22 groups are "walking" and check_delays() and lateTeams() agree', async () => {
    for (const m of ofRound(5)) await playBase(m)
    await expectRoundFinished(5)

    // 12 minutes of walking (max 10) and no rotation notice for round 5 yet
    await db.sql(`update public.matches set finished_at = now() - interval '12 minutes' where event_id = $1 and round_number = 5`, [c.eventId])
    const late = lateTeams(await timedMatches(), 10, Date.now())
    expect(late).toHaveLength(N_TEAMS)

    await db.clearHttpCalls()
    const t0 = performance.now()
    await db.sql(`select public.check_delays()`)
    timings.push(`check_delays() con 22 grupos tarde: ${Math.round(performance.now() - t0)} ms`)
    const calls = await db.httpCalls()
    expect(calls).toHaveLength(1) // one HTTP call to /api/push carrying everybody
    const items = calls[0].body.notifications
    expect(items).toHaveLength(N_TEAMS)
    expect(new Set(items.map((i) => i.tag)).size).toBe(N_TEAMS)
    expect(new Set(items.flatMap((i) => i.user_ids)).size).toBe(N_TEAMS * 2) // 44 phones
    expect(new Set(items.flatMap((i) => i.user_ids))).toEqual(new Set(late.flatMap((l) => c.teams.find((t) => t.id === l.teamId)!.runners)))
    for (const i of items) expect(i.title).toBe('Llevas 12 min en el traslado')
    say(`Demora: tras la ronda 5, 22 grupos a 12 min (máx. 10): 1 llamada a /api/push con 22 avisos para 44 teléfonos.`)

    // the coordinator announces the rotation now: the walk counts from that moment, nobody is late (SQL and client)
    await rotate(5)
    const rotations: RotationTimes = new Map(
      (await db.sql<{ round_number: number; at: string }>(`select round_number, to_json(created_at)#>>'{}' as at from public.round_rotations where event_id = $1`, [c.eventId])).map((r) => [r.round_number, new Date(r.at).getTime()]),
    )
    expect(lateTeams(await timedMatches(), 10, Date.now(), new Map(), rotations)).toHaveLength(0)
    await db.clearHttpCalls()
    await db.sql(`select public.check_delays()`)
    expect(await db.httpCalls()).toHaveLength(0)

    // that notice goes back 12 minutes: late again; two bases confirm their cruce of round 6, so only their groups stop being late
    await db.sql(`update public.round_rotations set created_at = now() - interval '12 minutes' where event_id = $1 and round_number = 5`, [c.eventId])
    for (const i of [0, 1]) await db.asUser(c.bases[i].staff).sql(`select public.confirm_arrival($1)`, [ofRound(6).find((m) => m.baseId === c.bases[i].id)!.id])
    const rows = await timedMatches()
    const rot2: RotationTimes = new Map([[5, Date.now() - 12 * 60_000]])
    const clientLate = lateTeams(rows, 10, Date.now(), new Map(), rot2)
    expect(clientLate).toHaveLength(N_TEAMS - 4)
    await db.clearHttpCalls()
    await db.sql(`delete from public.delay_reminders`) // the cap of 0070 would keep quiet the groups that were just warned
    await db.sql(`select public.check_delays()`)
    const sqlTeams = new Set((await sentItems()).flatMap((i) => i.user_ids))
    expect(sqlTeams).toEqual(new Set(clientLate.flatMap((l) => c.teams.find((t) => t.id === l.teamId)!.runners)))
  })

  it('GPS: the 22 designated runners report; the Radar and its ring place every group without losing or stacking anyone', async () => {
    // every group is somewhere along its leg from the base of round 5 to the base of round 6
    const legOf = (teamId: string) => {
      const mine = matches.filter((m) => m.teamA === teamId || m.teamB === teamId)
      return { from: mine.find((m) => m.round === 5)!, to: mine.find((m) => m.round === 6)! }
    }
    const baseRow = await db.sql<{ id: string; lat: number; lng: number }>(`select id, lat, lng from public.bases where event_id = $1`, [c.eventId])
    const at = new Map(baseRow.map((b) => [b.id, b]))
    for (const t of c.teams) {
      const { from, to } = legOf(t.id)
      const a = at.get(from.baseId)!
      const b = at.get(to.baseId)!
      const p = random()
      await db.asUser(t.tracker).sql(`insert into public.team_locations (team_id, lat, lng, accuracy) values ($1, $2, $3, 8) on conflict (team_id) do update set lat = excluded.lat, lng = excluded.lng, updated_at = now()`, [t.id, a.lat + (b.lat - a.lat) * p, a.lng + (b.lng - a.lng) * p])
    }
    expect(await admin.sql(`select 1 from public.team_locations`)).toHaveLength(N_TEAMS)
    for (const t of c.teams) {
      expect(await db.asUser(t.tracker).sql(`select 1 from public.team_locations`)).toHaveLength(1) // only its own
      await expect(db.asUser(t.runners[1]).sql(`insert into public.team_locations (team_id, lat, lng) values ($1, 4.6, -74.0) on conflict (team_id) do update set lat = 4.6`, [t.id])).rejects.toThrow() // not the designated one
    }
    // a second GPS tracker in one group is refused
    await expect(db.sql(`update public.team_runners set is_gps_tracker = true where team_id = $1 and user_id = $2`, [c.teams[0].id, c.teams[0].runners[1]])).rejects.toThrow()

    const locs = await admin.sql<{ team_id: string; lat: number; lng: number; at: string }>(`select team_id, lat, lng, to_json(updated_at)#>>'{}' as at from public.team_locations`)
    const bases = await db.sql<{ id: string; name: string; lat: number; lng: number }>(`select id, name, lat, lng from public.bases where event_id = $1 order by sort_order`, [c.eventId])
    const rows = await timedMatches()
    const now = Date.now()
    const late = lateTeams(rows, 10, now, new Map(), new Map([[5, now - 12 * 60_000]]))
    const codes = flightCodes(c.teams)
    const teamsOut = radarTeams({
      teams: c.teams.map((t) => ({ id: t.id, name: t.name })),
      matches: rows,
      bases,
      locations: new Map(locs.map((l) => [l.team_id, { lat: l.lat, lng: l.lng, updated_at: l.at }])),
      late,
      codes,
      now,
    })
    expect(teamsOut).toHaveLength(N_TEAMS)
    expect(teamsOut.every((t) => t.state === 'late' || t.state === 'en-puerta')).toBe(true)
    expect(teamsOut.filter((t) => t.signal !== 'ok')).toHaveLength(0)
    expect(new Set([...codes.values()]).size).toBe(N_TEAMS) // flight codes are unique
    expect(new Set(bases.map((b) => airportCode(b.name))).size).toBe(N_BASES) // airport codes unique ("Base 1".."Base 11")
    const rb = radarBases(bases, teamsOut)
    expect(rb.reduce((s, b) => s + b.heading.length, 0)).toBe(N_TEAMS)
    expect(rb.every((b) => b.heading.length === 2)).toBe(true) // two groups go to every base
    const ring = ringLayout({ teams: teamsOut, bases: rb, filter: 'todos', focus: null })
    expect(ring.nodes).toHaveLength(N_BASES)
    expect(ring.teams.length + ring.tray.length + ring.done).toBe(N_TEAMS) // nobody lost
    let minDist = Infinity
    for (let i = 0; i < ring.teams.length; i++)
      for (let j = i + 1; j < ring.teams.length; j++) minDist = Math.min(minDist, Math.hypot(ring.teams[i].x - ring.teams[j].x, ring.teams[i].y - ring.teams[j].y))
    say(`Radar: ${ring.teams.length} grupos en el anillo, ${ring.tray.length} en la bandeja; distancia mínima entre dos pills: ${minDist.toFixed(1)} px (pill ~ 34 px).`)
    expect(minDist).toBeGreaterThan(1) // never exactly on top of each other
  })

  it('round 6: a base falls behind — the others go on, and that base cannot score round 7 before closing round 6', async () => {
    const slow = 5
    for (const m of ofRound(6).filter((x) => baseIndex(x.baseId) !== slow)) await playBase(m)
    for (const m of ofRound(7).filter((x) => baseIndex(x.baseId) !== slow && baseIndex(x.baseId) !== 3)) await playBase(m) // the rest of the ring is already in round 7
    const slowBase = db.asUser(c.bases[slow].staff)
    const next = ofRound(7).find((m) => baseIndex(m.baseId) === slow)!
    await slowBase.sql(`select public.confirm_arrival($1)`, [next.id])
    await expect(slowBase.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'minijuego', $2)`, [next.id, next.teamA])).rejects.toThrow(/Primero termina de calificar la ronda anterior/)
    await playBase(ofRound(6).find((m) => baseIndex(m.baseId) === slow)!) // it catches up
    await playBase(next)
    say(`Ronda 6: la base ${c.bases[slow].name} se atrasó una ronda; las otras 10 siguieron y ella tuvo que cerrar la 6 antes de calificar la 7.`)
    await expectRoundFinished(6)
    await rotate(6)
  })

  it('round 7: one group never shows up at a base; the base cannot score, the coordinator voids the cruce and the ring goes on', async () => {
    const m = ofRound(7).find((x) => baseIndex(x.baseId) === 3)!
    const base = db.asUser(c.bases[3].staff)
    await expect(base.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'minijuego', $2)`, [m.id, m.teamA])).rejects.toThrow(/Primero confirma que llegaron/)
    // round 8 of that base is blocked until round 7 is closed
    const next = ofRound(8).find((x) => x.baseId === m.baseId)!
    await base.sql(`select public.confirm_arrival($1)`, [next.id])
    await expect(base.sql(`insert into public.match_scores (match_id, item, winner_team_id) values ($1, 'minijuego', $2)`, [next.id, next.teamA])).rejects.toThrow(/Primero termina/)
    for (const item of itemsOf(false)) {
      await admin.sql(`insert into public.match_scores (match_id, item, winner_team_id, voided) values ($1, $2, null, true)`, [m.id, item])
      voidedItems++
      scoreRows++
    }
    expect(await statusOf(m.id)).toEqual({ status: 'finished', done: true })
    await expectRoundFinished(7)
    // now the base can go on with round 8 (arrival already confirmed above)
    say(`Ronda 7: ${teamName(m.teamA)} vs ${teamName(m.teamB)} en ${c.bases[3].name} — no se presentó un grupo; el coordi anuló los 3 ítems.`)
    await rotate(7)
  })

  it('round 8 plus the notice centre with everybody at once (22 groups, 11 bases)', async () => {
    for (const m of ofRound(8)) await playBase(m)
    await expectRoundFinished(8)

    await db.clearHttpCalls()
    const send = (sql: string, params: unknown[]) => admin.sql<{ id: string }>(`insert into public.alerts ${sql} returning id`, params)
    const t0 = performance.now()
    const [allTeams] = await send(`(event_id, message, audience, target) values ($1, 'Receso 5 min', 'all_teams', 'groups')`, [c.eventId])
    const [allBases] = await send(`(event_id, message, audience, target) values ($1, 'Receso 5 min', 'all_bases', 'base')`, [c.eventId])
    const perTeam: string[] = []
    for (const t of c.teams) perTeam.push((await send(`(event_id, message, audience, team_id, target) values ($1, 'Apúrense', 'team', $2, 'groups')`, [c.eventId, t.id]))[0].id)
    const perBase: string[] = []
    for (const b of c.bases) perBase.push((await send(`(event_id, message, audience, base_id, target) values ($1, 'Llámame', 'base', $2, 'base')`, [c.eventId, b.id]))[0].id)
    timings.push(`2 avisos masivos + 22 a grupos + 11 a bases: ${Math.round(performance.now() - t0)} ms`)

    const pushes = await sentItems()
    expect(pushes).toHaveLength(2 + N_TEAMS + N_BASES)
    expect(new Set(pushes.map((p) => p.tag)).size).toBe(pushes.length) // every notice is its own notification
    const recipients = async (id: string) => (await db.sql<{ recipients: number }>(`select recipients from public.alerts where id = $1`, [id]))[0].recipients
    expect(await recipients(allTeams.id)).toBe(44)
    expect(await recipients(allBases.id)).toBe(11)
    for (const id of perTeam) expect(await recipients(id)).toBe(2)
    for (const id of perBase) expect(await recipients(id)).toBe(1)

    // the base's own hurry alert to ITS cruce reaches the 4 phones of the two groups; a second one in a row is held back (15 s)
    const m8 = ofRound(8)[0]
    const base0 = db.asUser(c.bases[baseIndex(m8.baseId)].staff)
    await base0.sql(`insert into public.alerts (event_id, match_id, message) values ($1, $2, 'Apúrense')`, [c.eventId, m8.id])
    await expect(base0.sql(`insert into public.alerts (event_id, match_id, message) values ($1, $2, 'Apúrense otra vez')`, [c.eventId, m8.id])).rejects.toThrow(/Espera unos segundos/)
    expect((await db.sql<{ recipients: number }>(`select recipients from public.alerts where match_id = $1`, [m8.id]))[0].recipients).toBe(4)

    // «Entendido»: all 44 runners confirm the notice for all groups, the 11 inductors the one for all bases
    for (const t of c.teams) for (const r of t.runners) await db.asUser(r).sql(`insert into public.alert_acks (alert_id) values ($1)`, [allTeams.id])
    for (const b of c.bases) await db.asUser(b.staff).sql(`insert into public.alert_acks (alert_id) values ($1)`, [allBases.id])
    await expect(db.asUser(c.teams[0].runners[0]).sql(`insert into public.alert_acks (alert_id) values ($1)`, [allBases.id])).rejects.toThrow() // a runner cannot read the notice for the bases
    const acks = new Map<string, number>(
      (await admin.sql<{ alert_id: string; n: string }>(`select alert_id, count(*)::text as n from public.alert_acks group by alert_id`)).map((r) => [r.alert_id, Number(r.n)]),
    )
    expect(acks.get(allTeams.id)).toBe(44)
    expect(acks.get(allBases.id)).toBe(11)

    // what the bell of the coordinator shows (client logic over the DB rows)
    const rows = await admin.sql<NoticeRow & { created_at: string }>(`select id, match_id, message, to_json(created_at)#>>'{}' as created_at, created_by, target, team_id, base_id, audience, recipients from public.alerts where event_id = $1`, [c.eventId])
    const names = { bases: new Map(c.bases.map((b) => [b.id, b.name])), teams: new Map(c.teams.map((t) => [t.id, t.name])), matchBase: new Map(matches.map((m) => [m.id, m.baseId])) }
    const allTeamsRow = rows.find((r) => r.id === allTeams.id)!
    expect(statusText(noticeStatus(allTeamsRow, acks))).toBe('Todos entendieron')
    expect(audienceLabel(allTeamsRow, names)).toBe('Todos los grupos')
    const pend = pendingNotices(rows, acks, c.admin, Date.now())
    expect(pend.length).toBe(2 + N_TEAMS + N_BASES - 2) // only the two acked ones are done; the 33 individual ones wait for «Entendido»
    say(`Avisos: 2 masivos + 22 a grupos + 11 a bases = ${pushes.length} notificaciones; Entendido 44/44 grupos y 11/11 bases.`)

    // privacy: each runner reads only what is for them
    const mine = c.teams[7]
    const visible = await db.asUser(mine.runners[0]).sql<{ audience: string; team_id: string | null; match_id: string | null }>(`select audience, team_id, match_id from public.alerts`)
    const myMatches = new Set(matches.filter((m) => m.teamA === mine.id || m.teamB === mine.id).map((m) => m.id))
    for (const a of visible) {
      const ok = a.audience === 'all_teams' || (a.audience === 'team' && a.team_id === mine.id) || (a.audience === 'match' && a.match_id !== null && myMatches.has(a.match_id))
      expect(ok, `a runner reads a notice not meant for them: ${JSON.stringify(a)}`).toBe(true)
    }
    expect(visible.filter((a) => a.audience === 'all_teams')).toHaveLength(1)
    expect(visible.filter((a) => a.audience === 'team')).toHaveLength(1)
    const staffSees = await db.asUser(c.bases[2].staff).sql<{ audience: string; base_id: string | null }>(`select audience, base_id from public.alerts`)
    for (const a of staffSees) expect(a.audience === 'all_bases' || (a.audience === 'base' && a.base_id === c.bases[2].id) || a.audience === 'match').toBe(true)
    await rotate(8)
  })

  it('round 9 is the second REST round', async () => {
    for (const m of ofRound(9)) await playBase(m)
    await expectRoundFinished(9)
    await rotate(9)
  })

  it('round 10: a cruce is cancelled (3 items voided); round 11 closes the lap', async () => {
    const [cancelled, ...rest] = ofRound(10)
    const as = db.asUser(c.bases[baseIndex(cancelled.baseId)].staff)
    await as.sql(`select public.confirm_arrival($1)`, [cancelled.id])
    for (const item of itemsOf(false)) {
      await admin.sql(`insert into public.match_scores (match_id, item, winner_team_id, voided) values ($1, $2, null, true)`, [cancelled.id, item])
      voidedItems++
      scoreRows++
    }
    for (const m of rest) await playBase(m)
    await expectRoundFinished(10)
    await rotate(10)
    for (const m of ofRound(11)) await playBase(m)
    await expectRoundFinished(11)
    say(`Ronda 10: ${teamName(cancelled.teamA)} vs ${teamName(cancelled.teamB)} cancelado. Ronda 11 cierra la vuelta.`)
  })
})

describe('the numbers at the end of the lap', () => {
  it('121 cruces finished; score rows = 9 full rounds x 33 + 2 rest rounds x 11', async () => {
    const rows = await db.sql<{ status: string; finished: boolean }>(`select status, finished_at is not null as finished from public.matches where event_id = $1`, [c.eventId])
    expect(rows).toHaveLength(121)
    expect(rows.every((r) => r.status === 'finished' && r.finished)).toBe(true)
    expect(scoreRows).toBe(9 * 33 + 2 * 11)
    expect(await db.sql(`select 1 from public.match_scores s join public.matches m on m.id = s.match_id where m.event_id = $1`, [c.eventId])).toHaveLength(scoreRows)
    expect(voidedItems).toBe(7)
  })

  it('team_standings (as the coordinator) equals an independent count; it is a 22-row table', async () => {
    const table = await time('team_standings, 22 grupos', () => admin.sql<{ team_id: string; name: string; points: string }>(`select team_id, name, points from public.team_standings where event_id = $1`, [c.eventId]))
    expect(table).toHaveLength(N_TEAMS)
    for (const r of table) expect(Number(r.points), `points of ${r.name}`).toBe(expected.get(r.team_id))
    expect([...expected.values()].reduce((a, b) => a + b, 0)).toBe(scoreRows - voidedItems)
    const ranking = [...table].sort((a, b) => Number(b.points) - Number(a.points))
    say(`\nRanking (primeros 5 de 22)`)
    ranking.slice(0, 5).forEach((r, i) => say(`  ${i + 1}. ${r.name}  ${r.points} pts`))
  })

  it('the audit log has one insert per item and the one correction', async () => {
    const counts = await db.sql<{ action: string; n: string }>(`select action, count(*)::text as n from public.score_audit where event_id = $1 group by action`, [c.eventId])
    const by = Object.fromEntries(counts.map((r) => [r.action, Number(r.n)]))
    expect(by.insert).toBe(scoreRows)
    expect(by.update).toBe(correctedItems)
  })

  it('privacy: a runner reads only the scores of ITS cruces; the others\' totals stay hidden; an inductor reads only its base', async () => {
    const mine = c.teams[7]
    const runner = db.asUser(mine.runners[1]) // not the designated GPS runner
    const myMatches = new Set(matches.filter((m) => m.teamA === mine.id || m.teamB === mine.id).map((m) => m.id))
    const seen = await runner.sql<{ match_id: string }>(`select match_id from public.match_scores`)
    expect(seen.every((s) => myMatches.has(s.match_id))).toBe(true)
    expect(seen.length).toBeGreaterThan(0)
    const standing = await runner.sql<{ team_id: string; points: string }>(`select team_id, points from public.team_standings`)
    const total = (id: string) => Number(standing.find((s) => s.team_id === id)?.points ?? 0)
    expect(total(mine.id)).toBe(expected.get(mine.id)) // its own total is complete
    for (const t of c.teams) if (t.id !== mine.id) expect(total(t.id), `a runner sees the total of ${t.name}`).toBeLessThanOrEqual(3) // at most the one cruce it played against that group
    expect(await runner.sql(`select 1 from public.base_details`)).toHaveLength(0)
    expect(await runner.sql(`select 1 from public.base_questions`)).toHaveLength(0)
    expect(await runner.sql(`select 1 from public.score_audit`)).toHaveLength(0)
    expect(await runner.sql(`select 1 from public.team_locations`)).toHaveLength(0) // not the designated one
    expect(await db.asUser(mine.tracker).sql(`select 1 from public.team_locations`)).toHaveLength(1)

    const base = db.asUser(c.bases[4].staff)
    const mineBase = new Set(matches.filter((m) => m.baseId === c.bases[4].id).map((m) => m.id))
    const baseSeen = await base.sql<{ match_id: string }>(`select match_id from public.match_scores`)
    expect(baseSeen.every((s) => mineBase.has(s.match_id))).toBe(true)
    expect(await base.sql(`select 1 from public.base_details`)).toHaveLength(1)
    expect(await base.sql(`select 1 from public.base_questions`)).toHaveLength(5)
    expect(await base.sql(`select 1 from public.team_locations`)).toHaveLength(0)
  })

  it('escalation attempts with the public key and a normal login are all refused', async () => {
    const runner = db.asUser(c.teams[3].runners[0])
    const base = db.asUser(c.bases[3].staff)
    const anon = db.asAnon()
    const m = ofRound(1)[0]
    const blocked = async (fn: () => Promise<number>) => {
      let n = 0
      try {
        n = await fn()
      } catch {
        return // an error is a refusal
      }
      expect(n).toBe(0)
    }
    await blocked(() => runner.affected(`update public.profiles set role = 'admin' where id = $1`, [c.teams[3].runners[0]]))
    await blocked(() => base.affected(`update public.profiles set role = 'admin' where id = $1`, [c.bases[3].staff]))
    await blocked(() => runner.affected(`update public.match_scores set voided = true, winner_team_id = null where true`))
    await blocked(() => runner.affected(`delete from public.matches where event_id = $1`, [c.eventId]))
    await blocked(() => base.affected(`delete from public.matches where event_id = $1`, [c.eventId]))
    await blocked(() => runner.affected(`update public.events set rest_rounds = '{}' where id = $1`, [c.eventId]))
    await blocked(() => base.affected(`update public.events set phase = 'finished' where id = $1`, [c.eventId]))
    await blocked(() => runner.affected(`insert into public.round_rotations (event_id, round_number) values ($1, 12)`, [c.eventId]))
    await blocked(() => base.affected(`delete from public.match_scores where match_id = $1`, [m.id]))
    await blocked(() => runner.affected(`delete from public.team_runners where team_id = $1`, [c.teams[3].id]))
    await blocked(() => base.affected(`insert into public.base_staff (base_id, user_id) values ($1, $2)`, [c.bases[3].id, c.teams[3].runners[0]]))
    await expect(runner.sql(`select public.event_action($1, 'archive')`, [c.eventId])).rejects.toThrow()
    await expect(base.sql(`select public.event_action($1, 'finish')`, [c.eventId])).rejects.toThrow()
    for (const table of ['matches', 'match_scores', 'team_standings', 'alerts', 'team_locations', 'base_details', 'base_questions', 'profiles']) {
      expect(await anon.sql(`select 1 from public.${table}`), `anon reads ${table}`).toHaveLength(0)
    }
  })
})

describe('Terminar -> Finalizar -> Reabrir -> Reiniciar', () => {
  it('Terminar locks the bases; the coordinator can still correct; the closure report is ready and equals the database', async () => {
    await action('finish')
    expect(await phaseOf()).toBe('finished')
    const m = ofRound(11)[0]
    await expect(db.asUser(c.bases[baseIndex(m.baseId)].staff).sql(`insert into public.alerts (event_id, match_id, message) values ($1, $2, 'x')`, [c.eventId, m.id])).rejects.toThrow()
    await expect(db.asUser(c.bases[baseIndex(m.baseId)].staff).sql(`select public.confirm_arrival($1)`, [m.id])).rejects.toThrow()

    const rows = await db.sql<{ id: string; round_number: number; base_id: string; team_a: string; team_b: string; status: string; scores: { item: ScoreItem; winner_team_id: string | null; voided: boolean }[] }>(
      `select m.id, m.round_number, m.base_id, m.team_a, m.team_b, m.status::text as status,
              coalesce((select json_agg(json_build_object('item', s.item, 'winner_team_id', s.winner_team_id, 'voided', s.voided)) from public.match_scores s where s.match_id = m.id), '[]'::json) as scores
         from public.matches m where m.event_id = $1`,
      [c.eventId],
    )
    const [{ n }] = await db.sql<{ n: string }>(`select count(*)::text as n from public.score_audit where event_id = $1 and action <> 'insert'`, [c.eventId])
    const report = closureReport({
      matches: rows.map((r) => ({ id: r.id, round_number: r.round_number, base_id: r.base_id, team_a: r.team_a, team_b: r.team_b, status: r.status, match_scores: r.scores })),
      teams: c.teams.map((t) => ({ id: t.id, name: t.name })),
      baseName: new Map(c.bases.map((b) => [b.id, b.name])),
      restRounds: REST_ROUNDS,
      corrections: Number(n),
    })
    expect(report.ready).toBe(true)
    expect(report.total).toBe(121)
    expect(report.finished).toBe(121)
    expect(report.open).toHaveLength(0)
    expect(report.voided).toHaveLength(voidedItems)
    expect(report.itemsScored).toBe(scoreRows)
    expect(report.corrections).toBe(correctedItems)
    for (const s of report.standings) expect(s.points).toBe(expected.get(s.teamId))
    expect(report.standings).toHaveLength(N_TEAMS)
    say(`Cierre: ${report.finished}/${report.total} cruces; ${report.voided.length} ítems invalidados; ${report.corrections} corrección; podio ${report.podium.map((p) => `${p.rank}.${p.name}(${p.points})`).join(' ')}; empates que tocan el podio: ${report.ties.length}.`)
  })

  it('Terminar with an open cruce is possible in the database but the report says what is left', async () => {
    // reopen one cruce by deleting a score as the coordinator, as if a base had not sent it
    const m = ofRound(11)[2]
    const [row] = await db.sql<{ id: string; winner_team_id: string | null; voided: boolean }>(`select id, winner_team_id, voided from public.match_scores where match_id = $1 and item = 'barra'`, [m.id])
    await admin.sql(`delete from public.match_scores where id = $1`, [row.id])
    expect((await statusOf(m.id)).status).toBe('in_progress')
    const rows = await db.sql<{ status: string; n: string }>(`select m.status::text as status, (select count(*) from public.match_scores s where s.match_id = m.id)::text as n from public.matches m where m.id = $1`, [m.id])
    expect(rows[0].n).toBe('2')
    // put it back as the coordinator (a finished carrera still accepts the coordinator's corrections)
    await admin.sql(`insert into public.match_scores (match_id, item, winner_team_id, voided) values ($1, 'barra', $2, $3)`, [m.id, row.winner_team_id, row.voided])
    expect((await statusOf(m.id)).status).toBe('finished')
  })

  it('Finalizar moves it to the history ONCE, with the 22-group table and every point', async () => {
    await action('archive')
    expect(await phaseOf()).toBe('archived')
    const arch = await db.sql<{ matches_played: number; standings: { team: string; points: number }[]; results: unknown[] }>(`select matches_played, standings, results from public.event_archives where event_id = $1`, [c.eventId])
    expect(arch).toHaveLength(1)
    expect(arch[0].matches_played).toBe(121)
    expect(arch[0].standings).toHaveLength(N_TEAMS)
    expect(arch[0].standings.reduce((s, r) => s + Number(r.points), 0)).toBe(scoreRows - voidedItems)
    expect(arch[0].results).toHaveLength(scoreRows)
    // the live data is kept (Finalizar does not reset)
    expect(await db.sql(`select 1 from public.match_scores s join public.matches m on m.id = s.match_id where m.event_id = $1`, [c.eventId])).toHaveLength(scoreRows)
  })

  // KNOWN DEFECT (reported in docs/wiki/Informe-de-pruebas.md): events_archive_scores (0028/0032) fires on every move to is_active = false, and 0036 made
  // «Finalizar» one of those moves, so Finalizar -> Reabrir -> Finalizar leaves two cards in /admin/historial. `it.fails` keeps the suite green and turns red
  // the day it is fixed (then change it to `it`).
  it.fails('Reabrir and Finalizar again must not leave TWO copies of the same carrera in the history', async () => {
    await action('reopen')
    expect(await phaseOf()).toBe('finished')
    await action('archive')
    const arch = await db.sql<{ id: string }>(`select id from public.event_archives where event_id = $1`, [c.eventId])
    say(`Historial tras Finalizar -> Reabrir -> Finalizar: ${arch.length} copia(s) de la carrera en event_archives.`)
    expect(arch).toHaveLength(1)
  })

  it('Reiniciar (from Terminada) clears the progress, keeps the schedule and the rest rounds, and leaves it ready to start again', async () => {
    await action('reopen')
    await action('reset')
    expect(await phaseOf()).toBe('enabled')
    expect(await db.sql(`select 1 from public.match_scores s join public.matches m on m.id = s.match_id where m.event_id = $1`, [c.eventId])).toHaveLength(0)
    expect(await db.sql(`select 1 from public.score_audit where event_id = $1`, [c.eventId])).toHaveLength(0)
    expect(await db.sql(`select 1 from public.round_rotations where event_id = $1`, [c.eventId])).toHaveLength(0)
    expect(await db.sql(`select 1 from public.alerts where event_id = $1`, [c.eventId])).toHaveLength(0)
    expect(await db.sql(`select 1 from public.team_locations`)).toHaveLength(0)
    const [ev] = await db.sql<{ rest_rounds: number[] }>(`select rest_rounds from public.events where id = $1`, [c.eventId])
    expect(ev.rest_rounds).toEqual(REST_ROUNDS)
    const pending = await db.sql<{ n: string }>(`select count(*)::text as n from public.matches where event_id = $1 and status = 'pending' and arrived_at is null and finished_at is null`, [c.eventId])
    expect(pending[0].n).toBe('121')
    await action('start')
    const m = ofRound(1)[0]
    await db.asUser(c.bases[baseIndex(m.baseId)].staff).sql(`select public.confirm_arrival($1)`, [m.id])
  })
})
