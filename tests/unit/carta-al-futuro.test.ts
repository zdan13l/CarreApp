// The «Próxima parada» sheet: which induction it announces, and where the letter to the future self shows up.
import { describe, expect, it } from 'vitest'
import { pageSpecsOf, type MemberPassportData, type MemberRecord } from '../../src/components/MemberPassport'
import { codeAfter, nextInduction, type FutureLetters } from '../../src/lib/futureLetters'
import { indexOf } from '../../src/lib/passportIndex'

const record: MemberRecord = {
  id: 'r', passport_id: 'p', term_id: 't', role: 'runner', career: 'Ingeniería Civil', culture: 'egipcia', team_id: null, base_id: null, committee: 'caos', committee_lead: false,
  term: { id: 't', name: '2710', theme: 'mitologias', is_current: true, welcome: null },
}
const data = (future?: FutureLetters | null): MemberPassportData => ({ person: { id: 'p', username: 'ana', full_name: 'Ana', photo_path: null }, records: [record], stamps: [], context: [], future })
const sealed = { opens_in: '2730', written_at: '2026-12-31T10:00:00', opened: false, message: null }
const opened = { opens_in: '2710', written_at: '2026-05-01T10:00:00', opened: true, message: 'Hola' }

describe('the next induction', () => {
  it('follows the codes of the carreras: 2710, 2730, 2810', () => {
    expect([codeAfter('2710'), codeAfter('2730'), codeAfter('9930')]).toEqual(['2730', '2810', '0010'])
  })

  it('is the one the database says, or the one after the latest the person has', () => {
    expect(nextInduction({ next: '2810', letters: [] }, ['2710'])).toBe('2810')
    expect(nextInduction(null, ['2700', '2730', 'PRUEBA'])).toBe('2810')
    expect(nextInduction(null, [])).toBe('2730')
  })
})

describe('the letters to the future self in the booklet', () => {
  it('only an opened one has its own sheet, just before the ticket of the next induction', () => {
    const specs = pageSpecsOf(data({ next: '2730', letters: [opened, sealed] }))
    expect(specs.filter((s) => s.kind === 'past')).toHaveLength(1)
    const at = specs.findIndex((s) => s.kind === 'past')
    expect(specs[at + 1]).toEqual({ kind: 'blank', n: 0 })
    const last = indexOf(specs).at(-1)!
    expect(last.title).toBe('Lo que viene')
    expect(last.entries.map((e) => e.label)).toEqual(['Tu carta · 2710', 'Próxima parada', 'Páginas en blanco'])
  })

  it('without the migration the ticket is still there, with no letters', () => {
    expect(pageSpecsOf(data(null)).filter((s) => s.kind === 'past')).toHaveLength(0)
  })
})
