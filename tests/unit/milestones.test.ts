import { describe, expect, it } from 'vitest'
import type { MemberPassportData } from '../../src/components/MemberPassport'
import { milestonesOf, milestoneStatus, type MilestoneKey } from '../../src/lib/milestones'

type Fields = Record<string, unknown>
const record = (id: string, term: string, fields: Fields = {}) => ({ id, term_id: id, role: 'runner', term: { id, name: term }, committee: null, committee_lead: false, extra_committees: [], extra_leads: [], ...fields })
const stamp = (record_id: string, kind: string, n: number) => ({ record_id, kind, event_id: 'e', event_name: 'Carrera', base_name: 'Atrio', base_key: 'b', round_number: n, stamped_at: `2026-01-01T00:${String(n).padStart(2, '0')}:00Z` })
const data = (fields: Fields) => ({ person: { inductions: null }, records: [], stamps: [], context: [], ...fields }) as unknown as MemberPassportData
const of = (d: MemberPassportData, key: MilestoneKey) => milestonesOf(d).find((m) => m.key === key)!

describe('the milestones a person collects', () => {
  it('there are twelve, three of each family, and a new person has only the first flight', () => {
    const all = milestonesOf(data({ records: [record('a', '2710')] }))
    expect(all).toHaveLength(12)
    for (const family of ['journey', 'role', 'collection', 'glory']) expect(all.filter((m) => m.family === family)).toHaveLength(3)
    expect(all.filter((m) => m.earned).map((m) => m.key)).toEqual(['first'])
  })

  it('counts the inductions from before the app and says the code only when it is known', () => {
    const d = data({ person: { inductions: 3 }, records: [record('b', '2730'), record('a', '2710')] })
    expect(of(d, 'traveller')).toMatchObject({ earned: true, term: '2730' })
    expect(of(d, 'first')).toMatchObject({ earned: true, term: null })
    expect(milestoneStatus(of(d, 'first'))).toBe('Ganado')
    expect(of(d, 'legend')).toMatchObject({ earned: false, have: 3, need: 5 })
    expect(milestoneStatus(of(d, 'legend'))).toBe('3 de 5')
  })

  it('a disabled induction does not count', () => {
    const d = data({ records: [record('b', '2730', { disabled: true }), record('a', '2710', { disabled: true })] })
    expect(of(d, 'first').earned).toBe(false)
  })

  it('the roles come from the stamps and the committees', () => {
    const d = data({
      records: [record('a', '2710', { committee: 'caos', extra_committees: ['carrera'], extra_leads: ['carrera'] })],
      stamps: [stamp('a', 'visited', 1), stamp('a', 'coordinated', 2)],
    })
    expect(of(d, 'runner')).toMatchObject({ earned: true, term: '2710' })
    expect(of(d, 'base').earned).toBe(false)
    expect(of(d, 'lead').earned).toBe(true)
    expect(of(d, 'tower').earned).toBe(true)
    expect(of(d, 'chameleon')).toMatchObject({ earned: false, have: 2 })
  })

  it('three different committees over the years, and ten stamps', () => {
    const d = data({
      records: [record('c', '2810', { committee: 'clausura' }), record('b', '2730', { committee: 'caos' }), record('a', '2710', { committee: 'caos', extra_committees: ['conzumo'] })],
      stamps: Array.from({ length: 12 }, (_, i) => stamp('a', i % 2 ? 'visited' : 'hosted', i + 1)),
    })
    expect(of(d, 'chameleon')).toMatchObject({ earned: true, term: '2810' })
    expect(of(d, 'stamps')).toMatchObject({ earned: true, have: 10 })
  })

  it('the podium only with an announced result, and a letter only once it opened', () => {
    const records = [record('a', '2710')]
    const result = { record_id: 'a', announced: false, place: 1 }
    const sealed = { next: '2730', letters: [{ opens_in: '2730', written_at: '', opened: false, message: null }] }
    const before = data({ records, results: [result], future: sealed })
    expect(of(before, 'champion').earned).toBe(false)
    expect(of(before, 'capsule').earned).toBe(false)
    const after = data({ records, results: [{ ...result, announced: true, place: 3 }], future: { next: '2810', letters: [{ opens_in: '2730', written_at: '', opened: true, message: 'Hola' }] } })
    expect(of(after, 'podium')).toMatchObject({ earned: true, term: '2710' })
    expect(of(after, 'champion').earned).toBe(false)
    expect(of(after, 'capsule')).toMatchObject({ earned: true, term: '2730' })
  })
})
