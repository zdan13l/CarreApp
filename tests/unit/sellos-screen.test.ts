// The seal workshop (Administración global → Sellos): an explanation, six sections as tabs, a card per seal, and ALL the inducciones by default.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { COMMITTEES } from '../../src/lib/committees'
import type { EventSeal } from '../../src/lib/eventSeals'
import type { GenerationRow } from '../../src/lib/seals'
import { eventLabel, SellosView, type EventOption, type SealBlock, type SellosViewProps } from '../../src/pages/admin/Sellos'
import type { MythSeal } from '../../src/lib/seals'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const ok = () => Promise.resolve(null)
const ev = (id: string, code: string, phase = 'enabled'): EventOption => ({ id, name: `Carrera ${code}`, code, is_test: false, term_id: null, coordinator_id: null, phase })
const events = [ev('e3', '2710'), ev('e2', '2630', 'archived')]
const seal: EventSeal = { id: 's1', event_id: 'e3', kind: 'base', ref: 'b1', shape: 'hexagon', color: '#8948d4', image_path: null }
const blocks: SealBlock[] = events.map((event, n) => ({
  event,
  elements: [{ kind: 'theme', ref: `t${n}`, name: 'Mitologías', template: 'mitologias' }, { kind: 'base', ref: `b${n}`, name: 'Biblioteca' }, { kind: 'base', ref: 'b1', name: 'Cancha', sealKey: 'horus' }],
  seals: n === 0 ? [seal] : [],
}))
const gen = (key: string, name: string, over: Partial<GenerationRow> = {}): GenerationRow => ({ key, name, term: '2610', sort_order: 1, kind: 'arch', ink: 2, source_file: null, shape: null, color: null, image_path: null, ...over })
const base: SellosViewProps = {
  kind: 'base', onKind: () => {}, eventId: null, onEvent: () => {}, events, blocks,
  generations: [gen('peluches', 'Peluches'), gen('minichips', 'Minichips', { kind: null, term: null })],
  groups: [{ id: 'g1', name: 'Tronicas', badge: { key: 'tronicas', image_path: null } }],
  committees: COMMITTEES, open: null, onOpen: () => {}, error: null, missing: false, loading: false,
  onSaveGeneration: ok, onResetGeneration: ok, onSaveCommittee: ok, onResetCommittee: ok, onSaveElement: ok, onResetElement: ok,
}
const render = (over: Partial<SellosViewProps> = {}) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(SellosView, { ...base, ...over })))

describe('the seal workshop', () => {
  it('opens with an explanation of what a seal is, like the other global screens', () => {
    const page = render()
    expect(page).toContain('class="card info-box"')
    expect(page).toContain('¿Qué es un sello?')
    expect(page).toContain('Un sello es una pequeña representación de inducción en el pasaporte y en la carrera.')
    expect(page).toContain('Aquí, en el taller se crean, y se editan todos los sellos')
    expect(page).toContain('Cada base imprime su sello en el pasaporte de quien pase por allí.')
  })

  it('has no line of rules under the tabs: the explanation says it once', () => {
    for (const kind of ['generation', 'group', 'committee', 'theme', 'subtheme', 'base'] as const) expect(render({ kind }), kind).not.toContain('seal-rule')
    expect(read('src', 'pages', 'admin', 'Sellos.tsx')).not.toContain('section.rule')
  })

  it('has the six sections as tabs, each with how many it has', () => {
    const page = render()
    for (const t of ['Generaciones', 'Grupos de carreras', 'Comités', 'Temática', 'Subtemáticas', 'Bases']) expect(page).toContain(`<strong>${t}</strong>`)
    expect(page.match(/role="tab"/g)).toHaveLength(6)
    expect(page).toContain('2 generaciones')
    expect(page).toContain('1 grupo<')
    expect(page).toContain('4 bases') // the bases of ALL the inducciones (2 each)
    expect(page).toContain('2 temáticas')
    const selected = page.split('role="tab"').filter((t) => t.includes('aria-selected="true"'))
    expect(selected).toHaveLength(1)
    expect(selected[0]).toContain('<strong>Bases</strong>') // the one that is open
  })

  it('shows ALL the inducciones by default, one under the other, and the one chosen alone', () => {
    const all = render()
    expect(all).toMatch(/role="radio" aria-checked="true" class="induction-chip on">Todas las inducciones<span class="induction-count">4</)
    expect(all).not.toContain('una debajo de la otra') // no line of text: the chips say it
    expect(all).toMatch(/<div class="induction-filter"><span class="induction-filter-label"[^>]*>.*Inducción<\/span><div class="induction-chips" role="radiogroup"/) // one box of its own
    expect(all).toMatch(/class="induction-chip archived"[^>]*>Carrera 2630<span class="induction-count">2</)
    expect(all.match(/class="seal-event"/g)).toHaveLength(2)
    expect(all).toContain('>Carrera 2710</h2>')
    expect(all).toContain('>Carrera 2630</h2>')
    const one = render({ eventId: 'e3' })
    expect(one.match(/class="seal-event"/g)).toHaveLength(1)
    expect(one).toMatch(/aria-checked="true" class="induction-chip on">Carrera 2710</)
    expect(one).toContain('2 bases')
    expect(one).not.toContain('>Carrera 2630</h2>')
    expect(render({ eventId: 'nope' })).toContain('No se encontró esa inducción')
  })

  it('a card per seal, the same size, with its button; a finalised carrera cannot be changed', () => {
    const page = render({ eventId: null })
    expect(page.match(/class="card seal-card"/g)).toHaveLength(30) // the 15 seals of the bases of each carrera (0060)
    expect(page).toContain('>Editar<') // the button only says «Editar», whatever seal it is
    expect(page).not.toContain('Editar el de')
    expect(page).toMatch(/Finalizada · solo lectura/)
    expect(page).toContain('aria-label="Ver en grande el sello de El ojo de Horus"') // tapping a seal opens it big
    const card = read('src', 'components', 'SealCard.tsx')
    expect(card).not.toContain('seal-zoom-actions') // the big seal has only the X: no buttons, no note under it
    const styles = read('src', 'index.css')
    expect(styles).toMatch(/\.seal-zoom-art \{[^}]*height: 19rem/) // one window size for every seal
    expect(styles).toMatch(/\.history-people \{ display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/) // the names of a committee's history: three per row, the same size
    const archived = page.slice(page.indexOf('aria-label="Carrera 2630"'))
    expect(archived).not.toContain('>Editar<') // a finalised carrera only shows its seals
    expect(archived).not.toContain('seal-card-add')
    expect(page).toContain('aria-label="Sellos de las bases de Carrera 2710"')
    expect(page).not.toContain('seal-extra') // not folded away: always in sight
    const css = read('src', 'index.css')
    expect(css).toMatch(/\.seal-grid:not\(:has\(\.seal-card\.open\)\) \{ grid-auto-rows: 1fr/)
    expect(css).toMatch(/\.seal-card\.open \{ grid-column: 1 \/ -1/)
  })

  it('the themes of all the inducciones are shown together: one seal per theme, one grid', () => {
    const all = render({ kind: 'theme' })
    expect(all.match(/class="seal-grid"/g)).toHaveLength(1) // not one section per carrera
    expect(all).not.toContain('class="seal-event"')
    expect(all.match(/class="card seal-card"/g)).toHaveLength(2) // the theme of each carrera
    expect(all).toContain('<span class="seal-card-eyebrow">Carrera 2710</span>')
    expect(all).toContain('<span class="seal-card-eyebrow">Carrera 2630 · finalizada</span>') // each card says which carrera it is of
    const one = render({ kind: 'theme', eventId: 'e3' })
    expect(one).toContain('class="seal-event"') // one inducción chosen: its own section as always
    expect(one).not.toContain('seal-card-eyebrow')
    expect(render({ kind: 'theme', blocks: blocks.map((b) => ({ ...b, elements: [] })) })).toContain('Ninguna carrera tiene temática todavía')
  })

  it('the permanent sections do not ask for an inducción', () => {
    for (const kind of ['generation', 'group', 'committee'] as const) {
      const page = render({ kind })
      expect(page, kind).not.toContain('Todas las inducciones')
      expect(page, kind).not.toContain('seal-event')
    }
    const gens = render({ kind: 'generation' })
    expect(gens).toContain('Entraron en 2610')
    expect(gens).toContain('Sin semestre de entrada')
    expect(gens).toContain('>Editar<')
    expect(gens).not.toContain('Editar el de siempre')
    expect(gens).not.toContain('Crear sello') // Minichips has the logo the app brings
    expect(gens).toContain('logo-seal')
    expect(render({ kind: 'generation', generations: [gen('mariposas', 'Mariposas', { kind: null })] })).toContain('Crear sello') // one the app brings nothing for
    expect(render({ kind: 'committee' }).match(/class="card seal-card"/g)).toHaveLength(COMMITTEES.length)
    expect(render({ kind: 'group' })).toContain('<h2>Tronicas</h2>')
  })

  it('knows what to say without inducciones, while loading, and with the migration pending', () => {
    expect(render({ events: [], blocks: [] })).toContain('Todavía no hay inducciones')
    expect(render({ loading: true })).toContain('Cargando…')
    expect(render({ missing: true })).toContain('Falta aplicar la migración 0037')
  })

  it('names an inducción by its code without repeating it', () => {
    expect(eventLabel(ev('x', '2710'))).toBe('Carrera 2710')
    expect(eventLabel({ ...ev('x', '2710'), name: 'Mitologías' })).toBe('2710 Mitologías')
    expect(eventLabel({ ...ev('x', ''), is_test: true })).toBe('Carrera de prueba')
  })

  it('keeps the rules of the workshop: only it saves seals, tied to the carrera of the card', () => {
    const src = read('src', 'pages', 'admin', 'Sellos.tsx')
    expect(src).toMatch(/event_id: event\.id, kind: e\.kind, ref: e\.ref/)
    expect(src).toMatch(/<CustomSealsManager eventId=\{event\.id\}/)
    expect(src).toMatch(/loadCatalog\(\)/)
    expect(src).not.toMatch(/Elige la inducción/)
  })
})

describe('the seal editor', () => {
  it('is a small studio: the seal big, and the shape, the colour and the picture in order, with the buttons at the bottom', () => {
    const src = read('src', 'components', 'SealEditor.tsx')
    for (const w of ['seal-studio', 'seal-stage', 'Previsualización del sello', 'Así se verá el sello', 'Forma', 'Color', 'Imagen', 'Subir imagen', 'Quitar imagen', 'Guardar sello']) expect(src, w).toContain(w)
    expect(src).toContain('SHAPES.map') // every shape drawn, not a drop-down
    expect(src).toContain('<ColorPick') // the colour wheel of the other screens
    expect(src).toContain('PALETTE.map') // and a few colours to start from
    expect(src).not.toMatch(/<select/)
    expect(src).not.toMatch(/type="color"/) // through ColorPick
  })

  it('renders its three sections and the eleven shapes', async () => {
    const { default: SealEditor } = await import('../../src/components/SealEditor')
    const html = renderToStaticMarkup(createElement(SealEditor, { name: 'Biblioteca', design: null, defaultColor: '#8948d4', onSave: ok }))
    expect(html).toContain('Así se verá el sello')
    expect(html.match(/class="shape-option/g)).toHaveLength(11)
    expect(html).toContain('shape-option on') // the one chosen
    expect(html.match(/class="swatch/g)?.length).toBeGreaterThanOrEqual(8)
    expect(html).toContain('Guardar sello')
    expect(html).not.toContain('Quitar imagen') // no picture yet
  })
})

describe('the workshop, reworked', () => {
  const gens = [gen('minichips', 'Minichips', { term: '2710', sort_order: 1 }), gen('sin', 'Pendiente', { term: null, sort_order: 0 }), gen('champi', 'Champiñones', { term: '2510', sort_order: 3 }), gen('barbies', 'Barbies', { term: '2630', sort_order: 2 }), gen('peluches', 'Peluches', { term: '2610', sort_order: 4 })]

  it('puts the generations from the oldest to the newest, whatever the order of the catalog', () => {
    const page = render({ kind: 'generation', generations: gens })
    const order = [...page.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1]).filter((n) => gens.some((g) => g.name === n))
    expect(order).toEqual(['Champiñones', 'Peluches', 'Barbies', 'Minichips', 'Pendiente'])
  })

  it('opens the editor in a pop-up that always says the name and the semester it entered, with a way out', () => {
    const closed = render({ kind: 'generation', generations: gens })
    expect(closed).not.toContain('seal-modal')
    expect(closed).toContain('aria-haspopup="dialog"') // the button says it opens a window
    const page = render({ kind: 'generation', generations: gens, open: 'peluches' })
    const modal = page.slice(page.indexOf('class="seal-modal"'))
    expect(modal).toContain('role="dialog"')
    expect(modal).toContain('Sello de la generación')
    expect(modal).toMatch(/<h2 id="[^"]+">Peluches<\/h2>/)
    expect(modal).toContain('<small>Entraron en 2610</small>')
    expect(modal).toContain('aria-label="Cerrar sin guardar"')
    expect(modal).toContain('>Cancelar<')
    expect(modal).toContain('Guardar sello')
    expect(page).not.toContain('class="card seal-card open"') // the card stays the same size: nothing opens under it
  })

  it('a seal of an inducción and a committee logo open the same way', () => {
    const theme = render({ kind: 'theme', eventId: 'e3', open: 'e3:t0' })
    expect(theme).toContain('Sello de la temática')
    expect(theme).toContain('<small>Carrera 2710</small>')
    const committee = render({ kind: 'committee', open: COMMITTEES[0].key })
    expect(committee).toContain('Logo del comité')
    expect(committee).toContain('Subir la imagen del comité') // a big place to drop the picture
    expect(committee).toContain('>Cancelar<')
    expect(render({ kind: 'theme', open: 'e2:t1' })).not.toContain('seal-modal') // a finalised carrera does not open
  })

  it('ends a section with a card that says where its things are made, with buttons', () => {
    const g = render({ kind: 'generation' })
    expect(g).toContain('class="card seal-more"')
    expect(g).toContain('href="/admin/generaciones"')
    expect(render({ kind: 'committee' })).toContain('href="/admin/comites"')
    const groups = render({ kind: 'group' })
    expect(groups).toContain('href="/admin/insignias"')
    expect(groups).toContain('href="/admin/programas"')
    expect(groups.match(/class="btn-like"/g)).toHaveLength(2)
  })

  it('asks before going back to the seal of always or taking a seal away', async () => {
    const { resetQuestion } = await import('../../src/components/SealEditor')
    expect(resetQuestion('Peluches', 'Volver al de siempre')).toMatchObject({ title: '¿Volver al sello de siempre?', confirmLabel: 'Sí, volver al de siempre' })
    expect(resetQuestion('Peluches', 'Volver al de siempre').message).toContain('«Peluches»')
    expect(resetQuestion('Olimpo', 'Volver al de 2710')).toMatchObject({ title: '¿Volver al sello de 2710?', confirmLabel: 'Sí, volver al de 2710' })
    expect(resetQuestion('Mitologías', 'Quitar sello')).toMatchObject({ title: '¿Quitar sello?', confirmLabel: 'Sí, quitar sello' })
    for (const f of ['SealEditor.tsx', 'CommitteeLogoEditor.tsx']) expect(read('src', 'components', f), f).toMatch(/confirmDialog\(\{ \.\.\.resetQuestion/)
  })

  it('shows the picture being edited: a blob: or data: address is used as it is, not as a file of /sellos', async () => {
    const { assetUrl } = await import('../../src/lib/seals')
    expect(assetUrl('blob:http://localhost:5173/abc')).toBe('blob:http://localhost:5173/abc')
    expect(assetUrl('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
    expect(assetUrl('https://x.supabase.co/storage/v1/object/public/photos/a.png')).toMatch(/^https:/)
    expect(assetUrl('ink/zeus.png')).toBe('/sellos/ink/zeus.png')
    expect(read('src', 'components', 'SealEditor.tsx')).toContain('Preparando la imagen…') // and says it is working on it, or why it could not
    expect(read('src', 'components', 'SealEditor.tsx')).toContain('No se pudo leer esa imagen')
  })
})

describe('the workshop, cleaner', () => {
  it('says nothing under a seal that the seal already shows', async () => {
    const { sealNote } = await import('../../src/components/ElementSeal')
    expect(sealNote({ kind: 'base', ref: 'b', name: 'Faro' }, seal)).toBe('')
    expect(sealNote({ kind: 'theme', ref: 't', name: 'Mitologías', template: 'mitologias' })).toBe('')
    expect(sealNote({ kind: 'subtheme', ref: 'nordica', name: 'Nórdica', theme: 't' })).toBe('')
    expect(sealNote({ kind: 'base', ref: 'b', name: 'Faro' }, undefined, false)).toBe('todavía no tiene sello propio en esta carrera') // another theme: still worth saying
    const page = render({ kind: 'base' }) + render({ kind: 'theme' }) + render({ kind: 'subtheme' })
    for (const gone of ['sello propio de esta carrera', 'el sello de la temática Mitologías', 'mientras no haga uno propio']) expect(page, gone).not.toContain(gone)
    expect(page).not.toMatch(/<small class="muted"><\/small>/) // no empty line either
  })

  it('the groups keep only their name (the card at the end explains where the seal comes from)', () => {
    const page = render({ kind: 'group' })
    expect(page).not.toContain('El icono central de su insignia, en el color del grupo<')
    expect(page).toContain('¿De dónde sale este sello?')
  })

  it('the seals of the bases (0060): first how many are loaded of 15 and how many the bases use, then the seals; at 15 no more are uploaded', async () => {
    const page = render({ kind: 'base', eventId: 'e3' })
    expect(page.indexOf('pool-summary')).toBeLessThan(page.indexOf('class="seal-grid"')) // the summary first
    expect(page).toContain('15 de 15')
    expect(page).toContain('sellos cargados')
    expect(page).toContain('Están los 15: ya no se pueden subir más')
    expect(page).toMatch(/<strong class="pool-stat-number">1<\/strong><span class="pool-stat-label">sello en uso/) // Cancha prints Horus
    expect(page).toContain('Lo usa: Cancha')
    expect(page).toContain('Sin usar')
    expect(page).toContain('1 base imprime el sello genérico con su nombre') // Biblioteca has none
    expect(page).toMatch(/<button type="button" class="seal-add" aria-haspopup="dialog" disabled="">/) // the 15 are there: the upload card is off
    expect(page).toContain('Ya están los 15 de esta carrera')
    expect(page).toContain('¿Qué base imprime cada sello?') // which base prints which seal is chosen inside the carrera
    expect(page).toContain('href="/admin/carreras/e3/bases"')
    const { poolSummary } = await import('../../src/components/CustomSealsManager')
    expect(poolSummary(0, 0, 3)).toMatchObject({ loaded: '0 de 15', room: 'Caben 15 sellos más', generic: '3 bases imprimen el sello genérico con su nombre', title: '3 bases sin sello propio', full: false, covered: false })
    expect(poolSummary(0, 0, 3).advice).toBe('Sube 3 sellos más para que cada base tenga el suyo.')
    // 4 seals for 4 bases is complete: the 15 are a maximum, not a goal
    expect(poolSummary(4, 4, 4)).toMatchObject({ room: 'Cada base tiene el suyo · caben 11 más', generic: '', title: '', advice: '', covered: true, full: false })
    expect(poolSummary(14, 11, 11)).toMatchObject({ used: 'Los usan 11 de sus 11 bases · 3 sin usar', generic: '', covered: true })
    expect(poolSummary(5, 3, 4).advice).toBe('Hay 2 sellos sin usar: elige uno para esa base en las Bases de la carrera.') // choose before uploading
    expect(poolSummary(15, 15, 16).advice).toMatch(/más bases que los 15/)
    expect(poolSummary(15, 1, 1).used).toBe('Lo usa 1 de su única base · 14 sin usar')
    const styles = read('src', 'index.css')
    expect(styles).toMatch(/button\.seal-add:disabled \{ cursor: default; opacity: 1; \}/) // full: the card looks the same, it just does not open
    expect(styles).toMatch(/:not\(\.cover\):not\(\.seal-add\) \{/)
    const src = read('src', 'components', 'CustomSealsManager.tsx')
    expect(src).toContain('<SealModal')
    expect(src).toContain('seal-studio') // the same studio as the editor of the workshop
    expect(src).toContain('<ColorField')
    expect(src).not.toMatch(/type="color"/)
    expect(src).toMatch(/updateSeal\(row/) // an uploaded seal is edited, not only deleted
    expect(src).toMatch(/kind: 'seal', ref: editing\.key/) // one of the 15 of the app is edited for the carrera
  })

  it('inside the carrera, Bases chooses the seal of each base, on its card, among the loaded ones and points to the workshop when some are missing', async () => {
    const { default: BaseSealPicker, MissingSealsNotice, sealChoices, sealStanding } = await import('../../src/components/BaseSealPicker')
    const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(MemoryRouter, null, el))
    const none = html(createElement(MissingSealsNotice, { eventId: 'e3', poolSize: 0, generic: 3 }))
    expect(none).toContain('Esta carrera todavía no tiene sellos de bases')
    expect(none).toContain('href="/admin/sellos?kind=base&amp;event=e3"')
    const short = html(createElement(MissingSealsNotice, { eventId: 'e3', poolSize: 9, generic: 2, unused: 0 }))
    expect(short).toContain('2 bases no tienen sello propio')
    expect(short).toContain('Cargar más sellos') // every loaded seal has a base: load more
    const spare = html(createElement(MissingSealsNotice, { eventId: 'e3', poolSize: 9, generic: 1, unused: 3 }))
    expect(spare).toContain('Hay 3 sellos sin usar: elige uno en su tarjeta.') // unused seals: choose one, nothing to upload
    expect(spare).not.toContain('Cargar más sellos')
    expect(html(createElement(MissingSealsNotice, { eventId: 'e3', poolSize: 15, generic: 1, unused: 14 }))).not.toContain('Cargar más sellos') // all 15 are loaded: choose one below
    expect(html(createElement(MissingSealsNotice, { eventId: 'e3', poolSize: 4, generic: 0 }))).toBe('') // 4 seals for 4 bases: nothing is missing
    const bases = [{ id: 'b1', name: 'Faro', sealKey: 'horus' }, { id: 'b2', name: 'Mercado', sealKey: null }]
    expect(sealStanding(15, bases, new Set(['horus']))).toEqual({ loaded: 15, used: 1, generic: 1, unused: 14 })
    const picker = html(createElement(BaseSealPicker, { eventId: 'e3', base: bases[1], bases, onChange: () => Promise.resolve() }))
    expect(picker).toContain('aria-label="Sello del pasaporte, Mercado: Genérico, con su nombre"')
    expect(picker).toContain('aria-haspopup="dialog"') // chosen in a window, with the seals drawn
    expect(picker).not.toContain('<select')
    const pool = [{ key: 'horus', name: 'Horus' }, { key: 'zeus', name: 'Zeus' }] as MythSeal[]
    expect(sealChoices(bases[1], bases, pool)).toEqual([
      { id: '', name: 'Genérico, con su nombre' },
      { id: 'horus', name: 'Horus', note: 'Lo tiene Faro: se intercambian' },
      { id: 'zeus', name: 'Zeus', note: undefined },
    ])
    expect(sealChoices(bases[0], bases, pool)[1].note).toBeUndefined() // its own seal says nothing
    const bases0 = read('src', 'pages', 'admin', 'Bases.tsx')
    expect(bases0).toContain('<MissingSealsNotice')
    expect(bases0).toContain('<BaseSealPicker')
    expect(bases0).toContain('workshopLink(\'base\', seals.eventId)') // and the way to the workshop is next to the list
    expect(read('src', 'lib', 'customSeals.ts')).toMatch(/rpc\('set_base_seal'/)
  })

  it('the seals are solid (no worn ink), the pop-ups wear the colour of the seal, and an uploaded seal takes the subthemes of its carrera', () => {
    for (const f of ['Stamp.tsx', 'InkSeals.tsx', 'Seals.tsx']) expect(read('src', 'components', f), f).not.toMatch(/feTurbulence|feDisplacementMap|wear\$\{uid\}/)
    const styles = read('src', 'index.css')
    expect(styles).toMatch(/\.seal-modal-head \{[^}]*var\(--band\)/) // the head is a band in the colour of the seal
    const pool = read('src', 'components', 'CustomSealsManager.tsx')
    expect(pool).toMatch(/accent=\{editing\.color\}/) // one of the 15 of the app, unedited, also brings its colour
    expect(pool).not.toMatch(/egipcia: 'Egipcia'/) // the list of Mitologías is gone
    expect(pool).toMatch(/subthemes\.map\(\(t\) => <option key=\{t\.key\}/)
    expect(read('src', 'pages', 'admin', 'Sellos.tsx')).toMatch(/subthemes=\{all\.filter\(\(x\) => x\.kind === 'subtheme'\)/)
  })

  it('the cancel button and the X of the pop-ups are red', () => {
    expect(read('src', 'components', 'SealModal.tsx')).toMatch(/className="ghost danger icon-btn seal-modal-close"/)
    for (const f of ['SealEditor.tsx', 'CommitteeLogoEditor.tsx', 'CustomSealsManager.tsx']) expect(read('src', 'components', f), f).toMatch(/className="ghost danger" disabled=\{busy\} onClick=\{onCancel\}>Cancelar</)
  })
})
