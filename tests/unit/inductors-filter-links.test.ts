// The names of a group of careers, a generation and the careers under an insignia open Inductores with those filters already chosen.
import fs from 'node:fs'
import path from 'node:path'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { badgeItems } from '../../src/lib/badges'
import { careerId, filtersFromParams, inductorsFilterLink, NO_FILTERS, passesFilters } from '../../src/lib/inductors'
import type { GenerationRow } from '../../src/lib/seals'
import { GeneracionesView } from '../../src/pages/admin/Generaciones'
import { InsigniasView } from '../../src/pages/admin/Insignias'
import { ProgramasView } from '../../src/pages/admin/Programas'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const noop = () => {}
const html = (el: ReactElement) => renderToStaticMarkup(createElement(MemoryRouter, null, el))

describe('the address that opens Inductores with filters', () => {
  it('carries every career and the generation, and reads them back', () => {
    const link = inductorsFilterLink({ careers: ['Electrónica', 'Ingeniería Mecatrónica'], generation: 'peluches' })
    expect(link.startsWith('/admin/inductores?')).toBe(true)
    const params = new URL(link, 'http://x.test').searchParams
    expect(params.getAll('carrera')).toEqual(['Electrónica', 'Ingeniería Mecatrónica'])
    expect(params.get('generacion')).toBe('peluches')
    expect(filtersFromParams(params)).toEqual({ ...NO_FILTERS, careers: ['electronica', 'mecatronica'], generations: ['peluches'] }) // by what the career IS
    expect(inductorsFilterLink({})).toBe('/admin/inductores')
    expect(filtersFromParams(new URLSearchParams('persona=abc'))).toBeNull() // another kind of link: no filters
    expect(filtersFromParams(new URLSearchParams('carrera=&generacion=%20'))).toBeNull()
  })

  it('the careers of a group add up: somebody from any of them passes', () => {
    const f = filtersFromParams(new URLSearchParams('carrera=Electrónica&carrera=Redes'))!
    const pass = (career: string | null) => passesFilters(f, { state: 'active', career })
    expect(pass('Electrónica')).toBe(true)
    expect(pass('Redes')).toBe(true)
    expect(pass('Civil')).toBe(false)
    expect(pass(null)).toBe(false)
  })

  it('a career is the same however it was written: the links of the catalog find the people of the old passports', () => {
    expect(careerId('Ingeniería de Sistemas')).toBe('sistemas')
    expect(careerId('Sistemas')).toBe('sistemas')
    expect(careerId('Ingeniería Industrial')).toBe(careerId('Industrial'))
    expect(careerId('Ingeniería Mecánica')).toBe(careerId('Mecánica'))
    expect(careerId('  INGENIERÍA   CIVIL ')).toBe(careerId('Civil'))
    expect(careerId('Bioingeniería')).toBe('bioingenieria') // «Bioingeniería» is not «Ingeniería …»: it keeps its word
    expect(careerId(null)).toBe('')
    for (const [catalog, saved] of [['Sistemas', 'Ingeniería de Sistemas'], ['Industrial', 'Ingeniería Industrial'], ['Mecánica', 'Ingeniería Mecánica'], ['Civil', 'Ingeniería Civil'], ['Redes', 'Redes']]) {
      const f = filtersFromParams(new URLSearchParams(inductorsFilterLink({ careers: [catalog] }).split('?')[1]))!
      expect(passesFilters(f, { state: 'active', career: saved }), `${catalog} / ${saved}`).toBe(true)
      expect(passesFilters(f, { state: 'active', career: 'Mecatrónica' }), catalog).toBe(false)
    }
    expect(passesFilters({ ...NO_FILTERS, careers: ['Ingeniería de Sistemas'] }, { state: 'active', career: 'Sistemas' })).toBe(true) // and the other way round
  })

  it('Inductores applies them once and cleans the address, and offers a career a link chose even if nobody has it', () => {
    const src = read('src', 'pages', 'admin', 'Inductores.tsx')
    expect(src).toContain('filtersFromParams(params)')
    expect(src).toMatch(/setFilters\(from\)/)
    expect(src).toMatch(/next\.delete\('carrera'\); next\.delete\('generacion'\)/)
    expect(src).toMatch(/\.\.\.filters\.careers\.map\(careerId\)\]\)\]/) // one option per career, whatever way it was written
  })
})

describe('the links', () => {
  const groups = [{ id: 'g1', name: 'Tronicas', sort_order: 1 }, { id: 'g2', name: 'Vacío', sort_order: 2 }]
  const careers = [{ id: 'c1', name: 'Redes', group_id: 'g1' }, { id: 'c2', name: 'Electrónica', group_id: 'g1' }]

  it('the name of a group of careers opens its careers; a group with none is only text', () => {
    const page = html(createElement(ProgramasView, { groups, careers, themes: [], badges: [], busy: false, error: null, tab: 'careers', onTab: noop, onAddGroup: noop, onSaveGroup: noop, onRemoveGroup: noop, onAddCareer: noop, onRenameCareer: noop, onMoveCareer: noop, onRemoveCareer: noop, onAddTheme: noop, onRenameTheme: noop, onRemoveTheme: noop }))
    expect(page).toContain('href="/admin/inductores?carrera=Redes&amp;carrera=Electr%C3%B3nica"') // every career of the group
    expect(page).toMatch(/<h2><a [^>]*>Tronicas<\/a><\/h2>/)
    expect(page).toContain('<h2>Vacío</h2>')
  })

  it('the name of a generation opens its members filtered by that generation', () => {
    const row = (key: string, name: string): GenerationRow => ({ key, name, term: '2610', sort_order: 1, kind: 'arch', ink: 2, source_file: null, shape: null, color: null, image_path: null })
    const page = html(createElement(GeneracionesView, { rows: [row('peluches', 'Peluches')], members: {}, busy: false, error: null, missing: false, onAdd: noop, onSave: noop, onRemove: noop }))
    expect(page).toContain('href="/admin/inductores?generacion=peluches"')
    expect(page).toMatch(/<h2><a [^>]*>Peluches<\/a><\/h2>/)
  })

  it('under each insignia, every career and the count open Inductores filtered by career', () => {
    const page = html(createElement(InsigniasView, { items: badgeItems(groups, careers, []) }))
    expect(page).toMatch(/<li><a [^>]*class="person-chip"[^>]*>Redes<\/a><\/li>|<li><a [^>]*href="[^"]*carrera=Redes"[^>]*class="person-chip"/)
    expect(page).toContain('carrera=Redes"')
    expect(page).toContain('carrera=Electr%C3%B3nica"')
    expect(page).toMatch(/<a [^>]*href="[^"]*carrera=Electr%C3%B3nica&amp;carrera=Redes"[^>]*>2 carreras<\/a>/) // the count: all of them
    expect(page).not.toMatch(/<a [^>]*>Sin carreras todavía<\/a>/) // a group with none has nothing to open
  })
})
