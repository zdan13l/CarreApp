// The collection of committee stamps of a person: one per induction in a committee, the oldest first, six to a sheet.
import { describe, expect, it } from 'vitest'
import { committeeStampsOf, stampArtOf, stampSheetsOf, STAMPS_PER_SHEET } from '../../src/lib/committeeStamps'
import { committeeOf, COMMITTEES } from '../../src/lib/committees'

const record = (term: string, committee: string | null, extra: { committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[] } = {}) => ({ term: { name: term }, committee, ...extra })

describe('the stamps of the committees', () => {
  it('are one per induction and committee, the oldest first, and remember who coordinated', () => {
    // the records of a passport come the newest first
    const stamps = committeeStampsOf([record('2810', 'carrera', { committee_lead: true, extra_committees: ['caos'] }), record('2730', null), record('2710', 'caos')])
    expect(stamps).toEqual([
      { committee: 'caos', term: '2710', lead: false },
      { committee: 'carrera', term: '2810', lead: true },
      { committee: 'caos', term: '2810', lead: false },
    ])
  })

  it('leave the committees still to live on the sheet, all of them for who was never in one', () => {
    const [none] = stampSheetsOf([record('2710', null)])
    expect(none.stamps).toEqual([])
    expect(none.others?.map((c) => c.key)).toEqual(COMMITTEES.map((c) => c.key))
    const [some] = stampSheetsOf([record('2710', 'meraki')])
    expect(some.others?.map((c) => c.key)).not.toContain('meraki')
    expect(some.others).toHaveLength(COMMITTEES.length - 1)
  })

  it('fill a second sheet after six, and only the last one shows the others', () => {
    const many = Array.from({ length: STAMPS_PER_SHEET + 2 }, (_, i) => record(String(3000 - i), 'caos'))
    const sheets = stampSheetsOf(many)
    expect(sheets.map((s) => s.stamps.length)).toEqual([6, 2])
    expect(sheets[0].others).toBeNull()
    expect(sheets[1].others).toHaveLength(COMMITTEES.length - 1)
  })

  it('print the drawing of the logo without its name, and the initial for a committee without one', () => {
    expect(stampArtOf(committeeOf('meraki')!)).toEqual({ href: '/comites/meraki-blanco-sin-nombre.svg', kind: 'logo' })
    expect(stampArtOf({ ...committeeOf('meraki')!, key: 'convivencia', logoPath: null })).toBeNull()
  })
})
