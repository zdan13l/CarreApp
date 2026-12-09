// The eight steps inside a carrera, in the style of the global screens: a title with its step, an explanation (InfoBox), the bars and cards.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { BaseRow, MatchRow, Profile, TeamRow } from '../../src/types'
import { BaseCard } from '../../src/pages/admin/Bases'
import { TeamCard } from '../../src/pages/admin/Grupos'
import { RoundCard } from '../../src/pages/admin/Cruces'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const html = (el: Parameters<typeof createElement>[0] extends never ? never : ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(MemoryRouter, null, el))
const noopAsync = async () => {}

const STEPS: [string, string, number, string][] = [
  ['Carrera.tsx', 'Configuración', 1, '¿Qué se configura aquí?'],
  ['CarreraTematica.tsx', 'Temática', 2, '¿Qué es la temática de una carrera?'],
  ['Grupos.tsx', 'Grupos participantes', 3, '¿Qué es un grupo participante?'],
  ['Bases.tsx', 'Bases', 4, '¿Qué es una base?'],
  ['Cruces.tsx', 'Cruces', 5, '¿Qué es un cruce?'],
  ['Usuarios.tsx', 'Usuarios', 8, '¿Qué es un usuario de la carrera?'],
]

describe('the eight steps', () => {
  it('Coordis y comités (step 7) only shows what Inductores decided: no explanation card, nothing to edit', () => {
    const src = read('src', 'pages', 'admin', 'CarreraComites.tsx')
    expect(src).toContain('<PageTitle step={7}>Coordis y comités</PageTitle>')
    expect(src).not.toMatch(/<InfoBox|<select|type="checkbox"|\.update\(|\.insert\(|\.delete\(/)
  })
  it.each(STEPS)('%s: the title carries its step and the page opens with its explanation', (file, title, step, question) => {
    const src = read('src', 'pages', 'admin', file)
    expect(src).toContain(`<PageTitle step={${step}}>${title}</PageTitle>`)
    expect(src).toContain('<InfoBox')
    expect(src).toContain(question)
    expect(src).not.toMatch(/className="page-head"|<StepTag/) // no old header
  })

  it('Inductores explains itself inside a carrera too (step 6), and the global one keeps its own', () => {
    const src = read('src', 'pages', 'admin', 'Inductores.tsx')
    const carrera = read('src', 'pages', 'admin', 'CarreraInductoresView.tsx')
    expect(carrera).toContain('<PageTitle step={6}>Inductores</PageTitle>')
    expect(carrera).toContain('¿Quiénes son los inductores de una carrera?')
    expect(src).toContain('<CarreraInductoresView')
    expect(src).toContain('¿Qué es un inductor?')
    expect(read('src', 'pages', 'admin', 'CarreraInductores.tsx')).toContain('fixedTermId={event.term_id}')
  })

  it('the lists to add things are the gold bar of the other screens', () => {
    expect(read('src', 'pages', 'admin', 'Grupos.tsx')).toContain('className="card team-card team-new"') // a group is added as the last card of its grid
    expect(read('src', 'pages', 'admin', 'Bases.tsx')).toContain('className="card seal-card base-new"') // a base is added as the last card of its grid
    expect(read('src', 'pages', 'admin', 'CarreraTematica.tsx')).toContain('className="card sub-card sub-add"') // a subtheme is added as the last card of its grid, like the new carrera
    expect(read('src', 'pages', 'admin', 'Usuarios.tsx')).toContain('className="card user-card user-new"') // a user is created from the last card of its grid
    expect(read('src', 'pages', 'admin', 'CarreraInductoresView.tsx')).toContain('className="card inductor-card inductor-new"') // a person joins the carrera from the last card of its grid
  })

  it('every list is a grid of cards with a heading and its count, and the cards have the same rules as the other screens', () => {
    const css = read('src', 'index.css')
    for (const rule of ['.team-grid {', '.round-grid {', '.base-editor {', '.user-grid {', '.user-new {', '.culture-grid {']) expect(css, rule).toContain(rule)
    expect(read('src', 'pages', 'admin', 'Grupos.tsx')).toContain('Los grupos')
    expect(read('src', 'pages', 'admin', 'Bases.tsx')).toContain('seal-grid base-grid')
    expect(read('src', 'pages', 'admin', 'Usuarios.tsx')).toContain('className="user-grid"')
  })
})

const team: TeamRow = { id: 't1', name: 'Mangos', photo_path: null, sort_order: 1, team_runners: [{ user_id: 'u1', is_gps_tracker: true }] } as TeamRow
const runners = [{ id: 'u1', username: 'prueba.c1', full_name: 'Corredor Mangos', role: 'runner' }, { id: 'u2', username: 'prueba.c8', full_name: 'Otro', role: 'runner' }] as Profile[]

describe('the group card', () => {
  it('the name, the delete icon and the runners, with the buttons as icons that say what they do', () => {
    const page = html(createElement(TeamCard, { team, runners, free: runners.slice(1), onChange: noopAsync }))
    expect(page).toMatch(/class="card team-card( short)?"/) // short = it still lacks its photo or a runner
    expect(page).toContain('aria-label="Eliminar el grupo Mangos"')
    expect(page).not.toMatch(/>\s*Eliminar grupo\s*</) // the old text button is gone
    expect(page).toContain('Corredor Mangos')
    expect(page).toContain('GPS')
    expect(page).toMatch(/aria-label="Quitar a [^"]+"/) // says who is taken out
  })
})

const base = (over: Partial<BaseRow> = {}): BaseRow => ({
  id: 'b1', name: 'Faro', location_photo_path: '/campus.jpg', lat: 4.6, lng: -74.06, sort_order: 1,
  base_details: { info: 'Equilibrio con vasos.' } as BaseRow['base_details'],
  base_questions: [1, 2, 3, 4, 5].map((n) => ({ id: `q${n}`, base_id: 'b1', position: n, question: `P${n}`, answer: `R${n}` })) as BaseRow['base_questions'],
  base_staff: [{ user_id: 'u1' }],
  ...over,
})
const baseCard = (b: BaseRow) => html(createElement('ul', null, createElement(BaseCard, { base: b, staff: [], taken: new Set<string>(), onChange: noopAsync })))

describe('the base card', () => {
  it('closed it says what the base has and what is missing; a complete one says so', () => {
    const done = baseCard(base())
    expect(done).toContain('class="card seal-card"')
    expect(done).toContain('Destino FAR')
    expect(done).toContain('Lista: no le falta nada')
    expect(done).not.toContain('warn-tone')
    expect(done).toContain('Editar base')
    expect(done).not.toContain('Guardar base') // the form opens with the card
  })

  it('a base with nothing shows every chip as missing', () => {
    const empty = baseCard(base({ location_photo_path: null, lat: null, lng: null, base_details: null, base_questions: [], base_staff: [] }))
    expect(empty).toContain('Le falta: foto, información, preguntas, mapa, usuario') // what exactly, not «algo»
    expect(empty.match(/badge danger-tone/g)).toHaveLength(3) // photo, info and questions block enabling the carrera
    expect(empty.match(/badge warn-tone/g)).toHaveLength(2) // the map and the user of the base are only recommended
    for (const chip of ['Foto', 'Información', 'Preguntas 0/5', 'Mapa', 'Usuario']) expect(empty).toContain(`>${chip}<`)
    expect(baseCard(base({ base_questions: base().base_questions.slice(0, 4) }))).toContain('Preguntas 4/5')
  })

  it('opens in place over the whole row, with the form in boxes', () => {
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.seal-card\.open \{ grid-column: 1 \/ -1/)
    const src = read('src', 'pages', 'admin', 'Bases.tsx')
    for (const section of ['El lugar', 'Preguntas', 'Ubicación en el mapa', 'Inductores de la base', 'Guardar base', 'Eliminar base']) expect(src, section).toContain(section)
  })
})

describe('the round card', () => {
  it('a card per round with its count, and the buttons of each match as icons', () => {
    const match = { id: 'm1', round_number: 1, base_id: 'b1', team_a: 'a', team_b: 'b', status: 'pending', arrived_at: null } as MatchRow
    const page = html(createElement(RoundCard, { round: 1, matches: [match], allMatches: [match], teams: [{ id: 'a', name: 'Mangos' }, { id: 'b', name: 'Fresas' }, { id: 'c', name: 'Uvas' }, { id: 'd', name: 'Limones' }], bases: [{ id: 'b1', name: 'Faro' }, { id: 'b2', name: 'Mercado' }], teamName: new Map([['a', 'Mangos'], ['b', 'Fresas']]), baseName: new Map([['b1', 'Faro']]), eventId: 'e', busy: false, onChange: noopAsync }))
    expect(page).toContain('class="card round-card"')
    expect(page).toContain('<h2>Ronda 1</h2>')
    expect(page).toContain('1 cruce<')
    expect(page).toContain('Mangos')
    expect(page).toContain('aria-label="Borrar cruce"')
    expect(page).toContain('Agregar cruce')
  })
})
