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
  ['Usuarios.tsx', 'Usuarios', 5, '¿Qué es un usuario de la carrera?'],
  ['Cruces.tsx', 'Cruces', 6, '¿Qué es un cruce?'],
]

describe('the eight steps', () => {
  it('Coordis y comités is the end of Inductores (step 7): it only shows what Inductores decided, with no explanation card and nothing to edit', () => {
    const src = read('src', 'pages', 'admin', 'CarreraComites.tsx')
    expect(src).not.toMatch(/<InfoBox|<select|type="checkbox"|\.update\(|\.insert\(|\.delete\(|PageTitle step=/)
    expect(read('src', 'pages', 'admin', 'Inductores.tsx')).toContain('<CarreraComitesSection records=')
    expect(read('src', 'pages', 'admin', 'CarreraInductoresView.tsx')).toContain('{after}')
  })
  it.each(STEPS)('%s: the title carries its step and the page opens with its explanation', (file, title, step, question) => {
    const src = read('src', 'pages', 'admin', file)
    expect(src).toContain(`<PageTitle step={${step}}>${title}</PageTitle>`)
    expect(src).toContain('<InfoBox')
    expect(src).toContain(question)
    expect(src).not.toMatch(/className="page-head"|<StepTag/) // no old header
  })

  it('inside a carrera Inductores has no explanation card; the global one keeps its own, and the words are in Pasaporte (step 8)', () => {
    const src = read('src', 'pages', 'admin', 'Inductores.tsx')
    const carrera = read('src', 'pages', 'admin', 'CarreraInductoresView.tsx')
    expect(carrera).toContain('<PageTitle step={7}>Inductores</PageTitle>')
    expect(carrera).not.toMatch(/<InfoBox|<textarea|type="checkbox"/)
    expect(read('src', 'pages', 'admin', 'CarreraPasaporte.tsx')).toContain('<PageTitle step={8}>Pasaporte</PageTitle>')
    expect(src).toContain('<CarreraInductoresView')
    expect(src).toContain('¿Qué es un inductor?')
    expect(read('src', 'pages', 'admin', 'CarreraInductores.tsx')).toContain('fixedTermId={event.term_id}')
  })

  it('the lists to add things are the gold bar of the other screens', () => {
    for (const f of ['CarreraTematica.tsx', 'Grupos.tsx', 'Bases.tsx']) expect(read('src', 'pages', 'admin', f), f).toContain('<AddBox') // a subtheme, a group and a base are added from the box above their list
    expect(read('src', 'pages', 'admin', 'Usuarios.tsx')).toContain('className="card user-card user-new"') // a user is created from the card on top of the page
  })

  it('every list is a grid of cards with a heading and its count, and the cards have the same rules as the other screens', () => {
    const css = read('src', 'index.css')
    for (const rule of ['.team-grid {', '.round-grid {', '.base-grid, .team-grid {', '.pc-editor {', '.add-box-fields {', '.user-grid {', '.user-new {', '.culture-grid {']) expect(css, rule).toContain(rule)
    expect(read('src', 'pages', 'admin', 'Grupos.tsx')).toContain('Los grupos')
    expect(read('src', 'pages', 'admin', 'Bases.tsx')).toContain('className="base-grid"')
    expect(read('src', 'pages', 'admin', 'Usuarios.tsx')).toContain('className="user-grid"')
  })
})

const team: TeamRow = { id: 't1', name: 'Mangos', photo_path: null, sort_order: 1, team_runners: [{ user_id: 'u1', is_gps_tracker: true }] } as TeamRow
const runners = [{ id: 'u1', username: 'prueba.c1', full_name: 'Corredor Mangos', role: 'runner' }, { id: 'u2', username: 'prueba.c8', full_name: 'Otro', role: 'runner' }] as Profile[]

describe('the group card', () => {
  it('shows its flight, what it has and lacks and who walks with it; it is edited in a window', () => {
    const page = html(createElement(TeamCard, { team, runners, free: runners.slice(1), onChange: noopAsync }))
    expect(page).toMatch(/class="card team-card( short)?"/) // short = it lacks something that blocks enabling the carrera
    expect(page).toContain('aria-label="Vuelo JV 200"')
    expect(page).toContain('Corredor Mangos')
    expect(page).toContain('GPS')
    expect(page).toContain('aria-label="1 corredor: listo. Abrir"')
    expect(page).toContain('Editar grupo')
    expect(page).not.toContain('Guardar grupo') // the form is in the window
    const src = read('src', 'pages', 'admin', 'Grupos.tsx')
    expect(src).toMatch(/aria-label=\{`Eliminar el grupo \$\{team\.name\}`\}/)
    expect(src).toMatch(/aria-label=\{`Quitar a \$\{who\}`\}/) // says who is taken out
    expect(src).toContain('<SealModal className="pc-window"')
    expect(src).not.toContain('<select')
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
    expect(done).toContain('class="card base-card"')
    expect(done).toContain('aria-label="Destino FAR"')
    expect(done).toContain('Lista: no le falta nada')
    expect(done).not.toMatch(/pc-check is-(bad|warn)/)
    expect(done).toContain('Editar base')
    expect(done).not.toContain('Guardar base') // the form is in the window of «Editar base»
  })

  it('a base with nothing shows every mark as missing', () => {
    const empty = baseCard(base({ location_photo_path: null, lat: null, lng: null, base_details: null, base_questions: [], base_staff: [] }))
    expect(empty).toContain('Le falta: foto, información, preguntas, mapa, usuario') // what exactly, not «algo»
    expect(empty.match(/pc-check is-bad/g)).toHaveLength(3) // photo, info and questions block enabling the carrera
    expect(empty.match(/pc-check is-warn/g)).toHaveLength(2) // the map and the user of the base are only recommended
    for (const mark of ['Foto', 'Información', 'Preguntas 0/5', 'Mapa', 'Usuario']) expect(empty).toContain(`aria-label="${mark}: falta. Abrir"`)
    expect(baseCard(base({ base_questions: base().base_questions.slice(0, 4) }))).toContain('Preguntas<b>4/5</b>')
  })

  it('is edited in a window with tabs: the place, its questions, the map and who is there', () => {
    const src = read('src', 'pages', 'admin', 'Bases.tsx')
    for (const section of ['El lugar', 'Preguntas', 'Ubicación en el mapa', 'Inductores de la base', 'Guardar base', 'Eliminar base']) expect(src, section).toContain(section)
    expect(src).toContain('<SealModal')
    expect(src).toContain('role="tablist"')
    expect(src).not.toContain('<select') // the accounts are chosen in a window, like everywhere else
  })
})

describe('the round card', () => {
  it('only shows the round: its count and its cruces, nothing to add or delete by hand', () => {
    const match = { id: 'm1', round_number: 1, base_id: 'b1', team_a: 'a', team_b: 'b', status: 'pending', arrived_at: null } as MatchRow
    const page = html(createElement(RoundCard, { round: 1, matches: [match], teams: [{ id: 'a', name: 'Mangos' }, { id: 'b', name: 'Fresas' }], teamName: new Map([['a', 'Mangos'], ['b', 'Fresas']]), baseName: new Map([['b1', 'Faro']]) }))
    expect(page).toContain('class="card round-card"')
    expect(page).toContain('<h2>Ronda 1</h2>')
    expect(page).toContain('1 cruce<')
    expect(page).toContain('Mangos')
    expect(page).not.toContain('Borrar cruce')
    expect(page).not.toContain('Agregar cruce')
  })
})
