// The index of the passport: the pages grouped by chapter (identity, committees, one chapter per induction, what comes), each page with its name.
import { describe, expect, it } from 'vitest'
import { pageSpecsOf, type MemberPassportData, type MemberRecord } from '../../src/components/MemberPassport'
import { indexOf, pageLabel } from '../../src/lib/passportIndex'

const term = (name: string, theme = 'mitologias') => ({ id: `t${name}`, name, theme, is_current: true, welcome: null })
const record = (name: string, extra: Partial<MemberRecord> = {}): MemberRecord => ({
  id: `r${name}`, passport_id: 'p', term_id: `t${name}`, role: 'runner', career: 'Ingeniería Civil', culture: 'egipcia', team_id: null, base_id: null, committee: 'caos', committee_lead: false,
  term: term(name), ...extra,
})
const data = (records: MemberRecord[]): MemberPassportData => ({ person: { id: 'p', username: 'ana', full_name: 'Ana', photo_path: null }, records, stamps: [], context: [] })

describe('the index of the passport', () => {
  it('cuts the booklet into chapters: identity, committees, milestones, one per induction (newest first) and what comes', () => {
    const sections = indexOf(pageSpecsOf(data([record('2720'), record('2710')])))
    expect(sections.map((s) => s.title)).toEqual(['Tu identidad', 'Los comités', 'Los hitos', 'Inducción 2720', 'Inducción 2710', 'Lo que viene'])
    expect(sections[3].subtitle).toBe('Temática Mitologías')
  })

  it('every page is in the index once, at its position, and the blank ones are a single line', () => {
    const specs = pageSpecsOf(data([record('2710')]))
    const entries = indexOf(specs).flatMap((s) => s.entries)
    const pages = entries.map((e) => e.page)
    expect(pages).toEqual([...pages].sort((a, b) => a - b))
    expect(new Set(pages).size).toBe(pages.length)
    expect(entries.filter((e) => e.label === 'Próxima parada')).toHaveLength(1) // the secret ticket of the next induction
    expect(entries.filter((e) => e.label === 'Páginas en blanco')).toHaveLength(1)
    expect(entries.length).toBe(specs.filter((s) => s.kind !== 'blank').length + 2)
  })

  it('names the pages of an induction in the order they come', () => {
    const specs = pageSpecsOf(data([record('2710')]))
    const section = indexOf(specs).find((s) => s.title === 'Inducción 2710')!
    expect(section.entries.map((e) => e.label)).toEqual([
      'Portada de la inducción',
      'Palabras de los coordis para sus inductores',
      'Tu subtemática',
      'Tu comité · Caos',
      'Palabras de su coordi para Caos',
      'Tu grupo',
      'Sellos · página 1',
      'Sellos · página 2',
      'Cierre de la inducción',
    ])
  })

  it('a base inductor has «Tu base» and a coordinator «Tu Carrera»', () => {
    expect(pageLabel({ kind: 'team', record: record('2710', { role: 'base' }) })).toBe('Tu base')
    expect(pageLabel({ kind: 'team', record: record('2710', { role: 'coordinator' }) })).toBe('Tu Carrera')
  })
})
