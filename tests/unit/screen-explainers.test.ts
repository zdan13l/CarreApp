// The explanation at the top of each global screen, and the free colour of a group of careers.
import fs from 'node:fs'
import path from 'node:path'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { badgeItems } from '../../src/lib/badges'
import { COMMITTEES } from '../../src/lib/committees'
import { toneColourOf, toneOf } from '../../src/lib/groupTone'
import { ComitesView } from '../../src/pages/admin/Comites'
import { GeneracionesView } from '../../src/pages/admin/Generaciones'
import { InsigniasView } from '../../src/pages/admin/Insignias'
import { ProgramasView } from '../../src/pages/admin/Programas'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const noop = () => {}
const html = (el: ReactElement) => renderToStaticMarkup(createElement(MemoryRouter, null, el))

const groups = [{ id: 'g1', name: 'Tronicas', sort_order: 1 }, { id: 'g2', name: 'Sistemas', sort_order: 2, color: '#12ab9c' }]
const careers = [{ id: 'c1', name: 'Redes', group_id: 'g1' }]
const programas = (tab: 'careers' | 'themes') =>
  html(createElement(ProgramasView, { groups, careers, themes: [], badges: [], busy: false, error: null, tab, onTab: noop, onAddGroup: noop, onSaveGroup: noop, onRemoveGroup: noop, onAddCareer: noop, onRenameCareer: noop, onMoveCareer: noop, onRemoveCareer: noop, onAddTheme: noop, onRenameTheme: noop, onRemoveTheme: noop }))

describe('every global screen says what its things are', () => {
  it('Carreras: what a group of careers is, covering every engineering', () => {
    const page = programas('careers')
    expect(page).toContain('class="card info-box"')
    expect(page).toContain('¿Qué es un grupo de carreras?')
    expect(page).toContain('están todas las carreras de ingeniería')
    expect(page).toContain('cada una pertenece a un solo grupo')
  })

  it('Temáticas: what an induction theme is', () => {
    const page = programas('themes')
    expect(page).toContain('¿Qué es una temática de inducción?')
    expect(page).toContain('un universo que la envuelve')
    expect(page).toContain('queda ligada a esa carrera')
    expect(page).not.toContain('¿Qué es un grupo de carreras?') // each tab has its own
  })

  it('Generaciones: what a generation is', () => {
    const page = html(createElement(GeneracionesView, { rows: [], members: {}, busy: false, error: null, missing: false, onAdd: noop, onSave: noop, onRemove: noop }))
    expect(page).toContain('¿Qué es una generación?')
    expect(page).toContain('el semestre en que entró')
    expect(page).toContain('es permanente')
  })

  it('Comités: what a committee is', () => {
    const page = html(createElement(ComitesView, { committees: COMMITTEES, people: {}, history: {}, busy: false, error: null, onAdd: noop, onSave: noop, onToggle: noop, onDelete: noop }))
    expect(page).toContain('¿Qué es un comité?')
    expect(page).toContain('uno o a más comités')
    expect(page).toContain('que llevan el logo dorado')
  })

  it('Insignias: what an insignia is and why it is the Cruz San Pedro Claver', () => {
    const page = html(createElement(InsigniasView, { items: badgeItems(groups, [], []) }))
    expect(page).toContain('¿Qué es una insignia?')
    expect(page).toContain('Se representa con la Cruz San Pedro Claver')
    expect(page).toContain('la distinción de la Javeriana que honra el servicio a los demás')
    expect(page).toContain('el saber vale por lo que se pone al servicio de otros')
  })

  it('Inductores keeps its own, through the same component', () => {
    const src = read('src', 'pages', 'admin', 'Inductores.tsx')
    expect(src).toContain('<InfoBox')
    expect(src).toContain('¿Qué es un inductor?')
    expect(src).not.toContain('<details className="card info-box">')
  })
})

describe('the colour of a group of careers', () => {
  it('the one the coordi chose wins over the tone it had', () => {
    expect(toneOf(groups, groups[1])).toEqual({ style: { '--accent': '#12ab9c' } })
    expect(toneColourOf(groups, groups[1])).toBe('#12ab9c')
    expect(toneOf(groups, groups[0], () => 'tronicas').className).toBe('tone-tronicas') // without one it keeps its own
    expect(toneColourOf(groups, groups[0], () => 'tronicas')).toBe('var(--tone-red)')
  })

  it('a group with a colour does not take a place in the tones that go to the new groups', () => {
    const list = [{ id: 'a', name: 'Uno', color: '#112233' }, { id: 'b', name: 'Dos' }, { id: 'c', name: 'Tres' }]
    expect(toneOf(list, list[1]).style).toEqual({ '--accent': 'var(--tone-purple)' })
    expect(toneOf(list, list[2]).style).toEqual({ '--accent': 'var(--tone-teal)' })
  })

  it('is chosen in the add bar (nothing preselected) and in the edit form of each group', () => {
    const add = programas('careers')
    expect(add).toContain('aria-label="Color del grupo nuevo"')
    expect(add).toContain('Elegir color')
    expect(add).toMatch(/<button[^>]*disabled=""[^>]*title="Elige primero el color del grupo"/)
    const src = read('src', 'pages', 'admin', 'Programas.tsx')
    expect(src).toMatch(/<ColorPick value=\{color\} onChange=\{setColor\}/)
    expect(src).toContain('Falta aplicar la migración 0056')
    expect(src).toMatch(/select\('id, name, sort_order, color'\)/)
    expect(read('supabase', 'migrations', '0056_color_del_grupo.sql')).toContain('add column if not exists color text')
  })

  it('shows in the cards of Insignias and Sellos, and the general insignia wears the flag of the University', () => {
    const page = html(createElement(InsigniasView, { items: badgeItems(groups, careers, []) }))
    expect(page).toContain('--accent:#12ab9c') // Sistemas, with the colour chosen
    expect(page).toContain('card badge-card general')
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.badge-card\.general::before \{[^}]*var\(--puj-yellow\)[^}]*var\(--puj-white\)[^}]*var\(--puj-blue\)/)
    expect(read('src', 'pages', 'admin', 'Sellos.tsx')).toMatch(/select\('id, name, color'\)/)
  })
})
