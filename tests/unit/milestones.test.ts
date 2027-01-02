import { describe, expect, it } from 'vitest'
import type { MemberPassportData } from '../../src/components/MemberPassport'
import { MILESTONE_ART } from '../../src/components/MilestoneArt'
import { stickerLines } from '../../src/components/MilestoneSticker'
import { stickerSpots } from '../../src/components/MilestoneSuitcase'
import { FAMILY_NAMES, MILESTONE_COUNT, milestoneGroups, milestonesOf, STICKERS_PER_CASE, suitcasesOf, type MilestoneKey } from '../../src/lib/milestones'

type Fields = Record<string, unknown>
const record = (id: string, term: string, fields: Fields = {}) => ({ id, term_id: id, role: 'runner', culture: 'nordica', term: { id, name: term, theme: 'mitologias' }, committee: null, committee_lead: false, extra_committees: [], extra_leads: [], ...fields })
const stamp = (record_id: string, kind: string, n: number, fields: Fields = {}) => ({ record_id, kind, event_id: `e-${record_id}`, event_name: 'Carrera', base_name: `Base ${n}`, base_key: 'b', round_number: n, stamped_at: `2026-01-15T15:${String(n).padStart(2, '0')}:00Z`, ...fields })
const data = (fields: Fields) => ({ person: { inductions: null }, records: [], stamps: [], context: [], ...fields }) as unknown as MemberPassportData
const of = (d: MemberPassportData, key: MilestoneKey) => milestonesOf(d).find((m) => m.key === key)!
const earned = (d: MemberPassportData) => milestonesOf(d).filter((m) => m.earned).map((m) => m.key)

describe('the milestones a person collects', () => {
  it('there are fifty-three, and a new person has only the vest', () => {
    const all = milestonesOf(data({ records: [record('a', '2710')] }))
    expect(MILESTONE_COUNT).toBe(53)
    expect(all).toHaveLength(53)
    expect(new Set(all.map((m) => m.key)).size).toBe(53)
    expect(Object.keys(FAMILY_NAMES).map((f) => all.filter((m) => m.family === f).length)).toEqual([5, 6, 6, 3, 10, 13, 5, 5])
    expect(earned(data({ records: [record('a', '2710')] }))).toEqual(['vest'])
  })

  it('every milestone has its drawing, but the ones of the coordis, which carry the logo of their committee', () => {
    for (const m of milestonesOf(data({}))) expect(Boolean(MILESTONE_ART[m.key]), m.key).toBe(!m.key.startsWith('lead-'))
  })

  it('counts the inductions from before the app and says the code only when it is known', () => {
    const d = data({ person: { inductions: 3 }, records: [record('b', '2730'), record('a', '2710')] })
    expect(of(d, 'traveller')).toMatchObject({ earned: true, term: '2730' })
    expect(of(d, 'vest')).toMatchObject({ earned: true, term: null })
    expect(of(d, 'hoodie')).toMatchObject({ earned: true, term: '2710' })
    expect(of(d, 'legend')).toMatchObject({ earned: false, have: 3, need: 5 })
  })

  it('a disabled induction does not count', () => {
    const d = data({ records: [record('b', '2730', { disabled: true }), record('a', '2710', { disabled: true })] })
    expect(of(d, 'vest').earned).toBe(false)
  })

  it('the roles come from the stamps, and ten cruces fill the house', () => {
    const d = data({
      records: [record('a', '2710'), record('b', '2730')],
      stamps: [stamp('a', 'visited', 1), ...Array.from({ length: 10 }, (_, i) => stamp('b', 'hosted', i + 2))],
    })
    expect(of(d, 'runner')).toMatchObject({ earned: true, term: '2710' })
    expect(of(d, 'base')).toMatchObject({ earned: true, term: '2730' })
    expect(of(d, 'bothsides')).toMatchObject({ earned: true, term: '2730' })
    expect(of(d, 'fullhouse')).toMatchObject({ earned: true, term: '2730' })
  })

  it('committees: different ones, two at once, and one milestone for the coordi of each', () => {
    const d = data({
      records: [
        record('c', '2810', { committee: 'caos', committee_lead: true }),
        record('b', '2730', { committee: 'meraki', committee_lead: true }),
        record('a', '2710', { committee: 'caos', extra_committees: ['conzumo'] }),
      ],
      stamps: [stamp('a', 'coordinated', 5)],
    })
    expect(of(d, 'chameleon')).toMatchObject({ earned: true, term: '2730' })
    expect(of(d, 'allsix')).toMatchObject({ need: 6, have: 3 })
    expect(of(d, 'doubleshift')).toMatchObject({ earned: true, term: '2710' })
    expect(of(d, 'lead-meraki')).toMatchObject({ earned: true, term: '2730', name: 'Coordi de Meraki' })
    expect(of(d, 'lead-caos')).toMatchObject({ earned: true, term: '2810' })
    expect(of(d, 'lead-conzumo').earned).toBe(false)
    expect(of(d, 'lead-carrera')).toMatchObject({ earned: true, term: '2710' }) // coordinated a whole Carrera
  })

  it('stamps and different bases', () => {
    const d = data({
      person: { inductions: 1 },
      records: [record('a', '2710')],
      stamps: Array.from({ length: 12 }, (_, i) => stamp('a', i % 2 ? 'visited' : 'hosted', i + 1, { base_name: `Base ${i % 5}` })),
    })
    expect(of(d, 'stamps')).toMatchObject({ earned: true, have: 10 })
    expect(of(d, 'stamps25')).toMatchObject({ earned: false, have: 12 })
    expect(of(d, 'explorer')).toMatchObject({ earned: false, have: 5 })
  })

  it('the Carrera counts only once announced, and a letter opens its capsule only when it opened', () => {
    const records = [record('a', '2710')]
    const matches = ['lost', 'won', 'won', 'won'].map((outcome, i) => ({ round: i + 1, base: 'Atrio', rival: 'x', outcome }))
    const sealed = { next: '2730', letters: [{ opens_in: '2730', written_at: '', opened: false, message: null }] }
    const before = data({ records, results: [{ record_id: 'a', announced: false, place: 1, matches, awards: ['barra'] }], future: sealed })
    expect(earned(before)).toEqual(['vest', 'letter'])
    const after = data({ records, results: [{ record_id: 'a', announced: true, place: 3, matches, awards: ['barra', 'sweep', 'punctual'] }], future: { next: '2810', letters: [{ opens_in: '2730', written_at: '', opened: true, message: 'Hola' }] } })
    for (const key of ['firstwin', 'streak', 'podium', 'comeback', 'barra', 'sweep', 'punctual', 'capsule'] as const) expect(of(after, key).earned, key).toBe(true)
    for (const key of ['champion', 'pregunta', 'minijuego', 'judge'] as const) expect(of(after, key).earned, key).toBe(false)
    expect(of(after, 'capsule').term).toBe('2730')
  })

  it('the ones to laugh at: losing, three in a row, the bottom of the table, 0 to 3 and arriving late', () => {
    const records = [record('a', '2710')]
    const matches = ['won', 'lost', 'lost', 'lost'].map((outcome, i) => ({ round: i + 1, base: 'Atrio', rival: 'x', outcome }))
    const d = data({ records, results: [{ record_id: 'a', announced: true, place: 20, matches, awards: ['bottom', 'lost-barra', 'swept', 'late'] }] })
    for (const key of ['firstloss', 'jinxed', 'bottom', 'lostbarra', 'swept', 'late'] as const) expect(of(d, key).earned, key).toBe(true)
    for (const key of ['lostpregunta', 'lostminijuego', 'comeback'] as const) expect(of(d, key).earned, key).toBe(false)
    const short = data({ records, results: [{ record_id: 'a', announced: true, place: 5, matches: matches.slice(0, 3), awards: [] }] })
    expect(of(short, 'jinxed')).toMatchObject({ earned: false, have: 2, need: 3 })
  })

  it('fourth is just outside the podium, and a double program is its own milestone', () => {
    const records = [record('a', '2710')]
    const placed = (place: number) => data({ records, results: [{ record_id: 'a', announced: true, place, matches: [], awards: [] }] })
    expect(of(placed(4), 'fourth')).toMatchObject({ earned: true, term: '2710' })
    for (const place of [3, 5]) expect(of(placed(place), 'fourth').earned).toBe(false)
    expect(of(data({ records }), 'doubleu').earned).toBe(false)
    expect(of(data({ person: { inductions: 1, second_career: 'Derecho' }, records }), 'doubleu')).toMatchObject({ earned: true, term: '2710', name: 'Doble U' })
  })

  it('a base earns its own: the fastest, the slowest, hurried, hurrying and corrected', () => {
    const d = data({ records: [record('a', '2710', { role: 'base' })], results: [{ record_id: 'a', announced: true, place: null, matches: [], awards: ['express', 'stayed', 'woken', 'intense', 'var'] }] })
    for (const key of ['express', 'stayed', 'woken', 'intense', 'var'] as const) expect(of(d, key), key).toMatchObject({ earned: true, term: '2710' })
    expect(stickerLines('Se quedaron a vivir')).toEqual(['Se quedaron', 'a vivir'])
  })

  it('who left the induction is an ancestor', () => {
    expect(of(data({ records: [record('a', '2710')] }), 'ancestor').earned).toBe(false)
    const d = data({ person: { inductions: 1, status: 'ancestor' }, records: [record('a', '2710')] })
    expect(of(d, 'ancestor')).toMatchObject({ earned: true, term: '2710', name: 'Ancestro' })
  })

  it('the winners of an item win it again every Carrera: one stamp in the suitcase each time', () => {
    const records = ['2730', '2710'].map((t) => record(t, t))
    const d = data({ records, results: records.map((r) => ({ record_id: r.id, announced: true, place: 2, matches: [], awards: ['minijuego'] })) })
    expect(of(d, 'minijuego')).toMatchObject({ earned: true, have: 1, times: ['2710', '2730'] })
    const stamps = suitcasesOf(milestonesOf(d)).flat().filter((m) => m.key === 'minijuego')
    expect(stamps.map((m) => m.term)).toEqual(['2710', '2730'])
    expect(suitcasesOf(milestonesOf(d)).flat().filter((m) => m.key === 'podium')).toHaveLength(1)
  })

  it('the mates are different people, counted once, and meeting one again is a reunion', () => {
    const people = [...Array.from({ length: 11 }, (_, i) => ({ record_id: 'a', kind: 'committee', person_id: `p${i % 9}` })), { record_id: 'a', kind: 'partner', person_id: 'q' }, { record_id: 'a', kind: 'generation', person_id: 'z' }]
    const d = data({ records: [record('a', '2710')], people })
    expect(of(d, 'company')).toMatchObject({ earned: true, have: 10 })
    expect(of(d, 'crowd')).toMatchObject({ earned: false, have: 10 })
    expect(of(d, 'reunion').earned).toBe(false)
    const again = data({ records: [record('b', '2730'), record('a', '2710')], people: [...people, { record_id: 'b', kind: 'partner', person_id: 'q' }] })
    expect(of(again, 'reunion')).toMatchObject({ earned: true, term: '2730' })
  })

  it('the suitcases hold what was earned, oldest first, and the window splits all of them in three lists', () => {
    const empty = milestonesOf(data({}))
    expect(suitcasesOf(empty)).toEqual([[]])
    const busy = milestonesOf(data({
      person: { inductions: 5 },
      records: ['2810', '2730', '2710'].map((t) => record(t, t, { committee: 'caos', committee_lead: true })),
      stamps: Array.from({ length: 12 }, (_, i) => stamp('2710', i % 2 ? 'visited' : 'hosted', i + 1)),
    }))
    const cases = suitcasesOf(busy)
    const total = busy.filter((m) => m.earned).length
    expect(total).toBeGreaterThan(STICKERS_PER_CASE)
    expect(cases).toHaveLength(Math.ceil(total / STICKERS_PER_CASE))
    expect(cases.flat()).toHaveLength(total)
    const terms = cases.flat().map((m) => m.term ?? '')
    expect(terms).toEqual([...terms].sort())
    const groups = milestoneGroups(busy)
    expect(groups.earned.length + groups.started.length + groups.todo.length).toBe(MILESTONE_COUNT)
    expect(groups.earned.map((m) => m.term ?? '')).toEqual([...terms].reverse())
    expect(groups.started.every((m) => !m.earned && m.have > 0)).toBe(true)
    expect(groups.todo.every((m) => !m.earned && m.have === 0)).toBe(true)
    const ratios = groups.started.map((m) => m.have / m.need)
    expect(ratios).toEqual([...ratios].sort((a, b) => b - a))
  })

  it('there is a place on the suitcase for every stamp it can hold', () => {
    for (let n = 0; n <= STICKERS_PER_CASE; n++) expect(stickerSpots(n)).toHaveLength(n)
  })

  it('every name fits on a stamp: two short lines at most', () => {
    for (const m of milestonesOf(data({}))) {
      const lines = stickerLines(m.name)
      expect(lines.length, m.name).toBeLessThanOrEqual(2)
      for (const line of lines) expect(line.length, m.name).toBeLessThanOrEqual(11)
      expect(lines.join(' ')).toBe(m.name)
    }
  })
})
