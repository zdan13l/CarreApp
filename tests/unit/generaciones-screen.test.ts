// The Generaciones screen: cards like the ones of Comités, the buttons of each one, and its members by nickname, each a link to Inductores.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { GenerationRow } from '../../src/lib/seals'
import { byYear, GeneracionesView } from '../../src/pages/admin/Generaciones'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const noop = () => {}
const row = (over: Partial<GenerationRow>): GenerationRow => ({ key: 'peluches', name: 'Peluches', term: '2610', sort_order: 1, kind: 'arch', ink: 2, source_file: null, shape: null, color: null, image_path: null, ...over })
const rows = [row({}), row({ key: 'sorpresa', name: 'Sorpresa', term: null, sort_order: 2, kind: null }), row({ key: 'mariposas', name: 'Mariposas', term: '2810', sort_order: 3, kind: null, shape: 'shield', color: '#8948d4' })]
const members = { peluches: [{ id: 'p1', name: 'Cami' }, { id: 'p2', name: 'Dani' }] }
const render = (over: Partial<Parameters<typeof GeneracionesView>[0]> = {}) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(GeneracionesView, { rows, members, busy: false, error: null, missing: false, onAdd: noop, onSave: noop, onRemove: noop, ...over })))

describe('the Generaciones screen', () => {
  it('has a bar to add a generation and one card per generation, in the look of Comités', () => {
    const page = render()
    expect(page).toContain('Agregar generación')
    expect(page).toContain('placeholder="Nombre de la nueva generación"')
    expect(page).toContain('placeholder="Entraron en 2810"')
    expect(page).not.toMatch(/Una generación nueva|Entró en/)
    expect(page).toContain('catalog-add')
    expect(page.match(/class="card committee-card generation-card"/g)).toHaveLength(3)
    expect(page).toContain('committee-grid generation-grid') // the same grid: cards of the same size
    expect(page).not.toMatch(/className="eyebrow"|gen-list/) // no old list
  })

  it('says when each one entered, and nothing about the state of its seal: it is the one everybody sees', () => {
    const page = render()
    expect(page).toMatch(/<small>Entraron en<\/small><b>2610<\/b>/)
    expect(page).toContain('Sin semestre de entrada')
    expect(page).not.toMatch(/Sello de siempre|Sello editado|Sin sello todavía|sello de siempre/)
  })

  it('goes from the oldest year to the newest, and the ones with no semester go last', () => {
    const list = [row({ key: 'c', name: 'C', term: '2710', sort_order: 1 }), row({ key: 'n', name: 'N', term: null, sort_order: 0 }), row({ key: 'a', name: 'A', term: '2510', sort_order: 3 }), row({ key: 'b', name: 'B', term: '2630', sort_order: 2 }), row({ key: 'b2', name: 'B2', term: '2610', sort_order: 9 })]
    expect([...list].sort(byYear).map((r) => r.key)).toEqual(['a', 'b2', 'b', 'c', 'n'])
    const page = render({ rows: list, members: {} })
    const order = ['>A<', '>B2<', '>B<', '>C<', '>N<'].map((n) => page.indexOf(`${n.slice(1, -1)}</a></h2>`))
    expect(order).toEqual([...order].sort((x, y) => x - y))
    expect(order.every((i) => i > 0)).toBe(true)
  })

  it('the members have one single line over them (the one under the head), not two', () => {
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.committee-head \+ \.committee-history \{[^}]*border-top: 0/)
  })

  it('the buttons: edit the name and the semester, the seal (a link to the workshop) and delete only an empty generation', () => {
    const page = render()
    expect(page).toContain('aria-label="Editar la generación Peluches"')
    expect(page).toContain('href="/admin/sellos?kind=generation&amp;ref=peluches"')
    expect(page).toContain('aria-label="Cambiar el sello de Mariposas"')
    expect(page).toContain('aria-label="Crear el sello de Sorpresa"')
    expect(page).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Eliminar la generación Peluches"/) // it has members
    expect(page).toMatch(/aria-label="Eliminar la generación Sorpresa"/)
    expect(page).not.toMatch(/<button[^>]*disabled=""[^>]*aria-label="Eliminar la generación Sorpresa"/)
  })

  it('shows the members by nickname, each one a link that opens them in Inductores', () => {
    const page = render()
    expect(page).toContain('Miembros')
    expect(page).toContain('href="/admin/inductores?persona=p1"')
    expect(page).toContain('href="/admin/inductores?persona=p2"')
    expect(page).toMatch(/>Cami<\/a>/)
    expect(page).toContain('Todavía nadie está en esta generación')
    expect(page).toContain('Nadie todavía')
  })

  it('editing a generation also changes its name, for everybody in it, in one step (0054)', () => {
    const src = read('src', 'pages', 'admin', 'Generaciones.tsx')
    expect(src).toMatch(/aria-label=\{`Nombre de la generación \$\{r\.name\}`\}/) // the name field of the edit form
    expect(src).toMatch(/rpc\('rename_generation', \{ p_key: r\.key, p_name: name \}\)/)
    expect(src).toContain('Falta aplicar la migración 0054')
    expect(src).not.toMatch(/no se puede cambiar después/)
    expect(read('supabase', 'migrations', '0054_renombrar_generacion.sql')).toContain('create or replace function public.rename_generation')
  })

  it('asks before deleting and keeps the semester check', () => {
    const src = read('src', 'pages', 'admin', 'Generaciones.tsx')
    expect(src).toContain('¿Eliminar la generación ${r.name}?')
    expect(src).toContain("'El semestre son 4 números, por ejemplo 2810.'")
    expect(src).toMatch(/passports'\)\.select\('id, full_name, nickname, generation'\)/)
    expect(src).toMatch(/nicknameOf\(r\.full_name, r\.nickname\)/)
  })

  it('the cards are the same size at rest', () => {
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.committee-grid:not\(:has\(\.committee-history\[open\]\)\) \{ grid-auto-rows: 1fr/)
  })
})
