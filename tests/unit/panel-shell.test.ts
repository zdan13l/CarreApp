import { COMMITTEES } from '../../src/lib/committees'
// The shell of the coordi's panel: one menu that shows ONE level at a time, follows the life of the carrera, and the seal workshop rules.
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AdminNav, { CARRERA_TABS, GLOBAL_TABS, groupOpenIn, type NavEvent } from '../../src/pages/admin/AdminNav'
import { SECTIONS, sectionOf, workshopLink } from '../../src/lib/sealElements'
import { TravelLegsView } from '../../src/pages/admin/TravelTimes'
import { ConfigHero } from '../../src/pages/admin/Carrera'
import { TematicaView, themeIssues } from '../../src/pages/admin/CarreraTematica'
import { GruposView, teamIssues } from '../../src/pages/admin/Grupos'
import AssignedPeople from '../../src/components/AssignedPeople'
import { groupAssigned } from '../../src/lib/assignedPeople'
import { BaseCard, BasesView, baseChecks, baseIssues } from '../../src/pages/admin/Bases'
import { CrucesView, roundCapacity, scheduleIssues } from '../../src/pages/admin/Cruces'
import { routeOf } from '../../src/lib/schedule'
import { stepOfIssue } from '../../src/components/PrepSteps'
import { CarreraComitesView, committeeIssues, shownCommittees, withoutCommittee, type Rec } from '../../src/pages/admin/CarreraComites'
import { UsuariosView, userIssues, type UserBase, type UserTeam } from '../../src/pages/admin/Usuarios'
import { placeUsername, suggestUsers } from '../../src/lib/userSuggestions'
import { CarreraInductoresView, inductorIssues } from '../../src/pages/admin/CarreraInductoresView'
import { CarreraPasaporteView, slotsOf } from '../../src/pages/admin/CarreraPasaporte'
import { authorsFor, careerGroupOf, emptyLetter, lettersOf, signatureOf, signedName, signOff, type Candidate, type PassportWord } from '../../src/lib/passportWords'
import { committeePatch, toggledCommittee, toggledLead } from '../../src/lib/inductors'
import { PlaceOptions, withWho } from '../../src/components/PlacePicker'
import type { PersonRow } from '../../src/pages/admin/Inductores'
import { allCommittees } from '../../src/lib/committees'
import type { BaseRow, MatchRow, Profile } from '../../src/types'
import type { EventPhase } from '../../src/types'
import { rootPath } from '../static/helpers'
import { gapsOfSentences, gapText } from '../../src/lib/gaps'

const read = (p: string) => fs.readFileSync(rootPath(p), 'utf8')
const event = (phase: EventPhase): NavEvent => ({ id: 'e1', name: 'Carrera 2710', code: '2710', phase })
const menu = (ev: NavEvent | null, path = '/admin') => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(AdminNav, { event: ev, onSignOut: () => {} })))

describe('inside a carrera the menu shows only that carrera', () => {
  it('the global administration is not shown (nor its pages), and there is a way back to all the carreras', () => {
    const html = menu(event('disabled'), '/admin/carreras/e1')
    expect(html).not.toContain('Administración global')
    for (const g of GLOBAL_TABS) expect(html).not.toContain(`href="${g.to}"`)
    expect(html).toContain('Todas las carreras')
    expect(html).toContain('Carrera 2710')
  })
  it('outside a carrera it shows the carreras and the global administration, but not the sections of a carrera', () => {
    const html = menu(null)
    expect(html).toContain('Administración global')
    for (const g of GLOBAL_TABS) expect(html).toContain(`href="${g.to}"`)
    expect(html).not.toContain('Preparación')
  })
  it('on phones the bottom bar inside a carrera has no Global button', () => {
    expect(menu(event('started'), '/admin/carreras/e1')).not.toContain('>Global<')
    expect(menu(null)).toContain('>Global<')
  })
})

describe('the menu follows the life of the carrera (preparation → running)', () => {
  const prep = CARRERA_TABS.filter((t) => t.group === 'prep')
  const live = CARRERA_TABS.filter((t) => t.group === 'live')
  const has = (html: string, label: string) => html.includes(`<span>${label}</span>`)

  it('Preparación comes in the order it is done, numbered, and has no seals tab (seals are made in the workshop)', () => {
    expect(prep.map((t) => t.path)).toEqual(['configuracion', 'tematica', 'grupos', 'bases', 'usuarios', 'cruces', 'inductores', 'pasaporte'])
    expect(CARRERA_TABS.some((t) => t.path === 'sellos')).toBe(false)
    const html = menu(event('disabled'), '/admin/carreras/e1')
    expect(prep.map((_, i) => html.includes(`>${i + 1}</b>`)).every(Boolean)).toBe(true)
  })
  it('before it starts Preparación is open and En carrera is folded; once it runs it is the other way round', () => {
    for (const phase of ['disabled', 'enabled'] as EventPhase[]) {
      const html = menu(event(phase), '/admin/carreras/e1')
      for (const t of prep) expect(has(html, t.label), `${phase} ${t.label}`).toBe(true)
      for (const t of live) expect(has(html, t.label), `${phase} ${t.label}`).toBe(false)
      expect(html).toContain('al iniciar')
    }
    for (const phase of ['started', 'finished', 'archived'] as EventPhase[]) {
      const html = menu(event(phase), '/admin/carreras/e1')
      for (const t of live) expect(has(html, t.label), `${phase} ${t.label}`).toBe(true)
      for (const t of prep) expect(has(html, t.label), `${phase} ${t.label}`).toBe(false)
    }
    expect(groupOpenIn('prep', 'started')).toBe(false)
    expect(groupOpenIn('live', 'enabled')).toBe(false)
    expect(menu(event('started'), '/admin/carreras/e1')).toContain('protegida')
  })
  it('Resumen y control is always there, and the folded group opens when you are inside one of its pages', () => {
    for (const phase of ['disabled', 'started', 'archived'] as EventPhase[]) expect(has(menu(event(phase), '/admin/carreras/e1'), 'Resumen y control')).toBe(true)
    expect(has(menu(event('started'), '/admin/carreras/e1/bases'), 'Bases')).toBe(true) // you are in Bases: its group stays open
    expect(has(menu(event('disabled'), '/admin/carreras/e1/puntajes'), 'Puntajes')).toBe(true)
  })
})

describe('what each screen holds in each moment', () => {
  it('Resumen y control: while preparing it is the checklist, never the tower; once it runs it is the tower', () => {
    const src = read('src/pages/admin/EnVivo.tsx')
    expect(src).toMatch(/const preparing = event\?\.phase === 'disabled' \|\| event\?\.phase === 'enabled'/)
    // what is missing first (it is what the button waits for), then the phase control, then the eight steps
    expect(src).toMatch(/\{preparing && prep\.loaded && <PrepBoard [^]*<PhaseControl [^]*\{preparing && prep\.loaded && <PrepSteps /) // nothing is claimed before the answers arrive
    expect(src).toMatch(/\{!preparing && \(\s*<>/)
    // the tower modules are all inside the not-preparing branch
    const tower = src.slice(src.indexOf('{!preparing && ('))
    for (const piece of ['<FlightBoard', '<RotationPanel', '<DelaysPanel', '<OpsLog', 'Top equipos', 'Puertas · Ronda']) expect(tower, piece).toContain(piece)
    const gate = src.indexOf('{!preparing && (')
    for (const piece of ['<FlightBoard', '<RotationPanel', '<DelaysPanel', '<OpsLog', '<Kpi']) expect(src.indexOf(piece), piece).toBeGreaterThan(gate) // none of them before the gate
  })
  it('Configuración only holds settings: nothing of the state or the checklist', () => {
    const src = read('src/pages/admin/Carrera.tsx')
    expect(src).not.toMatch(/PhaseControl|PrepSteps|PrepReport|event_problems|PHASE_LABEL/)
  })
  it('each screen says where it is in the menu: a «Paso n de 8» tag in Preparación, nothing but the menu group in En carrera', () => {
    const steps: [string, number][] = [['Carrera', 1], ['CarreraTematica', 2], ['Grupos', 3], ['Bases', 4], ['Usuarios', 5], ['Cruces', 6], ['CarreraInductoresView', 7], ['CarreraPasaporte', 8]]
    for (const [file, n] of steps) expect(read(`src/pages/admin/${file}.tsx`), file).toMatch(new RegExp(`step=\\{(fixedTermId \\? )?${n}( : undefined)?\\}|<StepTag n=\\{${n}\\} />`))
    expect(read('src/pages/admin/PageTitle.tsx')).toMatch(/de \{STEPS\}/)
    for (const file of ['Puntajes', 'Mapa']) expect(read(`src/pages/admin/${file}.tsx`), file).not.toMatch(/StepTag|PageTitle step/)
  })
  it('the titles of the screens are the names of the menu', () => {
    const names: [string, string][] = [['Carrera', 'Configuración'], ['CarreraTematica', 'Temática'], ['Grupos', 'Grupos participantes'], ['Bases', 'Bases'], ['Cruces', 'Cruces'], ['CarreraPasaporte', 'Pasaporte'], ['Usuarios', 'Usuarios'], ['Puntajes', 'Puntajes'], ['Mapa', 'Radar']]
    for (const [file, h1] of names) expect(read(`src/pages/admin/${file}.tsx`), file).toMatch(new RegExp(`<h1>${h1}</h1>|<PageTitle[^>]*>${h1}</PageTitle>`))
    expect(CARRERA_TABS.map((t) => t.label)).toEqual(expect.arrayContaining(names.map(([, h1]) => h1)))
  })
})

describe('the seal workshop: seals are made in one place, for something, and (except generations) for one inducción', () => {
  it('the sections a seal can be for, and which ones belong to a carrera', () => {
    expect(SECTIONS.map((s) => s.kind)).toEqual(['generation', 'group', 'committee', 'theme', 'subtheme', 'base']) // the committees have ONE logo for ever, made from a picture in the workshop: no seal workshop for them
    expect(sectionOf('generation')?.perCarrera).toBe(false) // permanent: valid in every inducción
    for (const kind of ['theme', 'subtheme', 'base']) expect(sectionOf(kind)?.perCarrera, kind).toBe(true)
    expect(sectionOf('committee')?.perCarrera).toBe(false) // a committee has ONE logo for ever (made from a picture), not one per carrera
    expect(sectionOf('general-committee')).toBeUndefined()
    expect(sectionOf('team')).toBeUndefined() // the groups are represented by their insignia, never by a seal
  })
  it('the workshop asks for the inducción before showing or creating a seal that belongs to one', () => {
    const page = read('src/pages/admin/Sellos.tsx')
    expect(page).toMatch(/section\.perCarrera && p\.events\.length > 0 && \(/)
    expect(page).toMatch(/Todas las inducciones/) // the default: every inducción at once, one of them can be chosen
    expect(page).toMatch(/event_id: event\.id, kind: e\.kind, ref: e\.ref/) // the seal is saved tied to the chosen carrera
    expect(page).toMatch(/locked/) // a finalised carrera cannot change its seals
  })
  it('the links from the sections open the workshop on that section, carrera and element', () => {
    expect(workshopLink('base', 'e1', 'b1')).toBe('/admin/sellos?kind=base&event=e1&ref=b1')
    expect(workshopLink('generation', null, 'barbies')).toBe('/admin/sellos?kind=generation&ref=barbies')
  })
  it('each section shows only its own seals (read only) with a link to the workshop', () => {
    const theme = read('src/pages/admin/CarreraTematica.tsx') // each seal sits on its own card, with the way to the workshop
    expect(theme).toMatch(/workshopLink\('theme'/)
    expect(theme).toMatch(/workshopLink\('subtheme'/)
    expect(theme).not.toMatch(/saveEventSeal|SealEditor|type="file"/)
    const wanted: [string, string][] = [['Bases', "['base']"]]
    for (const [file, kinds] of wanted) {
      const src = read(`src/pages/admin/${file}.tsx`)
      expect(src, file).toContain(`SEAL_KINDS: SealKind[] = ${kinds}`)
      expect(src, file).toMatch(/<SectionSeals event=\{event\} kinds=\{SEAL_KINDS\}/)
      expect(src, file).not.toMatch(/saveEventSeal|SealEditor/)
    }
    expect(read('src/pages/admin/Generaciones.tsx')).toMatch(/workshopLink\('generation'/)
    expect(read('src/pages/admin/CarreraComites.tsx')).not.toMatch(/SectionSeals/) // the committees show their logo, not a seal made for the carrera
  })
})

describe('Resumen y control while the carrera is prepared: what is missing, at hand', () => {
  it('groups what is missing by the step where it is fixed, with the steps of the menu', async () => {
    const { default: PrepSteps, PREP_STEPS, stepOfIssue, lanesOf, reviewItems, stepStatus, PrepBoard } = await import('../../src/components/PrepSteps')
    expect(PREP_STEPS.map((s) => s.path)).toEqual(CARRERA_TABS.filter((t) => t.group === 'prep').map((t) => t.path)) // same order as the menu
    expect(stepOfIssue('El grupo "Samuráis" no tiene foto.')).toBe('grupos')
    expect(stepOfIssue('El grupo "Vikingos" no tiene ningún corredor (usuario) asignado.')).toBe('usuarios')
    expect(stepOfIssue('La base "Atrio" tiene 3 de 5 preguntas con su respuesta (mínimo).')).toBe('bases')
    expect(stepOfIssue('Ana está asignado a más de una base.')).toBe('usuarios')
    expect(stepOfIssue('Debe haber al menos 1 base.')).toBe('bases')
    const counts = { teams: 3, bases: 4, users: 9, matches: 0, warnings: ['La base "Atrio" no tiene inductores asignados.'], theme: null, sealed: 3, coordinator: false, committees: 6, inductors: 0 }
    const review = reviewItems(counts)
    expect(review).toEqual([
      'La base "Atrio" no tiene inductores asignados.',
      'La carrera no tiene temática propia.',
      'Todavía no hay cruces: arma el cronograma desde la ronda 1.',
      '1 base imprime el sello genérico: elígele un sello.',
      'El comité Carrera no tiene coordi, así que la carrera tampoco: márcalo en Inductores.',
      'Ningún inductor participa todavía en esta carrera.',
    ])
    const lanes = lanesOf(['La base "Atrio" no tiene foto del lugar.'], review)
    expect(lanes.map((l) => [l.step, l.path, l.blocking.length, l.review.length])).toEqual([
      [2, 'tematica', 0, 1], [4, 'bases', 1, 1], [5, 'usuarios', 0, 1], [6, 'cruces', 0, 1], [7, 'inductores', 0, 2], // who coordinates the committee Carrera is chosen in Inductores, so both go to its lane
    ])
    const st = stepStatus(counts, ['La base "Atrio" no tiene foto del lugar.'], review)
    expect(st.find((s) => s.path === 'bases')).toMatchObject({ state: 'blocked', line: '4 bases · 3 con sello propio', required: true })
    expect(st.find((s) => s.path === 'grupos')).toMatchObject({ state: 'done', line: '3 grupos' })
    expect(st.find((s) => s.path === 'tematica')?.line).toBe('Sin temática propia')
    const board = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(PrepBoard, { eventId: 'e1', counts, problems: ['La base "Atrio" no tiene foto del lugar.'], phase: 'disabled' })))
    expect(board).toContain('1 cosa falta para habilitarla')
    expect(board).toContain('href="/admin/carreras/e1/bases"')
    const full = { ...counts, matches: 10, warnings: [], theme: { name: 'Mitologías', subthemes: 5 }, sealed: 4, coordinator: true, inductors: 20 }
    const ready = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(PrepBoard, { eventId: 'e1', counts: full, problems: [], phase: 'disabled' })))
    expect(ready).toContain('Lista para habilitar')
    expect(ready).toContain('8 de 8 pasos listos')
    expect(ready).not.toContain('prep-gap')
    expect(board.match(/class="prep-dot /g)).toHaveLength(8) // the eight steps in a row
    expect(board).toContain('aria-label="Paso 4, Bases: 1 falta"')
    const cards = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(PrepSteps, { eventId: 'e1', counts, problems: ['La base "Atrio" no tiene foto del lugar.'] })))
    expect(cards).toContain('<span class="prep-gap block"><b>1</b><span>base sin foto del lugar<small>Atrio</small></span></span>') // in pieces, not in sentences
    expect(cards).not.toContain('no tiene foto del lugar.')
    // no holes: the steps with something left go first, each across the page; the ready ones go after, small and without a state line
    const [pending, done] = cards.split('<ol class="prep-done">')
    expect(pending).toContain('Con pendientes · 5')
    expect(pending.match(/class="card prep-tile (blocked|review)"/g)).toHaveLength(5)
    expect(done.match(/class="card prep-tile done"/g)).toHaveLength(3)
    expect(done).not.toContain('prep-tile-state')
    expect(read('src/index.css')).toMatch(/\.prep-gap \{[^}]*flex: 1 1 15rem/)
  })

  it('counts together the sentences about the same thing', () => {
    expect(gapsOfSentences(['El grupo "A" no tiene foto.', 'La base "Capilla" tiene 3 de 5 preguntas con su respuesta (mínimo).', 'El grupo "B" no tiene foto.'], true).map((g) => [gapText(g), g.blocking])).toEqual([
      ['2 grupos sin foto: A, B.', true],
      ['1 base con menos de 5 preguntas: Capilla (3).', true],
    ])
    expect(gapsOfSentences(['La base "Atrio" no tiene inductores asignados.', '2 bases imprimen el sello genérico: elígeles un sello.', 'Todavía no hay cruces: arma el cronograma desde la ronda 1.', 'Debe haber al menos 2 grupos.']).map(gapText)).toEqual([
      '1 base sin usuario que la atienda: Atrio.',
      '2 bases sin sello propio.',
      'Todavía no hay cruces.',
      'Debe haber al menos 2 grupos.',
    ])
  })

  it('no step leaves holes: what is missing shares the whole width, and so do the last rounds and the last group of careers', () => {
    const css = read('src/index.css')
    expect(css).toMatch(/\.gap-tile \{ flex: 1 1 15rem;/)
    expect(css).toMatch(/\.gap-tiles \{ display: flex; flex-wrap: wrap;/)
    expect(css).toMatch(/\.round-grid > li \{[^}]*flex: 1 1 21rem/)
    expect(css).toMatch(/\.group-sub-grid > li \{ flex: 1 1 18rem/)
    expect(css).toMatch(/button\.ghost\.team-none \{ flex: 1;/)
  })

  it('the side menu scrolls without a grey scrollbar over the navy desk', () => {
    const css = read('src/index.css')
    expect(css).toMatch(/\.nav-desktop \{[^}]*scrollbar-width: none/)
    expect(css).toMatch(/\.nav-desktop::-webkit-scrollbar \{ display: none; \}/)
  })
})

describe('Configuración (step 1): the summary, the general time and the legs by base, then the file', () => {
  it('two full-width sections; the legs are a grid that fills the width, the templates tiles', () => {
    const page = read('src/pages/admin/Carrera.tsx')
    expect(page).not.toMatch(/live-grid|config-grid/) // no two columns
    expect(page.indexOf('Alertas de demora')).toBeLessThan(page.indexOf('Cargar desde un archivo'))
    expect(read('src/pages/admin/TravelTimes.tsx')).toMatch(/<ul className="leg-grid">/)
    const css = read('src/index.css')
    expect(css).toMatch(/\.leg-grid \{ display: grid; grid-template-columns: repeat\(auto-fill/)
    expect(css).toMatch(/\.bulk-templates \{ display: grid; grid-template-columns: repeat\(auto-fit/)
    const legs = renderToStaticMarkup(createElement(TravelLegsView, { legs: [], values: {}, stored: {}, walking: {}, defaultMinutes: 10, missingCoords: [], busy: false, mapReady: true, message: null, error: null, onChange: () => {}, onDiscard: () => {}, onFromMap: () => {}, onSave: () => {} }))
    expect(legs).toContain('Cuando armes los cruces')
    expect(legs).not.toContain('Guardar tiempos')
  })
  it('says what is missing and offers to save only while something changed', () => {
    const hero = renderToStaticMarkup(createElement(ConfigHero, { name: 'Carrera 2710', minutes: 10 }))
    expect(hero).toContain('Máximo 10 min entre bases')
    expect(hero).toContain('El tiempo de cada tramo se pone en Cruces') // step 1 never waits for the schedule of a later step
    expect(hero).not.toContain('tramos') // the legs and their gaps are in Cruces
    const a = { id: 'a', name: 'Atrio', lat: 1, lng: 1 }
    const b = { id: 'b', name: 'Capilla', lat: 1, lng: 1 }
    const view = (values: Record<string, string>) => renderToStaticMarkup(createElement(TravelLegsView, { legs: [{ key: 'a>b', from: a, to: b }, { key: 'b>a', from: b, to: a }], values, stored: { 'a>b': 7 }, walking: {}, defaultMinutes: 10, missingCoords: [], busy: false, mapReady: true, message: null, error: null, onChange: () => {}, onDiscard: () => {}, onFromMap: () => {}, onSave: () => {} }))
    const clean = view({ 'a>b': '7', 'b>a': '' })
    expect(clean.match(/class="card leg-card"/g)).toHaveLength(2) // one card per base they leave from
    expect(clean).toContain('aria-label="Minutos de Atrio a Capilla"')
    expect(clean).toContain('placeholder="10"')
    expect(clean).not.toContain('sin guardar')
    expect(view({ 'a>b': '9', 'b>a': '' })).toContain('1 cambio sin guardar')
  })
  it('a file never creates a carrera: that is done in «Todas las carreras»', () => {
    expect(read('src/pages/admin/BulkImport.tsx')).not.toMatch(/from\('events'\)\.insert/)
  })
})

describe('Temática (step 2): what is missing on top, subthemes as cards, the groups as a grid', () => {
  const subs = [
    { key: 'nordica', name: 'Nórdica', myth: null, ink: 1, ornament: 'runes' as const, sort_order: 1 },
    { key: 'griega', name: 'Griega', myth: null, ink: 2, ornament: 'meander' as const, sort_order: 2 },
    { key: 'china', name: 'China', myth: null, ink: 4, ornament: 'clouds' as const, sort_order: 3 },
  ]
  const groups = [{ id: 'g1', name: 'Sistemas' }, { id: 'g2', name: 'Industrial' }, { id: 'g3', name: 'Civil' }]
  it('says what is missing: a group without one, two sharing one, one nobody uses', () => {
    expect(themeIssues(subs, groups, { g1: 'nordica', g2: 'nordica' }).map(gapText)).toEqual([
      '1 grupo de carreras sin subtemática: Civil.',
      '1 subtemática compartida: Nórdica. cada grupo debería tener la suya.',
      '2 subtemáticas que ningún grupo usa: Griega, China.',
    ])
    expect(themeIssues([], groups, {}).map(gapText)).toEqual(['Todavía no tiene subtemáticas: agrega una por cada grupo de carreras.'])
    expect(themeIssues(subs, groups, { g1: 'nordica', g2: 'griega', g3: 'china' })).toEqual([])
  })
  it('draws the summary, the box to add one first and a card per subtheme with the groups it dresses', () => {
    const noop = () => {}
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TematicaView, { eventId: 'e1', theme: { key: 'mitologias', name: 'Mitologías' }, subs, groups, map: { g1: 'nordica', g2: 'griega', g3: 'china' }, busy: false, error: null, onRename: noop, onAdd: async () => true, onSave: async () => null, onRemove: async () => null, onAssign: noop })))
    expect(html).toContain('Completa: cada grupo de carreras tiene su propia subtemática.')
    expect(html).toContain('<dd>3<small>/3</small></dd>')
    expect(html.match(/class="card sub-card"/g)).toHaveLength(3)
    expect(html.indexOf('add-box')).toBeLessThan(html.indexOf('class="card sub-card"')) // adding one comes first
    expect(html).toContain('<span class="chip">Sistemas</span>')
    expect(html).toContain('--culture-ink:var(--ink-1)') // each seal in the colour of its pages in the passport
    expect(html).toContain('href="/admin/sellos?kind=theme&amp;event=e1&amp;ref=mitologias"') // the seal of the theme, made in the workshop
    expect(html.match(/Editar subtemática/g)).toHaveLength(3)
    expect(html).toContain('aria-label="Sistemas, Su subtemática: Nórdica"') // each group of careers picks with the seal in sight
    expect(html).not.toContain('<select')
    expect(html).not.toContain('Guardar subtemática') // the form is in the window
  })
})

describe('Grupos (step 3): what is missing on top, the groups as cards, the new one last', () => {
  const people = [
    { id: 'u1', username: 'ana', full_name: 'Ana', role: 'runner' as const },
    { id: 'u2', username: 'beto', full_name: 'Beto', role: 'runner' as const },
    { id: 'u3', username: 'caro', full_name: 'Caro', role: 'runner' as const },
  ]
  const teams = [
    { id: 't1', name: 'Uvas', photo_path: '/prueba/grupos/uvas.svg', sort_order: 0, team_runners: [{ user_id: 'u1', is_gps_tracker: true }] },
    { id: 't2', name: 'Pinas', photo_path: null, sort_order: 1, team_runners: [{ user_id: 'u2', is_gps_tracker: false }] },
    { id: 't3', name: 'Mangos', photo_path: '/prueba/grupos/mangos.svg', sort_order: 2, team_runners: [] },
  ]
  it('says what blocks (the words of event_problems) apart from what is only recommended', () => {
    const { blocking, recommended } = teamIssues(teams, people)
    expect(blocking.map(gapText)).toEqual(['1 grupo sin foto: Pinas.', '1 grupo sin corredor: Mangos.'])
    expect(recommended.map(gapText)).toEqual(['1 grupo sin quién transmita el GPS: Pinas.', '1 corredor sin grupo: Caro.'])
    expect(blocking.every((g) => g.blocking)).toBe(true)
    expect(recommended.some((g) => g.blocking)).toBe(false)
    expect(teamIssues([teams[0]], people.slice(0, 1)).blocking.map(gapText)).toEqual(['Debe haber al menos 2 grupos: hay 1.'])
  })
  it('draws the summary in red while something blocks, the box to add one first and a card per group', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(GruposView, { eventName: 'Carrera 2710', teams, runners: people, busy: false, error: null, onAdd: async () => false, onChange: async () => {} })))
    expect(html).toContain('class="card step-hero short"')
    expect(html).toContain('<dd>2<small>/3</small></dd>') // with photo
    expect(html.match(/class="card team-card( short)?"/g)).toHaveLength(3)
    expect(html.indexOf('add-box')).toBeLessThan(html.indexOf('card team-card')) // adding one comes first
    expect(html).toContain('Impide habilitar la carrera')
    expect(html).toContain('Recomendado')
    expect(html).toContain('<span class="gap-label">grupo sin foto</span><ul class="gap-names"><li>Pinas</li></ul>')
    expect(html).toContain('Le falta: foto, GPS')
    expect(html).toContain('Elegir quién camina con el grupo') // Mangos has no runner yet
    expect(html).toContain('JV 200') // each group has its flight number
    expect(html).not.toContain('<select')
  })
})

describe('Bases (step 4): what is missing on top, a card per base saying what it lacks, the new one last', () => {
  const qs = (id: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, base_id: id, position: i + 1, question: `P${i + 1}`, answer: `R${i + 1}` })) as BaseRow['base_questions']
  const mk = (id: string, name: string, over: Partial<BaseRow> = {}): BaseRow => ({
    id, name, location_photo_path: '/campus.jpg', lat: 4.6, lng: -74.06, sort_order: 1, base_details: { info: 'Info' } as BaseRow['base_details'],
    base_questions: qs(id, 5), base_staff: [{ user_id: `s-${id}` }], ...over,
  })
  const bases = [mk('b1', 'Atrio'), mk('b2', 'Capilla', { location_photo_path: null, base_questions: qs('b2', 3) }), mk('b3', 'Cancha', { lat: null, lng: null, base_staff: [] })]
  const staff = [{ id: 's-b1', username: 'ana', full_name: 'Ana', role: 'base' as const }, { id: 'x', username: 'beto', full_name: 'Beto', role: 'base' as const }]
  it('says what blocks (the words of event_problems) apart from what is only recommended', () => {
    const { blocking, recommended } = baseIssues(bases, staff)
    expect(blocking.map(gapText)).toEqual(['1 base sin foto del lugar: Capilla.', '1 base con menos de 5 preguntas con respuesta: Capilla (3).'])
    expect(recommended.map(gapText)).toEqual(['1 base sin ubicación en el mapa: Cancha.', '1 base sin usuario de base que la atienda: Cancha.', '1 usuario de base sin base: Beto.'])
    expect(baseIssues([], []).blocking.map(gapText)).toEqual(['Debe haber al menos 1 base.'])
    expect(baseChecks(bases[2]).filter((c) => !c.ok).map((c) => [c.label, c.blocking])).toEqual([['Mapa', false], ['Usuario', false]])
  })
  it('draws the summary, the box to add one first and a card per base with its photo and its colour by what it lacks', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(BasesView, { eventName: 'Carrera 2710', bases, staff, sealed: 2, busy: false, error: null, onAdd: async () => false, onChange: async () => {} })))
    expect(html).toContain('class="card step-hero short"')
    expect(html).toContain('<dd>2<small>/3</small></dd>') // complete (the map and the inductor do not block)
    expect(html).toContain('Le falta: foto, preguntas')
    expect(html).toContain('--accent:var(--danger)')
    expect(html).toContain('--accent:var(--warn)')
    expect(html).toContain('--accent:var(--ok)')
    expect(html.indexOf('add-box')).toBeLessThan(html.indexOf('card base-card')) // adding one comes first
    expect(html).toContain('alt="Dónde queda Atrio"') // the place is seen on the card
    expect(html).toContain('Sin foto del lugar')
    expect(html).toContain('aria-label="Mapa: falta. Abrir"') // each thing opens the window where it is fixed
    expect(html).not.toContain('<select')
  })
})

describe('Cruces (step 5): the summary on top, every round as a card, a new round last', () => {
  const teams = ['A', 'B', 'C', 'D'].map((name) => ({ id: name, name }))
  const bases = [{ id: 'x', name: 'Atrio' }, { id: 'y', name: 'Capilla' }]
  const m = (id: string, round: number, base: string, a: string, b: string, status: MatchRow['status'] = 'pending'): MatchRow => ({ id, round_number: round, base_id: base, team_a: a, team_b: b, status, arrived_at: null, finished_at: null })
  const view = (matches: MatchRow[], t = teams) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CrucesView, { eventName: 'Carrera 2710', teams: t, bases, matches, busy: false, error: null, onClearAll: () => {} })))
  it('a round holds as many cruces as groups in pairs and bases allow', () => {
    expect(roundCapacity(4, 2)).toBe(2)
    expect(roundCapacity(7, 5)).toBe(3)
    expect(roundCapacity(10, 3)).toBe(3)
  })
  it('shows every round at once (no pager), the full ones in green and the others in amber, and nothing to add by hand', () => {
    const html = view([m('1', 1, 'x', 'A', 'B', 'finished'), m('2', 1, 'y', 'C', 'D', 'in_progress'), m('3', 2, 'x', 'A', 'C')])
    expect(read('src/pages/admin/Cruces.tsx')).not.toContain('RoundPager')
    expect(html).toContain('3 cruces en 2 rondas')
    expect(html).toContain('class="card round-card full live"') // round 1 is full and being played
    expect(html).toContain('class="card round-card short"')
    expect(html).toContain('1/2 cruces')
    expect(html).toContain('En juego')
    expect(html).not.toMatch(/Agregar|Nuevo cruce|Borrar cruce|Enfrentamientos posibles/)
    expect(html.match(/>Pendiente</g)).toBeNull() // a cruce that has not started carries no badge
  })
  it('draws each cruce face to face and says who has none in a round', () => {
    const html = view([m('1', 1, 'x', 'A', 'B')])
    expect(html.match(/class="match-side"/g)).toHaveLength(2)
    expect(html).toContain('Sin cruce en esta ronda: C y D')
    // with an odd group and nothing left to add, that group simply rests
    const odd = view([m('1', 1, 'x', 'A', 'B'), m('2', 1, 'y', 'C', 'D')], [...teams, { id: 'E', name: 'E' }])
    expect(odd).toContain('Sin cruce en esta ronda: E')
  })
  it('shows the route of one group at a time, picked among all, with the rounds without a cruce and the base it repeats', () => {
    const plan = [m('1', 1, 'x', 'A', 'B'), m('2', 2, 'x', 'A', 'C')]
    expect(routeOf(plan, 'A', 2).map((x) => [x.rival, x.repeated])).toEqual([['B', false], ['C', true]])
    expect(routeOf(plan, 'B', 2).map((x) => [x.match?.id ?? null, x.rival])).toEqual([['1', 'A'], [null, null]])
    const html = view(plan)
    expect(html).toContain('Recorrido de cada grupo')
    expect(html.match(/class="ghost route-team/g)).toHaveLength(4) // every group to pick from
    expect(html.match(/class="card route-card"/g)).toHaveLength(1) // but one route at a time
    expect(html).toContain('aria-label="Recorrido de A"')
    expect(html).toContain('route-stop repeated')
    expect(view([m('1', 1, 'x', 'B', 'C'), m('2', 2, 'y', 'A', 'B')])).toContain('route-stop idle')
    expect(view([])).not.toContain('Recorrido de cada grupo')
  })
  it('reviews the schedule in one line per kind of thing, naming the groups', () => {
    expect(scheduleIssues([m('1', 1, 'x', 'A', 'B'), m('2', 2, 'x', 'A', 'C')], teams).map(gapText)).toEqual([
      '1 grupo no tiene ningún cruce: D.',
      '2 grupos se quedan sin cruce en alguna ronda: B, C.',
      '1 grupo repite base: A.',
    ])
    expect(scheduleIssues([m('1', 1, 'x', 'A', 'B'), m('2', 1, 'y', 'C', 'D')], teams)).toEqual([])
  })
  it('shows who starts at each base of the circle, and sends no alerts: this is preparation', () => {
    const six = ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ id: name, name }))
    const three = [...bases, { id: 'z', name: 'Faro' }]
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CrucesView, { eventName: 'Carrera 2710', teams: six, bases: three, matches: [m('1', 1, 'x', 'A', 'B')], restRounds: [], busy: false, error: null, onClearAll: () => {} })))
    expect(html).toContain('Salida de cada base')
    expect(html).toContain('aria-label="Horario, Atrio: A"')
    expect(html).toContain('aria-label="Antihorario, Atrio: B"')
    expect(html).toContain('aria-label="Horario, Faro: Elige el grupo"')
    expect(html).toContain('Faltan 4 puestos por elegir.')
    expect(html).not.toContain('<select')
    expect(html).not.toContain('Enviar aviso')
    expect(view([])).toContain('las bases deben ser impares') // two bases: the circle cannot be written, and it says why
    expect(read('src/pages/admin/Cruces.tsx')).not.toMatch(/sendMatchAlert|promptDialog/)
  })
  it('without 2 groups and a base it says so in red and shows no rounds; with nothing planned it points to the round 1', () => {
    const blocked = view([], teams.slice(0, 1))
    expect(blocked).toContain('class="card step-hero short"')
    expect(blocked).not.toContain('round-grid')
    const three = [...bases, { id: 'z', name: 'Faro' }]
    const empty = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CrucesView, { eventName: 'Carrera 2710', teams: ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ id: name, name })), bases: three, matches: [], restRounds: [], busy: false, error: null, onClearAll: () => {} })))
    expect(empty).toContain('Todavía no hay cruces')
    expect(empty).toContain('Todavía no hay rondas: ármalas arriba')
  })
})

describe('Coordis y comités (the end of Inductores): the summary on top, the coordi of the carrera and a card per committee, all only shown', () => {
  const committees = allCommittees().slice(0, 4) // clausura, meraki, conzumo, carrera
  const rec = (id: string, name: string, committee: string | null, lead: boolean, extra: string[] = [], leads: string[] = []): Rec => ({ id, passport_id: `p-${id}`, role: 'runner', committee, committee_lead: lead, extra_committees: extra, extra_leads: leads, passports: { full_name: name, username: name.toLowerCase(), nickname: null, photo_path: null } })
  const records = [rec('r1', 'Ana', 'carrera', true), rec('r2', 'Beto', 'meraki', false), rec('r3', 'Caro', null, false)]
  const view = (over: Partial<Parameters<typeof CarreraComitesView>[0]> = {}) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CarreraComitesView, { eventName: 'Carrera 2710', records, committees, assigned: new Set(['carrera', 'meraki', 'clausura']), ...over })))
  it('the summary has two stats (committees with coordi, inductors in committees) and none for the coordi of the carrera', () => {
    const html = view()
    expect(html).toContain('Comités con coordi')
    expect(html).toContain('Inductores en comités')
    expect(html).not.toContain('Coordi de la carrera')
  })
  it('shows people by their nickname in bold with only the @ under it (the full name only when they have no nickname), and no card for the coordi of the carrera', () => {
    const named = [{ ...rec('r1', 'Ana María Gómez', 'carrera', true), passports: { full_name: 'Ana María Gómez', username: 'ana', nickname: 'Anita', photo_path: null } }, rec('r2', 'Beto Ruiz', 'carrera', false)]
    const html = view({ records: named })
    expect(html).toContain('<strong>Anita</strong><small class="muted">@ana</small>')
    expect(html).not.toContain('Ana María Gómez')
    expect(html).not.toContain('Coordi de la carrera</h2>') // no section of its own
    expect(html).not.toContain('Coordina el comité Carrera')
  })
  it('says what is worth fixing, and points to Inductores, where it is chosen', () => {
    const shown = shownCommittees(committees, new Set(['carrera', 'meraki', 'clausura']), records)
    expect(withoutCommittee(shown, records).map((r) => r.id)).toEqual(['r3'])
    expect(committeeIssues(shown, records).map(gapText)).toEqual(['2 comités sin coordi: Clausura, Meraki.', '1 inductor por asignar a un comité.'])
    expect(committeeIssues(shown, [rec('r1', 'Ana', 'carrera', true), rec('r2', 'Beto', 'meraki', true), rec('r3', 'Caro', null, false), rec('r4', 'Dani', null, false), rec('r5', 'Eli', 'clausura', true)]).map(gapText)).toEqual(['2 inductores por asignar a un comité.'])
    expect(committeeIssues(shown, [rec('r2', 'Beto', 'carrera', false)]).map(gapText)).toEqual(['3 comités sin coordi: Clausura, Meraki, Carrera.']) // the carrera counts like any other committee
    expect(committeeIssues([], []).map(gapText)).toEqual(['Ningún inductor participa todavía en esta carrera.'])
    expect(view({ records: [rec('r1', 'Ana', 'carrera', true), rec('r2', 'Beto', 'meraki', true), rec('r5', 'Eli', 'clausura', true)] })).toContain('Completo: cada comité tiene al menos un coordi y todos los inductores están asignados al menos a un comité.')
    expect(stepOfIssue('El comité Carrera no tiene coordi, así que la carrera tampoco: márcalo en Inductores.')).toBe('inductores')
  })
  it('draws a card per committee with its logo that opens big, and nothing to edit', () => {
    const html = view()
    expect(html).toContain('3 comités participan')
    expect(html).toContain('<dd>1<small>/3</small></dd>') // committees with coordi
    expect(html).toContain('aria-label="Ver en grande el logo del comité Meraki"')
    expect(html).toContain('Sin coordi en esta carrera')
    expect(html).toContain('class="card committee-card short"')
    expect(html).toContain('¿Algún coordi está mal o alguien no está en su comité?') // at the end, the way to the place where it is changed
    expect(html).toContain('Ir a Inductores')
    expect(html.lastIndexOf('Ir a Inductores')).toBeGreaterThan(html.lastIndexOf('committee-card')) // after the committees, not floating in their heading
    expect(html).toContain('Arreglarlo en Inductores') // and, when something is missing, a way there from the summary
    expect(html).not.toMatch(/La bata de Homero|La copa de Dionisio|Las olimpiadas/) // only the phrase of the committee, not its tagline
    expect(html).toContain('Conocer la universidad compitiendo')
    expect(html).not.toMatch(/<select|type="checkbox"|Participa en esta carrera/)
    expect(html).not.toContain('¿Quién coordina y qué hacen los comités') // no explanation card
    expect(html).toContain('<h1') // (the title)
  })
  it('a committee that is not of the carrera only shows up if it already has people, and the empty case says so', () => {
    expect(shownCommittees(committees, new Set(['carrera']), records).map((c) => c.key)).toEqual(['meraki', 'carrera'])
    expect(view({ records: [], assigned: new Set() })).toContain('Ningún comité participa')
    expect(view({ records: [], assigned: new Set() })).toContain('Esta carrera todavía no tiene comités.')
  })
})

describe('Inductores (step 6): the summary on top and a compact card per person', () => {
  const teams = [{ id: 't1', name: 'Vikingos' }, { id: 't2', name: 'Aztecas' }]
  const bases = [{ id: 'b1', name: 'Atrio' }, { id: 'b2', name: 'Biblioteca' }]
  type Over = { team_id?: string; base_id?: string; committee?: string | null; committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[] }
  const person = (id: string, name: string, role: 'runner' | 'base' | 'coordinator', over: Over = {}, disabled = false): PersonRow => ({
    passport: { id, username: name.toLowerCase(), full_name: `${name} Pérez`, nickname: name, photo_path: null },
    record: { id: `r${id}`, passport_id: id, term_id: 't', role, career: 'Ingeniería de Sistemas', culture: 'nordica', team_id: over.team_id ?? null, base_id: over.base_id ?? null, committee: over.committee === undefined ? 'caos' : over.committee, committee_lead: over.committee_lead ?? false, extra_committees: over.extra_committees ?? [], extra_leads: over.extra_leads ?? [], disabled },
  })
  const people = [person('1', 'Ana', 'runner', { team_id: 't1' }), person('2', 'Beto', 'runner', { team_id: 't1' }), person('3', 'Caro', 'runner', { committee: null }), person('4', 'Dani', 'base', { base_id: 'b1' }), person('5', 'Eva', 'runner', { team_id: 't2' }, true), person('6', 'Fito', 'coordinator', { committee: 'carrera', committee_lead: true })]
  const noop = () => {}
  const view = (over: Partial<Parameters<typeof CarreraInductoresView>[0]> = {}) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CarreraInductoresView, { eventName: 'Carrera 2710', people, teams, bases, leftOut: [], busy: false, onRole: noop, onLink: noop, onCommittees: noop, onToggleDisabled: noop, ...over })))

  it('says what is worth fixing: who could not get in, who has no group, base or committee; a disabled person and the coordi of the carrera do not run', () => {
    expect(inductorIssues(people, teams, bases, ['Lucho']).map(gapText)).toEqual([
      '1 inductor activo no pudo entrar: Lucho. revisa su carrera y su subtemática en Temática.',
      '1 corredor sin grupo.', // only Caro: Fito is the coordi of the carrera
      '1 grupo sin corredores: Aztecas.', // Eva is disabled in this carrera
      '1 base sin inductor: Biblioteca.',
      '1 inductor sin comité.',
    ])
    expect(inductorIssues([], teams, bases, []).map(gapText)).toEqual(['Ningún inductor participa todavía en esta carrera.'])
    const five = ['A', 'B', 'C', 'D', 'E'].map((n) => ({ id: n, name: n }))
    expect(inductorIssues([person('1', 'Ana', 'runner', { team_id: 'A' })], five, [], []).map(gapText)).toContain('4 grupos sin corredores: B, C, D, E.') // the screen folds the long lists
    expect(inductorIssues([person('1', 'Ana', 'runner', { team_id: 'A' })], [{ id: 'A', name: 'A' }], [], [])).toEqual([]) // a group of one is fine
  })

  it('draws the summary and a compact card per person: only nickname and @, no card to add, nothing to take out', () => {
    const html = view()
    expect(html).toContain('5 inductores participan')
    expect(html).toContain('<dd>2<small>/3</small></dd>') // runners with a group (neither the disabled one nor the coordi counts)
    expect(html).toContain('<dd>1<small>/2</small></dd>') // groups with runners, bases with an inductor
    expect(html).toContain('<h3>Ana</h3>')
    for (const gone of ['Ana Pérez', 'Ingeniería de Sistemas</small>', 'Agregar a esta carrera', 'Quitar a', 'Cultura de', '¿Quiénes son los inductores de una carrera?', 'Palabras para los pasaportes']) expect(html, gone).not.toContain(gone)
    expect(html).toContain('Pase listo') // every card is a boarding pass: ready, pending (Caro) or voided
    expect(html).toContain('Pase pendiente')
    expect(html).toContain('Pase anulado') // the disabled one: a voided boarding pass with its stamp
    expect(html).toContain('aria-label="Deshabilitado"')
    expect(html).toContain('Coordi de la carrera</p>')
    expect(html).not.toContain('no corre</p>')
    expect(html).toContain('<span>Estado</span>') // the filter of who is ready and who lacks something
    expect(html.match(/class="card inductor-card short"/g)).toHaveLength(1) // Caro
  })

  it('says who is already in each group and base (and nothing where nobody is), and a group takes three', () => {
    const html = view()
    expect(html).toContain('<strong>Vikingos</strong><small>con Beto</small>') // Ana's group
    expect(html).toContain('<strong>Atrio</strong></span>') // Dani is alone in Atrio: only the base
    expect(html).not.toMatch(/sin nadie|Por ahora nadie|<select aria-label="(Grupo|Base)/)
    expect(html).toContain('Elige el grupo') // Caro
    expect(withWho(['Cami', 'Lau'])).toBe('con Cami y Lau')
    expect(withWho(['Cami', 'Lau', 'Pipe'])).toBe('con Cami, Lau y Pipe') // a full group: the three names
    expect(withWho(['Cami', 'Lau', 'Pipe', 'Vane'])).toBe('con Cami, Lau, Pipe y Vane')
    const options = renderToStaticMarkup(createElement(PlaceOptions, { value: 't2', choices: [{ id: 't1', name: 'Vikingos', there: ['P1', 'P2', 'P3'], full: true }, { id: 't2', name: 'Aztecas', there: [] }], onPick: noop }))
    expect(options).toContain('disabled=""')
    expect(options).toContain('Lleno')
    expect(options).toContain('<strong>Aztecas</strong></span>')
  })

  it('each committee is a switch with a crown to coordinate it: several of each, and any can be taken off', () => {
    const mine = [{ key: 'caos', lead: true }]
    expect(committeePatch({ committee: 'caos' }, toggledCommittee(mine, 'meraki'))).toEqual({ committee: 'caos', committee_lead: true, extra_committees: ['meraki'], extra_leads: [] })
    expect(committeePatch({ committee: 'caos' }, toggledLead(toggledCommittee(mine, 'meraki'), 'meraki'))).toEqual({ committee: 'caos', committee_lead: true, extra_committees: ['meraki'], extra_leads: ['meraki'] })
    expect(committeePatch({ committee: 'caos' }, [{ key: 'meraki', lead: true }])).toEqual({ committee: 'meraki', committee_lead: true, extra_committees: [], extra_leads: [] })
    const one = view({ people: [person('1', 'Ana', 'runner', { team_id: 't1' })] })
    expect(one).toContain('title="Quitar del comité Caos"') // a wrong one can always be taken off (the card then says it has none)
    expect(one).not.toContain('Toca un comité')
    expect(one).toContain('aria-label="Ana coordina Caos"')
    expect(one).not.toContain('Coordina el comité')
  })
})

describe('Pasaporte (step 8): the words of the passports, each signed by its author', () => {
  const holder = (passport_id: string, full_name: string, committee: string, committee_lead: boolean, career = 'Ingeniería de Sistemas', joined_term = '2510'): Candidate => ({ passport_id, career, committee, committee_lead, extra_committees: [], extra_leads: [], passports: { full_name, username: passport_id, joined_term } })
  const people = [holder('d', 'Daniel', 'carrera', true), holder('l', 'Laura', 'bienvenida', true, 'Mecatrónica'), holder('c', 'Camila', 'bienvenida', false, 'Redes', '2710'), holder('m', 'Mario', 'caos', true, 'Ingeniería Civil'), holder('a', 'Ana', 'caos', true), holder('n', 'Nora', 'caos', false, 'Ingeniería Civil')]
  const careers = { groups: [{ id: 'g1', name: 'Tronicas' }, { id: 'g2', name: 'Sistemas' }, { id: 'g3', name: 'Industrial' }, { id: 'g4', name: 'Civil' }], list: [{ name: 'Mecatrónica', group_id: 'g1' }, { name: 'Redes', group_id: 'g1' }, { name: 'Sistemas', group_id: 'g2' }, { name: 'Industrial', group_id: 'g3' }, { name: 'Civil', group_id: 'g4' }] }
  const done = () => Promise.resolve(true)
  const view = (words: PassportWord[]) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CarreraPasaporteView, { eventName: 'Carrera 2710', termId: 't1', termName: '2710', words, people, careers, committees: COMMITTEES, busy: false, onSave: done, onRemove: done })))
  const coordis: PassportWord = { term_id: 't1', kind: 'coordis', committee: null, message: 'Gracias.', author_name: 'Daniel · Ana · Laura · Mario' }
  const slots = () => slotsOf(COMMITTEES, people, careers, [], 't1', '2710')
  const shown = (list: { kind: string; coordi: string | null }[]) => list.map((s) => `${s.kind}:${s.coordi ?? ''}`)

  const committee = (key: string, words: PassportWord[] = []) => slotsOf(COMMITTEES, people, careers, words, 't1', '2710').committees.find((g) => g.committee.key === key)!.slots

  it('has one letter for all the coordis, and one from and to EACH coordi of a committee', () => {
    expect(shown(slots().general)).toEqual(['coordis:'])
    expect(shown(committee('bienvenida'))).toEqual(['committee:l', 'to_lead:l', 'from_neos:c', 'from_neos:l']) // the new inductors write to each member
    expect(shown(committee('caos'))).toEqual(['committee:a', 'committee:m', 'to_lead:a', 'to_lead:m']) // side by side
    expect(shown(committee('meraki'))).toEqual(['committee:', 'to_lead:']) // nobody coordinates it yet
  })
  it('has one box for each group of careers, with the two letters of every coordi who studies there', () => {
    expect(slots().careers.map((g) => `${g.group.name} ${shown(g.slots).join(' ')}`)).toEqual([
      'Tronicas to_group: from_group:', 'Sistemas to_group:d to_group:a from_group:d from_group:a', 'Industrial to_group: from_group:', 'Civil to_group:m from_group:m',
    ])
    expect(careerGroupOf('Ingeniería Mecatrónica', careers.list)).toBe('g1')
    expect(careerGroupOf('Diseño', careers.list)).toBeNull()
  })
  it('calls every letter «Palabras de … para …»', () => {
    expect(slots().general[0].title).toBe('Palabras de los coordis para sus inductores')
    expect(committee('caos').map((s) => s.title)).toEqual(['Palabras de Ana para Caos', 'Palabras de Mario para Caos', 'Palabras del comité Caos para Ana', 'Palabras del comité Caos para Mario'])
    expect(committee('caos', [{ term_id: 't1', kind: 'to_lead', committee: 'caos', coordi_id: 'a', message: 'x', author_id: 'n', author_name: 'Nora' }])[2].title).toBe('Palabras de Nora para Ana')
    expect(slots().careers[1].slots.map((s) => s.title)).toEqual(['Carta de Daniel', 'Carta de Ana', 'Palabras de Sistemas para Daniel', 'Palabras de Sistemas para Ana'])
    expect(slots().careers[0].slots[0].empty).toContain('coordina un comité distinto de') // Laura only coordinates the committee of the new inductors
  })
  it('ends a letter saying in whose name it is written', () => {
    expect(signOff('to_lead', 'caos')).toBe('En representación del comité Caos')
    expect(signOff('from_group', null, 'Biomec')).toBe('En representación de la carrera Biomec')
    expect(signOff('from_neos', 'bienvenida')).toBe('De toda la generación')
    expect(signOff('committee', 'caos')).toBe('Coordi de Caos')
    expect(signOff('to_group', null, 'Biomec')).toBe('Coordi de Biomec')
  })
  it('keeps the card of a letter written for someone who no longer coordinates', () => {
    expect(shown(committee('caos', [{ term_id: 't1', kind: 'committee', committee: 'caos', coordi_id: 'n', message: 'viejo' }]))).toContain('committee:n')
    const gone: PassportWord = { term_id: 't1', kind: 'to_group', committee: null, coordi_id: 'x', message: 'viejo' }
    expect(shown(slotsOf(COMMITTEES, people, careers, [gone], 't1', '2710').stray)).toEqual(['to_group:x'])
  })
  it('says what is missing, and signs every letter with a nickname', () => {
    expect(view([])).toContain('Faltan las palabras de los coordis para los pasaportes de esta inducción')
    const html = view([coordis, { term_id: 't1', kind: 'committee', committee: 'caos', coordi_id: 'm', message: 'Fuego.', author_id: 'm', author_name: 'Mayo' }])
    expect(html).not.toContain('Faltan las palabras de los coordis')
    expect(html).not.toContain('sin firma.')
    expect(html).toContain('aria-label="Firma de Los coordis"')
    expect(html).toContain('aria-label="Firma de Mayo"')
    expect(html).toContain('Coordi de Caos')
    expect(html).toContain('Palabras de Minichips para Laura') // one card for each member of the committee of the new inductors
    expect(html).not.toContain('Solo los neoinductores')
    expect(html).toContain('Los inductores de Industrial') // its box is there although nobody coordinates for it yet
    expect(html).toContain('aria-label="Logo de Industrial"') // each box wears the seal of its group
    expect(html).not.toContain('El coordi de cada grupo es')
    expect(html).not.toContain('y los neoinductores</h2>') // Bienvenida is one more committee
    expect(html).toContain('Ir a Inductores')
    expect(stepOfIssue('Faltan las palabras de los coordis para los pasaportes de esta inducción.')).toBe('pasaporte')
  })
  it('lets only the right people be the author of each text', () => {
    const names = (kind: Parameters<typeof authorsFor>[0], committee: string | null, coordi: string | null) => authorsFor(kind, committee, coordi, people, careers.list).map((p) => p.passports!.full_name)
    expect(names('coordis', null, null)).toEqual([]) // all of them together
    expect(names('committee', 'caos', 'm')).toEqual(['Mario'])
    expect(names('to_lead', 'caos', 'm')).toEqual(['Nora'])
    expect(names('from_neos', 'bienvenida', 'l')).toEqual([]) // the whole generation signs: nobody is chosen
    expect(names('to_group', null, 'l')).toEqual(['Laura'])
    expect(names('from_group', null, 'l')).toEqual(['Camila']) // of Laura's group of careers
  })
  it('gives each person only their own letters', () => {
    const record = { term_id: 't1', passport_id: 'yo', committee: 'caos', committee_lead: false, term: { name: '2710', is_current: true } }
    const kinds = (r: typeof record, words: PassportWord[] = []) => { const l = lettersOf(r, words); return [...l.general, ...Object.values(l.byCommittee).flat()].map((x) => x.kind) }
    expect(kinds(record)).toEqual(['coordis', 'committee'])
    expect(kinds({ ...record, committee_lead: true })).toEqual(['from_inductors', 'from_group', 'to_lead']) // only whoever coordinates reads what the committee and the group wrote, and gets no envelope from themselves
    expect(kinds({ ...record, committee: 'bienvenida' })).toEqual(['coordis', 'committee', 'from_neos'])
    expect(kinds({ ...record, term: { name: '2700', is_current: false } })).toEqual(['coordis', 'committee']) // an old induction waits for nothing new
    const two: PassportWord[] = [{ term_id: 't1', kind: 'committee', committee: 'caos', coordi_id: 'a', message: '1' }, { term_id: 't1', kind: 'committee', committee: 'caos', coordi_id: 'm', message: '2' }, { term_id: 't1', kind: 'to_group', committee: null, coordi_id: 'a', message: '3' }]
    expect(kinds(record, two)).toEqual(['coordis', 'to_group', 'committee', 'committee'])
    expect(kinds({ ...record, passport_id: 'a' }, two)).not.toContain('to_group') // their own letter is not for themselves
    // the two coordis of a committee: its people read both letters; each coordi reads the other's, never their own, and only what was written to them
    const back: PassportWord[] = [...two, { term_id: 't1', kind: 'to_lead', committee: 'caos', coordi_id: 'a', message: 'para a' }, { term_id: 't1', kind: 'to_lead', committee: 'caos', coordi_id: 'm', message: 'para m' }]
    const caos = lettersOf({ ...record, passport_id: 'a', committee_lead: true }, back).byCommittee.caos
    expect(caos.map((l) => l.word?.message)).toEqual(['2', 'para a'])
    // what the new inductors write goes to each member, and only that member gets it
    const neos: PassportWord[] = [{ term_id: 't1', kind: 'from_neos', committee: 'bienvenida', coordi_id: 'yo', message: 'para mí' }, { term_id: 't1', kind: 'from_neos', committee: 'bienvenida', coordi_id: 'otro', message: 'para otro' }]
    expect(lettersOf({ ...record, committee: 'bienvenida' }, neos, { name: 'Tomi' }).byCommittee.bienvenida.filter((l) => l.kind === 'from_neos').map((l) => [l.title, l.word?.message])).toEqual([['Palabras de Minichips para Tomi', 'para mí']])
    const mine = lettersOf({ ...record, committee_lead: true }, [{ term_id: 't1', kind: 'from_group', committee: null, coordi_id: 'yo', message: 'Gracias', author_name: 'Sofi' }], { name: 'Tomi', group: 'Biomec' })
    expect(mine.general.map((x) => x.title)).toEqual(['Palabras de los inductores para los coordis', 'Palabras de Sofi para Tomi']) // not the one the coordis wrote: it is theirs
    expect(mine.byCommittee.caos.map((x) => x.title)).toEqual(['Palabras del comité Caos para Tomi'])
  })
  it('is addressed to the committee or to the group of careers when it is written to them, and by name when it is for one person', () => {
    const record = { term_id: 't1', passport_id: 'yo', committee: 'caos', committee_lead: false, extra_committees: ['bienvenida'], extra_leads: [], term: { name: '2710', is_current: true } }
    const me = { name: 'Tomi', group: 'Sistemas', coordis: [{ id: 's', name: 'Sara' }] }
    const addressed = (r: typeof record, words: PassportWord[] = []) => { const l = lettersOf(r, words, me); return [...l.general, ...Object.values(l.byCommittee).flat()].map((x) => [x.kind, x.addressee]) }
    expect(addressed(record)).toEqual([['coordis', null], ['to_group', 'Sistemas'], ['committee', 'Caos'], ['committee', 'Bienvenida'], ['from_neos', null]])
    const toMe: PassportWord[] = [{ term_id: 't1', kind: 'to_lead', committee: 'caos', coordi_id: 'yo', message: 'Gracias' }, { term_id: 't1', kind: 'from_group', committee: null, coordi_id: 'yo', message: 'Gracias' }]
    expect(addressed({ ...record, committee_lead: true, extra_committees: [] }, toMe).filter(([kind]) => kind !== 'coordis' && kind !== 'to_group')).toEqual([['from_inductors', 'Coordis'], ['from_group', null], ['to_lead', null]])
  })
  it('takes one letter of the inductors to the coordis, signed by someone who is not one, and only a coordi gets it', () => {
    const record = { term_id: 't1', passport_id: 'yo', committee: 'caos', committee_lead: true, term: { name: '2710', is_current: true } }
    const written: PassportWord[] = [{ term_id: 't1', kind: 'from_inductors', committee: null, message: 'Gracias', author_name: 'Sofi' }]
    const got = (r: typeof record, words: PassportWord[] = []) => lettersOf(r, words).general.filter((l) => l.kind === 'from_inductors')
    expect(got(record, written).map((l) => [l.title, l.addressee])).toEqual([['Palabras de Sofi para los coordis', 'Coordis']])
    expect(got(record).map((l) => l.title)).toEqual(['Palabras de los inductores para los coordis']) // its envelope waits
    expect(got({ ...record, committee_lead: false }, written)).toEqual([])
    expect(got({ ...record, term: { name: '2700', is_current: false } })).toEqual([])
    expect(signOff('from_inductors', null)).toBe('En representación de los inductores')
    const person = (passport_id: string, committee_lead: boolean): Candidate => ({ passport_id, committee: 'caos', committee_lead, extra_committees: [], extra_leads: [], passports: { full_name: passport_id, username: passport_id } })
    expect(authorsFor('from_inductors', null, null, [person('coordi', true), person('inductor', false)], []).map((p) => p.passport_id)).toEqual(['inductor'])
  })
  it('signs what the new inductors write with their whole generation, whatever name was saved', () => {
    const record = { term_id: 't1', passport_id: 'yo', committee: 'bienvenida', committee_lead: false, term: { name: '2710', is_current: true } }
    const neos = (r: typeof record, words: PassportWord[] = []) => lettersOf(r, words).byCommittee.bienvenida.filter((l) => l.kind === 'from_neos')
    const [waiting] = neos(record)
    expect([waiting.from, emptyLetter(waiting.kind, waiting.author)]).toEqual(['de Minichips', 'La generación Minichips dejará aquí sus palabras.'])
    const [written] = neos(record, [{ term_id: 't1', kind: 'from_neos', committee: 'bienvenida', coordi_id: 'yo', message: 'Gracias', author_name: 'Un neo' }])
    expect([written.title, signatureOf(written.word!), signedName(written.word!)]).toEqual(['Palabras de Minichips para Bienvenida', 'Minichips', null])
    const [later] = neos({ ...record, term: { name: '2999', is_current: true } }, []) // nobody entered in that semester
    expect([later.from, signatureOf({ term_id: 't1', kind: 'from_neos', committee: 'bienvenida', message: 'x' })]).toEqual(['de los neoinductores', 'Los neoinductores'])
  })
  it('announces the letter of the coordi of the career by their name, before and after it is written', () => {
    const record = { term_id: 't1', passport_id: 'yo', committee: 'caos', committee_lead: false, term: { name: '2710', is_current: true } }
    const me = { name: 'Tomi', group: 'Sistemas', coordis: [{ id: 's', name: 'Sara' }] }
    const career = (words: PassportWord[] = [], r: typeof record = record) => lettersOf(r, words, me).general.filter((l) => l.kind === 'to_group')
    const [waiting] = career()
    expect([waiting.title, waiting.from, waiting.word]).toEqual(['Carta de Sara', 'de Sara', null])
    expect(emptyLetter(waiting.kind, waiting.author)).toBe('Sara te dejará aquí unas palabras.')
    const written = career([{ term_id: 't1', kind: 'to_group', committee: null, coordi_id: 's', message: 'Hola', author_name: 'Sara' }])
    expect(written.map((l) => [l.title, l.word?.message])).toEqual([['Carta de Sara', 'Hola']]) // one sheet, not the letter and an envelope
    expect(career([], { ...record, term: { name: '2700', is_current: false } })).toEqual([])
    expect(lettersOf({ ...record, committee: 'bienvenida', committee_lead: true }, [], me).general.map((l) => l.kind)).toEqual(['from_inductors', 'to_group']) // who only coordinates the Chalecómite is not a coordi of their career
  })
})

describe('Usuarios (step 9): the summary and the new user on top, then a card per user', () => {
  const u = (id: string, full_name: string, role: 'admin' | 'runner' | 'base'): Profile => ({ id, full_name, username: full_name.toLowerCase(), role, event_id: role === 'admin' ? null : 'e1' })
  const users = [u('a', 'Coordi', 'admin'), u('r1', 'Ana', 'runner'), u('r2', 'Beto', 'runner'), u('r3', 'Caro', 'runner'), u('b1', 'Dani', 'base'), u('b2', 'Eva', 'base')]
  const teams: UserTeam[] = [
    { id: 't1', name: 'Vikingos', team_runners: [{ user_id: 'r1', is_gps_tracker: true }, { user_id: 'r2', is_gps_tracker: false }] },
    { id: 't2', name: 'Aztecas', team_runners: [] },
  ]
  const bases: UserBase[] = [{ id: 'x1', name: 'Atrio', base_staff: [{ user_id: 'b1' }] }, { id: 'x2', name: 'Biblioteca', base_staff: [] }]
  const noop = () => {}
  const view = (over = {}) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(UsuariosView, { eventName: 'Carrera 2710', hasEvent: true, users, orphans: [], teams, bases, meId: 'a', photosReady: true, busy: false, error: null, createError: null, creds: null, onCloseCreds: noop, onCreate: () => Promise.resolve(true), onPhoto: noop, onReset: noop, onDelete: noop, onAdopt: noop, ...over })))
  it('says in red what keeps the carrera from being enabled and in amber what is only recommended', () => {
    const found = userIssues(users, teams, bases, [u('o', 'Otro', 'runner')])
    expect(found.map((g) => [gapText(g), Boolean(g.blocking)])).toEqual([
      ['1 grupo sin ningún corredor: Aztecas.', true],
      ['1 base sin inductor: Biblioteca.', false],
      ['1 corredor sin grupo: asígnalos en Grupos participantes.', false],
      ['1 usuario de base sin base: asígnalos en Bases.', false],
      ['1 usuario sin carrera asignada: asígnalos aquí o elimínalos.', false],
    ])
    const twice: UserTeam[] = [{ id: 't1', name: 'A', team_runners: [{ user_id: 'r1', is_gps_tracker: false }] }, { id: 't2', name: 'B', team_runners: [{ user_id: 'r1', is_gps_tracker: true }] }]
    expect(userIssues(users, twice, []).map(gapText)).toEqual(['Ana está en más de un grupo.', '1 grupo sin corredor designado para el GPS: A.', '2 corredores sin grupo: asígnalos en Grupos participantes.', '2 usuarios de base sin base: asígnalos en Bases.'])
  })
  it('draws the summary in red, the form to create one on top and where each user is', () => {
    const html = view()
    expect(html).toContain('class="card step-hero short"')
    expect(html).toContain('3 corredores · 2 de base')
    expect(html).toContain('<dd>1<small>/2</small></dd>') // groups with a runner, with GPS, bases with an inductor
    expect(html).toContain('class="gap-group block"')
    expect(html).toContain('Grupo Vikingos · lleva el GPS')
    expect(html).toContain('Sin grupo: asígnalo en Grupos')
    expect(html).toContain('Sin base: asígnalo en Bases')
    expect(html.match(/class="card user-card short"/g)).toHaveLength(2)
    expect(html).toContain('Acceso de coordi') // the coordi keeps their own pass: photo and password
    expect(html).not.toContain('aria-label="Eliminar Coordi"') // nobody deletes themselves
    expect(html.indexOf('class="card user-card user-new"')).toBeLessThan(html.indexOf('<article class="card user-card')) // creating one is on top
  })
  it('keeps the users without a carrera apart, and is complete when nothing is missing', () => {
    expect(view({ orphans: [u('o', 'Otro', 'runner')] })).toContain('Sin carrera asignada')
    const full = view({ users: users.slice(0, 3).concat(users[4]), teams: teams.slice(0, 1), bases: bases.slice(0, 1) })
    expect(full).toContain('class="card step-hero full"')
    expect(full).toContain('Completo: cada grupo tiene sus corredores y su GPS, y cada base su inductor.')
  })
  it('suggests one access per group and per base with its name, and drops the ones that already have it', () => {
    // Vikingos and Atrio already have an account assigned; Aztecas and Biblioteca do not
    const list = suggestUsers(users, teams, bases)
    expect(list.map((x) => [x.full_name, x.username, x.role, x.placeId, x.gps])).toEqual([
      ['Aztecas', 'aztecas', 'runner', 't2', true], // nobody has its GPS: its access takes it
      ['Biblioteca', 'biblioteca', 'base', 'x2', false],
    ])
    expect(suggestUsers(users, teams, bases, ['aztecas']).map((x) => x.username)).toEqual(['aztecas2', 'biblioteca']) // taken in another carrera
    const made = [...users, u('n1', 'Aztecas', 'runner'), u('n2', 'Base Biblioteca', 'base')]
    expect(suggestUsers(made, teams, bases)).toEqual([]) // created with its name: not suggested again, assigned or not
    expect(placeUsername('Dioses Griegos', new Set())).toBe('dioses.griegos')
    expect(placeUsername('un nombre larguísimo de verdad muy largo', new Set()).length).toBeLessThanOrEqual(30)
    const html = view({ suggestions: list })
    expect(html).toContain('Crear los 2 usuarios')
    expect(html).toContain('aria-label="Crear el usuario de Aztecas"')
    expect(html).toContain('aria-label="Editar el usuario de Aztecas"')
    expect(html.indexOf('Usuarios sugeridos')).toBeGreaterThan(html.indexOf('Los usuarios')) // at the end of the page
    expect(view()).not.toContain('Usuarios sugeridos')
  })
  it('ends with the way to where somebody is moved, and the new user picks runner or base with a photo', () => {
    const html = view()
    expect(html).toContain('¿Un usuario quedó en el grupo o la base equivocada?')
    expect(html).toContain('Ir a Grupos')
    expect(html).toContain('Ir a Bases')
    expect(html).toContain('Agregar foto')
    expect(html).not.toContain('Inductor de base') // the role is called «base»
  })
  it('says what a user is in the coordinator words, never creates another coordi, and shows every new password in a window', () => {
    const html = view({ creds: { label: '2 usuarios creados', items: [{ full_name: 'Ana', username: 'ana.2710', password: 'x1' }, { full_name: 'Beto', username: 'beto.2710', password: 'x2' }] } })
    expect(html).toContain('Un usuario es el acceso con el que un inductor entra a la app durante la carrera, ya sea como corredor, o como base.')
    expect(html).toContain('Las contraseñas solo se muestran una vez al crearlas, así que cópialas.')
    expect(html).not.toContain('<option value="admin"')
    expect(html).toContain('ana.2710')
    expect(html).toContain('beto.2710')
    expect(html).toContain('role="dialog"')
    expect(html).toContain('Copiar todo')
    expect(html).toContain('Descargar')
  })
})

describe('the people Inductores puts in a group or a base are seen in Grupos and Bases', () => {
  const row = (id: string, name: string, nickname: string | null, team: string | null, base: string | null) => ({ id, team_id: team, base_id: base, passports: { full_name: name, username: name.toLowerCase(), nickname, photo_path: null } })
  it('groups the records by group and by base, by nickname (the name when there is none)', () => {
    const { teams, bases } = groupAssigned([row('1', 'Vanesa', 'Vane', 't1', null), row('2', 'Daniel', 'Dani', 't1', null), row('3', 'Nicolás', null, null, 'b1')])
    expect(teams.get('t1')?.map((p) => p.alias)).toEqual(['Dani', 'Vane'])
    expect(bases.get('b1')?.map((p) => p.alias)).toEqual(['Nicolás'])
    expect(teams.get('t2')).toBeUndefined()
  })
  it('a closed base card names them, and the open one lists them apart from the accounts of Usuarios, saying where to create those', () => {
    const base = { id: 'b1', name: 'Atrio', location_photo_path: null, lat: null, lng: null, sort_order: 0, base_details: null, base_questions: [], base_staff: [] } as unknown as BaseRow
    const card = (people?: { id: string; alias: string; username: string; photo_path: null }[]) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(BaseCard, { base, staff: [], taken: new Set<string>(), people, onChange: async () => {} })))
    expect(card([{ id: '1', alias: 'Dani', username: 'daniel', photo_path: null }])).toContain('<small class="base-people">')
    expect(card()).not.toContain('base-people')
    const list = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(AssignedPeople, { people: [{ id: '1', alias: 'Dani', username: 'daniel', photo_path: null }], what: 'base' })))
    expect(list).toContain('<strong>Dani</strong><small class="muted">@daniel</small>')
    expect(list).toContain('Cambiar en Inductores')
    expect(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(AssignedPeople, { people: [], what: 'grupo' })))).toContain('Nadie de Inductores en este grupo todavía.')
    const bases = read('src/pages/admin/Bases.tsx')
    expect(bases).toContain('Usuarios de la base')
    expect(bases).toContain('<Link to="../usuarios">Usuarios</Link>') // where the accounts of the bases are created
    expect(read('src/pages/admin/Grupos.tsx')).toContain('<AssignedPeople people={people} what="grupo" />')
  })
})
