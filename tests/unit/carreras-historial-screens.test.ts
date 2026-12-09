// «Todas las carreras» and «Historial de resultados»: an explanation, the same bars and cards of the other global screens.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { EventRow } from '../../src/types'
import { CarrerasView, type CarrerasViewProps } from '../../src/pages/admin/Carreras'
import { HistorialView, ranked, type Archive } from '../../src/pages/admin/Historial'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const noop = () => {}
const ev = (id: string, code: string | null, phase: EventRow['phase'], is_test = false): EventRow => ({ id, name: is_test ? 'Carrera de prueba' : `Carrera ${code}`, code, phase, is_test, is_active: false, started_at: null, term_id: null, coordinator_id: null, max_travel_minutes: 10 })
const theme = (key: string, usedBy: string | null) => ({ key, name: key, usedBy }) as never
const baseProps: CarrerasViewProps = {
  events: [ev('t', null, 'enabled', true), ev('a', '2710', 'started'), ev('b', '2630', 'archived'), ev('c', '2610', 'archived')],
  counts: { a: { teams: 8, bases: 12, matches: 40 } },
  next: '2730', templates: [theme('mitologias', 'Carrera 2710'), theme('zodiaco', null)], free: [theme('zodiaco', null)], template: 'zodiaco', onTemplate: noop, busy: false, error: null, onCreate: noop,
}
const carreras = (over: Partial<CarrerasViewProps> = {}) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CarrerasView, { ...baseProps, ...over })))

describe('Todas las carreras', () => {
  it('opens straight on the carreras, without a box that explains what a carrera is', () => {
    const page = carreras()
    expect(page).not.toContain('class="card info-box"')
    expect(page).not.toContain('¿Qué es una carrera?')
  })

  it('creates a new one from the first tile of the open carreras: the next code, its theme and the button', () => {
    const page = carreras()
    expect(page).toContain('class="carrera-new"')
    expect(page.indexOf('class="carrera-new"')).toBeLessThan(page.indexOf('class="tc-wrap"')) // before the tickets, in the same grid
    expect(page).toContain('<span class="carrera-new-code" title="El código de la próxima carrera">2730</span>')
    expect(page).toMatch(/<option value="zodiaco"[^>]*>zodiaco<\/option>/)
    expect(page).toContain('Crear carrera 2730')
    expect(page).not.toContain('catalog-add') // no wide bar with a lonely button any more
  })

  it('with no free theme it sends the coordi to create one, instead of a button that does nothing', () => {
    const none = carreras({ free: [], templates: [] })
    expect(none).toContain('class="carrera-new blocked"')
    expect(none).toContain('Todavía no hay temáticas')
    expect(none).toContain('href="/admin/programas?vista=tematicas"')
    expect(none).toContain('Crear una temática')
    expect(none).not.toContain('Crear carrera')
    expect(carreras({ free: [] })).toContain('Todas las temáticas ya las usa una carrera')
  })

  it('two sections with their count: the open ones (the test one first, then the newest) and the finished ones', () => {
    const page = carreras()
    expect(page).toContain('En preparación y en curso')
    expect(page).toContain('2 carreras')
    expect(page).toContain('Finalizadas')
    const codes = [...page.matchAll(/class="tc-code[^"]*">([^<]+)</g)].map((m) => m[1])
    expect(codes).toEqual(['PRUEBA', '2710', '2630', '2610'])
    expect(page).toContain('<div><dt>grupos</dt><dd>8</dd></div><div><dt>bases</dt><dd>12</dd></div><div><dt>cruces</dt><dd>40</dd></div>') // three figures, not a sentence
    expect(page).not.toContain('Configuración abierta') // the long notes of each state are gone from the tickets
    expect(page).toContain('Permanente') // the test carrera says so with a chip
  })

  it('the finished ones end with a card to the history; with none, a real empty state', () => {
    const page = carreras()
    expect(page).toContain('Sus puntajes quedan guardados')
    expect(page).toContain('href="/admin/historial"')
    const none = carreras({ events: [ev('a', '2710', 'started')] })
    expect(none).toContain('class="card seal-more carrera-history empty"')
    expect(none).toContain('Todavía no hay carreras finalizadas')
    expect(none).toContain('Ver el historial')
  })

  it('the tickets are the same size', () => {
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.carrera-grid \{ grid-auto-rows: 1fr; \}/)
    expect(css).toMatch(/\.carrera-grid \.carrera-pass, \.carrera-grid \.tc \{ height: 100%; \}/)
  })
})

const archive = (id: string, over: Partial<Archive> = {}): Archive => ({
  id, event_name: `Carrera ${id}`, term_name: '2710', archived_at: '2027-01-22T20:30:00Z', matches_played: 4,
  standings: [{ team: 'Sirenas', points: 5 }, { team: 'Fénix', points: 9 }, { team: 'Titanes', points: 6 }, { team: 'Quimeras', points: 8 }, { team: 'Dioses', points: 2 }],
  results: [{ round: 2, base: 'Biblioteca', team_a: 'Fénix', team_b: 'Titanes', item: 'barra', winner: 'Fénix', voided: false }, { round: 1, base: 'Atrio', team_a: 'Fénix', team_b: 'Quimeras', item: 'minijuego', winner: null, voided: true }],
  ...over,
})
const historial = (archives: Archive[], over: Partial<Parameters<typeof HistorialView>[0]> = {}) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(HistorialView, { archives, loading: false, missing: false, error: null, onRemove: noop, ...over })))

describe('Historial de resultados', () => {
  it('opens with what the history is', () => {
    const page = historial([archive('2710')])
    expect(page).toContain('<h1>Historial de resultados</h1>')
    expect(page).toContain('¿Qué es el historial de resultados?')
    expect(page).toContain('Las carreras no se eliminan')
  })

  it('ranks by points and shows the podium and the rest of the table', () => {
    expect(ranked(archive('x').standings).map((s) => s.team)).toEqual(['Fénix', 'Quimeras', 'Titanes', 'Sirenas', 'Dioses'])
    expect(ranked([{ team: 'A', points: 3 }, { team: 'B', points: 3 }]).map((s) => s.team)).toEqual(['A', 'B']) // a tie keeps the order it was saved in
    const page = historial([archive('2710')])
    expect(page).toMatch(/place-1[^>]*>.*Fénix.*<b>9<\/b>/s)
    expect(page).toMatch(/place-2[^>]*>.*Quimeras.*<b>8<\/b>/s)
    expect(page).toMatch(/place-3[^>]*>.*Titanes.*<b>6<\/b>/s)
    expect(page).toContain('<caption class="sr-only">El resto de la tabla final</caption>')
    expect(page).toMatch(/<td>4<\/td><td>Sirenas<\/td><td class="num">5<\/td>/)
    expect(historial([archive('x', { standings: [{ team: 'A', points: 1 }] })])).not.toContain('<table') // no rest to show
    expect(historial([archive('x', { standings: [] })])).toContain('no guardó puntos')
  })

  it('each point is a row, round by round (in order): where, who against who, the item and the winner', () => {
    const page = historial([archive('2710')])
    expect(page.indexOf('Ronda 1')).toBeLessThan(page.indexOf('Ronda 2'))
    expect(page).toContain('2 rondas')
    expect(page).toContain('<span class="point-where">Biblioteca</span>')
    expect(page).toMatch(/Fénix <small>vs<\/small> Titanes/)
    expect(page).toContain('<span class="point-item">Barra</span>')
    expect(page).toContain('<strong class="point-winner">Fénix</strong>')
    expect(page).toContain('<em class="point-winner none">No se jugó</em>')
  })

  it('a card per saved carrera with its date and its delete button, the same size at rest', () => {
    const page = historial([archive('2710'), archive('2630')])
    expect(page.match(/class="card archive-card"/g)).toHaveLength(2)
    expect(page).toContain('Inducción 2710')
    expect(page).toContain('4 cruces terminados')
    expect(page).toContain('aria-label="Borrar el historial de Carrera 2710"')
    expect(read('src', 'index.css')).toMatch(/\.archive-grid:not\(:has\(\.archive-points\[open\]\)\) \{ grid-auto-rows: 1fr/)
  })

  it('knows what to say while loading, with nothing saved and with the migration pending', () => {
    expect(historial([], { loading: true })).toContain('Cargando…')
    const empty = historial([])
    expect(empty).toContain('class="empty-state history-empty" role="status"')
    expect(empty).toContain('Todavía no hay resultados guardados')
    expect(empty).not.toContain('quedan aquí para siempre') // just the title: the box above already says what is saved
    expect(historial([], { missing: true })).toContain('0028_event_archives.sql')
    expect(historial([], { error: 'No se pudo borrar.' })).toContain('role="alert"')
  })

  it('still asks before deleting', () => {
    const src = read('src', 'pages', 'admin', 'Historial.tsx')
    expect(src).toContain('¿Borrar este historial de ${a.event_name}?')
    expect(src).toContain('No se puede deshacer.')
  })
})
