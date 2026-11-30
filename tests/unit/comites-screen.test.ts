// The Comités screen: the free colour of a new committee, «Habilitado» / «Deshabilitado», and the history per induction by nickname, as chips.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { committeeColour, COMMITTEES, setCommittees } from '../../src/lib/committees'
import { ComitesView, inductorLink, nicknameOf, type CommitteeInduction } from '../../src/pages/admin/Comites'

const noop = () => {}
const p = (name: string) => ({ id: `p-${name}`, name })
const history: Record<string, CommitteeInduction[]> = {
  clausura: [{ termId: 't3', term: '2710', theme: 'Mitologías', eventId: 'e3', coordis: [p('Vale')], members: [p('Cami'), p('Dani')] }, { termId: 't2', term: '2630', theme: '', eventId: null, coordis: [], members: [p('Gabo')] }],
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

  it('every person of the history opens them in Inductores', () => {
    const page = render()
    expect(page).toMatch(/<a [^>]*href="\/admin\/inductores\?persona=p-Vale"[^>]*class="person-chip lead"|<a [^>]*class="person-chip lead"[^>]*href="\/admin\/inductores\?persona=p-Vale"/)
    for (const n of ['Cami', 'Dani', 'Gabo']) expect(page).toContain(`href="/admin/inductores?persona=p-${n}"`)
    expect(inductorLink('a b')).toBe('/admin/inductores?persona=a%20b')
    const inductores = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'Inductores.tsx'), 'utf8')
    expect(inductores).toMatch(/params\.get\('persona'\)/) // the list shows only that person, with a way back to all
    expect(inductores).toContain('Ver todos los inductores')
  })

  it('goes by the nickname, or by the first name when there is none', () => {
    expect(nicknameOf('Daniel Arturo Rodríguez Peña', 'Dani')).toBe('Dani')
    expect(nicknameOf('Daniel Arturo Rodríguez Peña', '  ')).toBe('Daniel')
    expect(nicknameOf('Daniel Arturo Rodríguez Peña', null)).toBe('Daniel')
    expect(nicknameOf(null, null)).toBe('—')
  })

  it('asks before disabling, before enabling and before deleting, with the words of the coordi', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'Comites.tsx'), 'utf8')
    expect(src).toContain('¿Deshabilitar el comité de ${c.name}?')
    expect(src).toContain('Deja de ofrecerse al registrar inductores y al armar una carrera, los pasaportes que ya tienen el comité lo conservan.')
    expect(src).toContain('¿Habilitar el comité de ${c.name}?') // enabling asks too
    expect(src).toContain('¿Eliminar el comité de ${c.name}?')
    expect(src).toContain('Sale del catálogo y de las carreras donde participaba, borrando toda su información. No se puede deshacer.')
  })

  it('the colour can be edited in every committee, also the six that come with a logo', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'Comites.tsx'), 'utf8')
    expect(src).not.toMatch(/\{!hasLogo\(c\.key\) && <ColorPick/)
    expect(src).toMatch(/<ColorPick value=\{color\} onChange=\{setColor\}/)
  })

  it('the history uses the font of the app for the year, the theme and the nicknames (no monospace)', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'index.css'), 'utf8')
    const start = css.indexOf('.history-list {')
    const block = css.slice(start, css.indexOf('.person-chip.none', start)) // the rules of the history: the year, the theme and the chips
    expect(block).toContain('.induction-year')
    expect(block).not.toMatch(/monospace|font-family/)
  })

  it('the cards of Comités, Carreras and Temáticas are the same size', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'index.css'), 'utf8')
    expect(css).toMatch(/\.catalog-groups \{[^}]*grid-auto-rows: 1fr/)
    expect(css).toMatch(/\.theme-grid \{[^}]*grid-auto-rows: 1fr/)
    expect(css).toMatch(/\.committee-grid:not\(:has\(\.committee-history\[open\]\)\) \{ grid-auto-rows: 1fr/)
    expect(css).toMatch(/\.committee-grid \{[^}]*align-items: stretch/)
  })

  it('reads nicknames, not full names, in the history', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'Comites.tsx'), 'utf8')
    expect(src).toMatch(/from\('passports'\)\.select\('id, full_name, nickname'\)/)
    expect(src).toMatch(/nicknameOf\(x\.full_name, x\.nickname\)/)
  })
})

describe('the colour of a committee', () => {
  it('a committee takes the colour the coordi chose, else the one of its logo, else its ink', () => {
    expect(committeeColour('meraki', 4, null)).toBe('var(--committee-meraki)')
    expect(committeeColour('meraki', 4, '#123456')).toBe('#123456') // any committee can be edited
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
