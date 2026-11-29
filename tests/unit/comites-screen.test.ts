// The Comités screen: the free colour of a new committee, «Habilitado» / «Deshabilitado», and the history per induction by nickname, as chips.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { committeeColour, COMMITTEES, setCommittees } from '../../src/lib/committees'
import { ComitesView, nicknameOf, type CommitteeInduction } from '../../src/pages/admin/Comites'

const noop = () => {}
const history: Record<string, CommitteeInduction[]> = {
  clausura: [{ termId: 't3', term: '2710', theme: 'Mitologías', eventId: 'e3', coordis: ['Vale'], members: ['Cami', 'Dani'] }, { termId: 't2', term: '2630', theme: '', eventId: null, coordis: [], members: ['Gabo'] }],
}
const render = (committees = COMMITTEES) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ComitesView, { committees, people: { clausura: 3 }, history, busy: false, error: null, onAdd: noop, onSave: noop, onToggle: noop, onDelete: noop })))

describe('the Comités screen', () => {
  it('adds a committee with a colour chosen freely: no colour is preselected and the button waits for it', () => {
    const page = render()
    expect(page).toContain('type="color"')
    expect(page).toContain('Elegir color') // empty until the coordi picks one
    expect(page).not.toMatch(/Tinta \d/) // the five fixed inks are gone
    expect(page).not.toContain('ink-dot')
    expect(page).toMatch(/<button[^>]*disabled=""[^>]*title="Elige primero el color del comité"/)
  })

  it('says «Habilitado» for a committee that is offered and «Deshabilitado» for one that is not', () => {
    const page = render(COMMITTEES.map((c, i) => (i === 0 ? { ...c, active: false } : c)))
    expect(page).toContain('Habilitado')
    expect(page).toContain('Deshabilitado')
    expect(page).not.toMatch(/Se ofrece|Fuera de la oferta/)
  })

  it('the history shows who was there by nickname, as chips, the coordi first and in gold', () => {
    const page = render()
    expect(page).toContain('2710')
    expect(page).toContain('Mitologías')
    expect(page).toContain('3 personas')
    expect(page).toContain('1 persona')
    expect(page).toMatch(/person-chip lead[^>]*>.*Vale/)
    for (const n of ['Cami', 'Dani', 'Gabo']) expect(page).toContain(`>${n}<`)
    expect(page).toContain('Sin coordi')
    expect(page).not.toMatch(/Miembros ·/)
  })

  it('goes by the nickname, or by the first name when there is none', () => {
    expect(nicknameOf('Daniel Arturo Rodríguez Peña', 'Dani')).toBe('Dani')
    expect(nicknameOf('Daniel Arturo Rodríguez Peña', '  ')).toBe('Daniel')
    expect(nicknameOf('Daniel Arturo Rodríguez Peña', null)).toBe('Daniel')
    expect(nicknameOf(null, null)).toBe('—')
  })

  it('reads nicknames, not full names, in the history', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'Comites.tsx'), 'utf8')
    expect(src).toMatch(/from\('passports'\)\.select\('id, full_name, nickname'\)/)
    expect(src).toMatch(/nicknameOf\(x\.full_name, x\.nickname\)/)
  })
})

describe('the colour of a committee', () => {
  it('the ones with a logo keep the colour of the logo; a new one takes the colour the coordi chose; an old one its ink', () => {
    expect(committeeColour('meraki', 4, '#123456')).toBe('var(--committee-meraki)')
    expect(committeeColour('taller', 1, '#12ab9c')).toBe('#12ab9c')
    expect(committeeColour('viejo', 3, null)).toBe('var(--ink-3)')
    expect(committeeColour('viejo', 3)).toBe('var(--ink-3)')
  })

  it('setCommittees keeps only a well-formed #rrggbb colour (lower case)', () => {
    const base = { tagline: null, myth: null, ink: 1, active: true }
    const before = COMMITTEES.map((c) => ({ key: c.key, name: c.name, tagline: c.tagline, myth: c.myth, ink: c.ink, active: true }))
    try {
      setCommittees([{ ...base, key: 'uno', name: 'Uno', color: '#12AB9C' }, { ...base, key: 'dos', name: 'Dos', color: 'rojo' }, { ...base, key: 'tres', name: 'Tres' }])
      expect(COMMITTEES.map((c) => c.color)).toEqual(['#12ab9c', null, null])
    } finally {
      setCommittees(before)
    }
  })
})
