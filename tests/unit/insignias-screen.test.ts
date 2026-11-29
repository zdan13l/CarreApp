// The Insignias screen and the insignias section of the seal workshop: the general one and one per group, three to a row, no hand-made insignias.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { badgeImageProblem, badgeItems, GENERAL_BADGE, type BadgeRow } from '../../src/lib/badges'
import { SECTIONS, workshopLink } from '../../src/lib/sealElements'
import { InsigniasView } from '../../src/pages/admin/Insignias'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const groups = [{ id: 'g2', name: 'Sistemas', sort_order: 2 }, { id: 'g1', name: 'Tronicas', sort_order: 1 }, { id: 'g3', name: 'Arquitectura', sort_order: 3 }]
const careers = [{ name: 'Redes', group_id: 'g1' }, { name: 'Electrónica', group_id: 'g1' }, { name: 'Sistemas', group_id: 'g2' }]
const badge = (key: string, group_id: string | null, image_path: string | null = null): BadgeRow => ({ id: `b-${key}`, key, name: key, group_id, image_path, sort_order: 0 })
const badges = [badge('general', null), badge('tronicas', 'g1', 'badges/x.png'), badge('sistemas', 'g2'), badge('arquitectura', 'g3')]
const render = (items = badgeItems(groups, careers, badges)) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(InsigniasView, { items })))

describe('the list of insignias', () => {
  it('is the general one first and then one per group of careers, in the order of the groups, with their careers', () => {
    const items = badgeItems(groups, careers, badges)
    expect(items.map((i) => i.key)).toEqual([GENERAL_BADGE, 'tronicas', 'sistemas', 'arquitectura'])
    expect(items[0]).toMatchObject({ general: true, group: null, careers: [] })
    expect(items[1].careers).toEqual(['Electrónica', 'Redes']) // alphabetical
    expect(items[3].careers).toEqual([]) // a new group has no careers yet
  })

  it('a group whose insignia is not in the database yet still shows (migration 0055 pending)', () => {
    const items = badgeItems(groups, careers, [])
    expect(items).toHaveLength(4)
    expect(items.every((i) => i.badge === null)).toBe(true)
    expect(render(items)).toContain('migración 0055')
  })

  it('there is no way to create an insignia: it appears with its group', () => {
    const src = read('src', 'pages', 'admin', 'Insignias.tsx')
    expect(src).not.toMatch(/Crear una insignia|Crear insignia|from\('badges'\)\.insert|onSubmit/)
    expect(read('src', 'lib', 'badges.ts')).not.toMatch(/\.insert\(/)
  })
})

describe('the Insignias screen', () => {
  it('one card per insignia: the general one and one per group, each with its careers and a link to the workshop', () => {
    const page = render()
    expect(page.match(/class="card badge-card/g)).toHaveLength(4)
    expect(page).toContain('Insignia general')
    expect(page).toContain('Las carreras que no son ingenierías')
    for (const n of ['Tronicas', 'Sistemas', 'Arquitectura']) expect(page).toContain(`<h2>${n}</h2>`)
    expect(page).toContain('2 carreras')
    expect(page).toContain('Sin carreras todavía')
    expect(page).toMatch(/>Electrónica<\/li>/)
    expect(page).toContain('href="/admin/sellos?kind=badge&amp;ref=tronicas"')
    expect(page).toContain('Cambiar imagen') // Tronicas has its picture
    expect(page).toContain('Subir imagen')
    expect(page).not.toMatch(/Desactivar|Activar|Descripción|Quitar imagen/)
  })

  it('the cards are three to a row and the same size', () => {
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.badge-grid \{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)[^}]*grid-auto-rows: 1fr/)
    expect(css).toMatch(/@media \(max-width: 1100px\) \{ \.badge-grid \{ grid-template-columns: repeat\(2/)
  })
})

describe('the insignias in the seal workshop', () => {
  it('has its own section, global, where only the picture is given', () => {
    const section = SECTIONS.find((s) => s.kind === 'badge')
    expect(section).toMatchObject({ title: 'Insignias', perCarrera: false })
    expect(workshopLink('badge', null, 'general')).toBe('/admin/sellos?kind=badge&ref=general')
    const sellos = read('src', 'pages', 'admin', 'Sellos.tsx')
    expect(sellos).toMatch(/kind === 'badge'/)
    expect(sellos).toContain('BadgesSection')
    const section2 = read('src', 'components', 'BadgesSection.tsx')
    expect(section2).toContain('type="file"')
    expect(section2).toContain('Volver al dibujo de siempre')
    expect(section2).not.toMatch(/Crear|Borrar insignia|Eliminar/)
  })

  it('accepts a PNG, JPG or WebP of up to 2 MB', () => {
    expect(badgeImageProblem({ type: 'image/png', size: 1000 })).toBeNull()
    expect(badgeImageProblem({ type: 'image/webp', size: 2 * 1024 * 1024 })).toBeNull()
    expect(badgeImageProblem({ type: 'image/gif', size: 1000 })).toMatch(/PNG, JPG o WebP/)
    expect(badgeImageProblem({ type: 'image/png', size: 2 * 1024 * 1024 + 1 })).toMatch(/2 MB/)
  })
})
