// lib/pdf.ts writes a PDF out of pictures, and lib/passportPdf.ts draws the pages of the passport as SVG: both are checked here without a browser
// (the pictures themselves are made by the browser; see /preview/pasaporte-pdf in development).
import fs from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { MemberPassportData } from '../../src/components/MemberPassport'
import { jpegPdf } from '../../src/lib/pdf'
import { passportPageSvgs, place, svgOf, wrap } from '../../src/lib/passportPdf'

// a 1 x 1 white JPEG
const JPEG = Uint8Array.from(
  atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='),
  (c) => c.charCodeAt(0),
)

const latin = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1')

describe('jpegPdf', () => {
  const pdf = jpegPdf(
    [
      { jpeg: JPEG, width: 1, height: 1 },
      { jpeg: JPEG, width: 1, height: 1 },
      { jpeg: JPEG, width: 1, height: 1 },
    ],
    { width: 420, height: 588, title: 'Pasaporte de Ángela (Pérez)' },
  )
  const text = latin(pdf)

  it('is a PDF with the pages it was given', () => {
    expect(text.startsWith('%PDF-1.4\n')).toBe(true)
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(text).toMatch(/\/Count 3 /)
    expect((text.match(/\/Type \/Page /g) ?? []).length).toBe(3)
    expect(text).toContain('/MediaBox [0 0 420 588]')
    expect((text.match(/\/Filter \/DCTDecode/g) ?? []).length).toBe(3)
  })

  it('has a table of positions that points exactly at every object (otherwise readers rebuild or refuse the file)', () => {
    const start = Number(/startxref\n(\d+)\n%%EOF/.exec(text)![1])
    expect(text.slice(start, start + 4)).toBe('xref')
    const rows = text.slice(start).split('\n').slice(2, 2 + 13) // the free entry and the 12 objects
    expect(rows[0]).toBe('0000000000 65535 f ')
    rows.slice(1).forEach((row, i) => {
      expect(row).toMatch(/^\d{10} 00000 n $/)
      expect(text.slice(Number(row.slice(0, 10))).startsWith(`${i + 1} 0 obj\n`)).toBe(true)
    })
  })

  it('declares the length of every picture stream it embeds', () => {
    expect([...text.matchAll(/\/Filter \/DCTDecode \/Length (\d+)/g)].map((m) => Number(m[1]))).toEqual([JPEG.length, JPEG.length, JPEG.length])
  })

  it('keeps the title in plain ASCII, escaped', () => {
    expect(text).toContain('/Title (Pasaporte de Angela \\(Perez\\))')
  })

  it('opens with a real PDF reader (written to the scratchpad when the folder exists, for a manual check)', () => {
    const dir = process.env.CARREAPP_SCRATCH
    if (dir && fs.existsSync(dir)) fs.writeFileSync(`${dir}/probe.pdf`, pdf)
    expect(pdf.length).toBeGreaterThan(JPEG.length * 3)
  })
})

describe('pieces of SVG', () => {
  it('svgOf takes the whole first svg, with the svgs nested inside it', () => {
    const html = '<span><svg a="1"><g/><svg b="2"><path/></svg><text>x</text></svg><span><svg>seal</svg></span></span>'
    expect(svgOf(html)).toBe('<svg a="1"><g/><svg b="2"><path/></svg><text>x</text></svg>')
    expect(svgOf('no svg here')).toBe('')
  })

  it('place sets the position and size, and makes ids unique so two pieces never share one', () => {
    const svg = '<svg viewBox="0 0 100 100" width="100%" height="100%" style="color:red"><defs><filter id="w"/><path id="t"/></defs><g filter="url(#w)"/><textPath href="#t"/></svg>'
    const a = place(svg, 3, 10, 20, 150, 150)
    expect(a).toContain('x="10" y="20" width="150" height="150"')
    expect(a).not.toContain('width="100%"')
    expect(a).not.toContain('style="color:red"')
    expect(a).toContain('id="p3-w"')
    expect(a).toContain('url(#p3-w)')
    expect(a).toContain('href="#p3-t"')
    expect(place(svg, 4, 0, 0, 1, 1)).toContain('id="p4-w"')
  })

  it('wrap breaks by words and never loses any', () => {
    expect(wrap('DANIEL ARTURO RODRÍGUEZ PEÑA', 16)).toEqual(['DANIEL ARTURO', 'RODRÍGUEZ PEÑA'])
    expect(wrap('', 10)).toEqual([])
    expect(wrap('Extraordinariamente', 5)).toEqual(['Extraordinariamente'])
  })
})

describe('the pages of the passport', () => {
  const term = (name: string, theme = 'mitologias', welcome: string | null = 'Gracias por darle vida a la inducción') => ({ id: `t${name}`, name, theme, is_current: true, welcome })
  const record = (role: 'runner' | 'base' | 'coordinator', extra = {}, name = '2710') => ({ id: `r${name}`, passport_id: 'p', term_id: `t${name}`, role, career: 'Ingeniería de Sistemas', culture: 'nordica', team_id: null, base_id: null, committee: 'caos', committee_lead: false, term: term(name), ...extra })
  const data = (role: 'runner' | 'base' | 'coordinator' = 'runner', person = {}, stamps: MemberPassportData['stamps'] = [], extra = {}): MemberPassportData => ({
    person: { id: 'p', username: 'ana.gomez', full_name: 'Ana María Gómez Ruiz', photo_path: null, nickname: 'Anita', song: { title: 'Mujeriego', artist: 'Ryan Castro', preview: 'https://audio-ssl.itunes.apple.com/a.m4a' }, generation: 'Generación 7', joined_term: '2024-2', ...person },
    records: [record(role, extra)],
    stamps,
    context: [{ record_id: 'r2710', team_id: 't', team_name: 'Dioses Nórdicos', team_photo_path: 'teams/a.jpg', partners: ['Sofía'], base_id: 'b', base_name: 'Atrio', base_photo_path: 'bases/a.jpg', event_id: null, event_name: null, event_active: false }],
    words: [{ term_id: 't2710', kind: 'coordis', committee: null, message: 'Gracias por darle vida a la inducción', author_name: 'Dani · Lau' }, { term_id: 't2710', kind: 'committee', committee: 'caos', message: 'Somos el fuego que enciende otros fuegos', author_name: 'Laura Martínez' }],
  })
  const pages = (d: MemberPassportData, photo: string | null = null) => passportPageSvgs({ data: d, assets: { photo, photos: { 'teams/a.jpg': 'data:image/jpeg;base64,TEAM', 'bases/a.jpg': 'data:image/jpeg;base64,BASE' }, font: 'data:font/woff2;base64,AAAA' }, render: (el) => renderToStaticMarkup(el) })

  it('are the cover, the identity, the sheet of the insignia and the one of the generation, the collection of committee stamps, the suitcase of the milestones and the three general pages of the committees, then the pages of the induction (cover of the induction, the coordis’ letter, the subtheme, committee and its letter, the group, two visas), then two blank ones', () => {
    const svgs = pages(data())
    expect(svgs).toHaveLength(21)
    for (const s of svgs) {
      expect(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840"')).toBe(true)
      expect(s.endsWith('</svg>')).toBe(true)
      expect(s).toContain('<style>')
      expect(s).toContain('font-face')
    }
  })

  it('the cover and the identity page are general: no theme, no committee, no role, no partner', () => {
    const [cover, dni] = pages(data('runner', {}, [], { committee_lead: true }))
    for (const s of [cover, dni]) {
      for (const word of ['MITOLOG', 'Mitolog', 'Nórdica', 'Caos', 'CAOS', 'Corredor', 'CORREDOR', 'Dioses', 'Sofía', 'COORDI']) expect(s, word).not.toContain(word)
    }
    expect(cover).toContain('INDUCCIÓN</text>') // only «Inducción» on the cover, without «Javeriana»
    expect(cover).not.toContain('INDUCCIÓN JAVERIANA')
    expect(cover).toContain('INGENIERÍA DE SISTEMAS')
    expect(dni).toContain('Generación 7')
    expect(dni).toContain('2024-2')
    expect(dni).toContain('Anita')
    expect(dni).not.toContain('«') // the nickname goes without guillemets
    expect(dni).toContain('Mujeriego') // the song is written, there is no notice in the PDF
    expect(dni).toContain('@ana.gomez')
    expect(dni).toMatch(/PUJ-\d{6}/)
  })

  it('the identity page is printed in the colour of the group of careers and has its logo as the watermark', () => {
    const [, sistemas] = pages(data('runner', { career: 'Ingeniería de Sistemas' }))
    const [, industrial] = pages(data('runner', { career: 'Ingeniería Industrial' }))
    expect(sistemas).not.toBe(industrial)
    const inks = (s: string) => new Set(s.match(/(?:fill|stroke)="(#[0-9a-f]{6})"/g))
    // the two groups of careers do not share the colour of the tag of the career
    const frame = (s: string) => /rx="15"[^>]*stroke="(#[0-9a-f]{6})"/.exec(s)?.[1]
    expect(frame(sistemas)).toBeTruthy()
    expect(frame(sistemas)).not.toBe(frame(industrial))
    expect(inks(sistemas).size).toBeGreaterThan(4)
    expect(sistemas).toContain('opacity=".1"') // the logo of the group, faint, behind everything
    expect(sistemas).not.toContain('DOCUMENTO DE IDENTIDAD') // no golden strip on the identity sheet
    expect(sistemas).not.toContain('>INDUCTOR<') // nor the golden tag under the photo
    expect(sistemas).toContain('>INGRESÓ<')
    expect(sistemas).toMatch(/<text x="300" y="38"[^>]*text-anchor="middle"[^>]*>PONTIFICIA UNIVERSIDAD JAVERIANA/) // university and names centred on the photo
  })

  it('the induction opens with its cover (number and theme), then the words of all the coordis, a signed letter', () => {
    const all = pages(data())
    const cover = all[10]
    expect(cover).toContain('>2710<')
    expect(cover).toContain('MITOLOGÍAS')
    expect(cover).toContain('TEMÁTICA')
    expect(cover).not.toContain('Nórdica') // the cover is the same for everybody: the culture comes on the next pages
    expect(cover).not.toContain('Dioses Nórdicos')
    expect(all[11]).toContain('Gracias por darle vida a la')
    expect(all[11]).toContain('Palabras de los') // «Palabras de … para …»
    expect(all[11]).toContain('Dani · Lau')
    expect(all[11]).toContain('Coordis de inducción')
    expect(all[11]).toMatch(/class="script">Los coordis</) // the cursive signature of all the coordis
  })

  it('then the subtheme they got with the group of their career', () => {
    const sub = pages(data())[12]
    expect(sub).toContain('TU SUBTEMÁTICA · 2710')
    expect(sub).toContain('NÓRDICA') // a subtheme with a medal: its name in gold, centred
    expect(sub).toContain('SISTEMAS') // the group of careers, on its plate; without the catalog the career says it
    // nothing said twice: no label, no sentence, no myth line
    expect(sub).not.toMatch(/TU GRUPO DE CARRERA|Con tu grupo te tocó|Runas, martillos/)
    expect(sub).not.toContain('Dioses Nórdicos')
  })

  it('then the committee with its words, and after them the group (runner) or the base (base) with the golden photo and who is with them', () => {
    const all = pages(data())
    const committee = all[13]
    expect(committee).toContain('EN 2710 ERES DE') // the induction is still running
    expect(committee).toContain('>CAOS<')
    expect(committee).toContain('>Tú<') // the person is on their team
    expect(committee).not.toContain('<image href="data:image/jpeg') // the photo of the group is on its own page
    expect(all[14]).toContain('Somos el fuego que enciende otros')
    expect(all[14]).toMatch(/class="script">Laura Martínez</) // signed with the nickname (the name when there is none)
    expect(all[14]).toContain('Coordi de Caos')
    const team = all[15]
    expect(team).toContain('PASE DORADO')
    expect(team).toContain('INDUCCIÓN 2710')
    expect(team).toContain('DIOSES NÓRDICOS')
    expect(team).toContain('>DNO<') // the destination, as an airport code
    expect(team).toContain('data:image/jpeg;base64,TEAM')
    expect(team).toContain('PASAJEROS')
    expect(team).toContain('>TÚ<') // the person is on board, first
    expect(team).toContain('>SOFÍA<')
    expect(team.indexOf('>TÚ<')).toBeLessThan(team.indexOf('>SOFÍA<'))
    const base = pages(data('base'))[15]
    expect(base).toContain('TRIPULACIÓN')
    expect(base).toContain('>ATR<')
    expect(base).toContain('data:image/jpeg;base64,BASE')
    expect(pages(data('coordinator'))[15]).not.toContain('<image href="data:image/jpeg')
  })

  it('give the coordi the captain’s pass in black and gold, with their own photo and nobody else', () => {
    const pilot = pages(data('coordinator'), 'data:image/jpeg;base64,MINE')[15]
    expect(pilot).toContain('COMANDANTE DE VUELO')
    expect(pilot).toContain('COORDI DE LA CARRERA')
    expect(pilot).toContain('>ANITA<')
    expect(pilot).toContain('>JV 2710<')
    expect(pilot).toContain('<image href="data:image/jpeg;base64,MINE"')
    expect(pilot).not.toContain('PASAJEROS')
    expect(pilot).not.toContain('>SOFÍA<')
    // without a photo, their initials
    expect(pages(data('coordinator'))[15]).toContain('>AM<')
  })

  it('the sheet of the committee is all in its colour, and black and gold for who coordinated it', () => {
    const plain = pages(data())[13]
    const lead = pages(data('runner', {}, [], { committee_lead: true }))[14]
    expect(lead).toContain('COORDINAS EN 2710')
    expect(lead).toContain('stop-color="#0b0a07"')
    expect(plain).not.toContain('stop-color="#0b0a07"')
    expect(plain).not.toBe(lead)
  })

  it('the committee keeps every name whole, gives who has no photo the colour of their career and its coordi a black and gold card', () => {
    const d = data()
    const mate = (id: string, full_name: string, nickname: string | null, is_lead = false) => ({ kind: 'committee' as const, record_id: 'r2710', committee: 'caos', person_id: id, full_name, nickname, photo_path: null, is_lead, career: 'Ingeniería Industrial' })
    d.people = [mate('a', 'Laura Ortiz', 'Lau', true), mate('b', 'Juan Sebastián Rey', 'Juan Sebastián'), mate('c', 'Maximiliano Ruiz', 'Maximiliano')]
    const sheet = pages(d).find((s) => s.includes('EN 2710 ERES DE'))!
    expect(sheet).toContain('>Maximiliano</text>')
    expect(sheet).toContain('>Juan</text>') // two words go in two rows
    expect(sheet).toContain('>Sebastián</text>')
    expect(sheet.match(/id="year\dtile"/g)).toHaveLength(4) // nobody has a photo here, the reader included
    expect(sheet.match(/fill="url\(#black\d\)"/g)).toHaveLength(1) // only the coordi
  })

  it('the yearbook and the golden pass never cut a name either', () => {
    const d = data()
    const person = (id: string, nickname: string) => ({ record_id: null, committee: null, person_id: id, full_name: `${nickname} Rey`, nickname, photo_path: null, is_lead: false, career: 'Ingeniería Industrial' })
    d.people = [
      ...['Juan Sebastián', 'Maximiliano', 'Sebastianchito'].map((nick, i) => ({ ...person(`g${i}`, nick), kind: 'generation' as const })),
      { ...person('p', 'Maximiliano Andrés'), kind: 'partner' as const, record_id: 'r2710' },
    ]
    const svgs = pages(d)
    const year = svgs.find((s) => s.includes('TU GENERACIÓN'))!
    for (const word of ['Juan', 'Sebastián', 'Maximiliano', 'Sebastianchito']) expect(year).toContain(`>${word}</text>`)
    const pass = svgs.find((s) => s.includes('PASE DORADO'))!
    expect(pass).toContain('>MAXIMILIANO ANDRÉS</text>')
    expect(pass.match(/id="year\dtile"/g)).toHaveLength(2) // neither of the two has a photo: the colour of their career
  })

  it('seals the letter of all the coordis with the medal of the theme, and only that one', () => {
    const svgs = pages(data())
    const ofAll = svgs.find((s) => s.includes('DE LOS COORDIS'))!
    expect(ofAll).toContain('mitologias-oro.webp')
    expect(ofAll).toContain('#e6d19a') // its envelope is the champagne one
    const committee = svgs.find((s) => s.includes('>CAOS · 2710<'))!
    expect(committee).not.toContain('mitologias-oro.webp')
    expect(committee).not.toContain('#e6d19a')
  })

  it('a coordinator of a committee gets the golden committee stamp and the letter of their group of careers', () => {
    const lead = pages(data('runner', {}, [], { committee_lead: true }))
    expect(lead[11]).toContain('Tus inductores te dejarán') // where the inductors get the letter of the coordis, a coordi gets the one written to them
    expect(lead[13]).toContain('para Anita') // a coordi also gets a letter from their group of careers, addressed to them
    expect(lead[13]).toContain('Tu grupo de carrera te dejará')
    expect(lead[14]).toContain('COORDI')
    expect(pages(data())[13]).not.toContain('COORDI')
  })

  it('a later induction brings its own pages and its theme, even one this version does not know (neutral), and the blank pages stay last', () => {
    const d = data()
    d.records = [{ ...record('runner', { culture: 'general' }, '2720'), term: term('2720', 'casas-de-harry-potter', null) } as never, ...d.records]
    const svgs = pages(d)
    expect(svgs).toHaveLength(30)
    expect(svgs[10]).toContain('>2720<')
    expect(svgs[10]).toContain('CASAS DE')
    expect(svgs[10]).not.toContain('Nórdica')
    expect(svgs[28]).toContain('PRÓXIMA PARADA') // the secret ticket of the next induction
    expect(svgs[29]).toContain('PÁGINAS PARA TUS PRÓXIMAS INDUCCIONES')
  })

  it('close the induction with the place of the group, its matches and what matters most, or with the podium', () => {
    const d = data()
    const record = d.records[0]
    d.results = [{ record_id: record.id, announced: true, team: 'Dioses', place: 3, teams: 12, podium: [], matches: [{ round: 1, base: 'Atrio', rival: 'Fénix', outcome: 'won' }] }]
    const closing = () => pages(d).find((s) => s.includes('CIERRE ·'))!
    expect(closing()).toContain('Llegada a destino')
    expect(closing()).toContain('>3.º<')
    expect(closing()).toMatch(/>1<\/text><text[^>]*>GANADO</)
    expect(closing()).toMatch(/>0<\/text><text[^>]*>PERDIDOS</)
    expect(closing()).not.toContain('TU RECORRIDO') // the sheet no longer draws the route
    expect(closing()).toContain('aria-label="Lo importante es servirle a los neos"')
    expect(closing()).not.toContain('COMPAÑERO')
    d.results = [{ record_id: record.id, announced: true, place: null, matches: [], podium: [{ place: 1, team: 'Fénix' }] }]
    expect(closing()).toContain('Fénix')
    d.results = [{ record_id: record.id, announced: false }]
    expect(closing()).toContain('RESULTADOS POR ANUNCIAR')
  })

  it('name every group of a tie on the podium, and break the long name of a base instead of running off the page', () => {
    const d = data('base')
    const tied = ['Titanes', 'Atlantes', 'Faraones', 'Dragones', 'Aztecas', 'Olimpicos', 'Valkirias', 'Centauros']
    const long = 'Plazoleta de los Fundadores y Bienhechores de la Universidad'
    d.context = [{ ...d.context![0], base_name: long }]
    d.results = [{ record_id: 'r2710', announced: true, place: null, teams: 12, matches: [], podium: [{ place: 1, team: 'Fénix' }, ...tied.map((team) => ({ place: 3, team }))] }]
    const closing = pages(d).find((s) => s.includes('CIERRE ·'))!
    for (const team of tied) expect(closing, team).toContain(team)
    expect(closing).not.toContain(`Base ${long}<`) // it does not go on a single line
    expect(closing).toContain('Universidad')
  })

  it('give whoever walks with no group the seal of the induction, not a medal with a question mark', () => {
    const d = data('runner')
    d.context = [{ ...d.context![0], team_name: null }]
    d.results = [{ record_id: 'r2710', announced: false }]
    const closing = pages(d).find((s) => s.includes('CIERRE ·'))!
    expect(closing).toContain('INDUCCIÓN EN CURSO')
    expect(closing).not.toContain('Puesto por anunciar')
    expect(closing).toContain('Cuando la coordinación finalice la Carrera')
  })

  it('print the ticket of the next induction with the sealed letter on board, and an opened letter whole before it', () => {
    const before = pages(data()).length
    const d = data()
    d.future = { next: '2730', letters: [
      { opens_in: '2710', written_at: '2026-05-08T12:00:00', opened: true, message: 'Hola desde el pasado' },
      { opens_in: '2730', written_at: '2026-12-31T12:00:00', opened: false, message: null },
    ] }
    const svgs = pages(d)
    expect(svgs).toHaveLength(before + 1)
    expect(svgs.at(-3)).toContain('Hola desde el pasado')
    expect(svgs.at(-3)).toContain('del futuro,') // on airmail paper, with its stamp and the broken wax
    expect(svgs.at(-3)).toContain('JAVERIANA, BOGOTÁ')
    expect(svgs.at(-3)).toContain('ABIERTA EN 2710')
    expect(svgs.at(-2)).toContain('INDUCCIÓN 2730')
    expect(svgs.at(-2)).toContain('Tu carta va a bordo')
    expect(svgs.at(-2)).toContain('NO ABRIR HASTA LA 2730')
    expect(svgs.at(-2)).not.toContain('Se abre en la')
    expect(svgs.at(-2)).not.toContain('Embarque por abrir')
  })

  it('grow with the stamps of an induction (six visas per page of the PDF) and never fewer than the empty pages that wait', () => {
    const stamp = (n: number) => ({ record_id: 'r2710', event_id: 'e', event_name: 'Carrera', kind: 'visited' as const, base_name: `Base ${n}`, base_key: `b${n}`, round_number: n, stamped_at: '2026-11-10T10:00:00Z' })
    expect(pages(data('runner', {}, Array.from({ length: 5 }, (_, i) => stamp(i + 1)))).length).toBe(21) // entry + 5 = 6 visas: one page, plus the empty one
    expect(pages(data('runner', {}, Array.from({ length: 20 }, (_, i) => stamp(i + 1)))).length).toBe(23) // 21 visas: four pages
  })

  it('stand on the visa page with no card nor caption, each one with its own tilt', () => {
    const stamp = (n: number) => ({ record_id: 'r2710', event_id: 'e', event_name: 'Carrera', kind: 'visited' as const, base_name: `Base ${n}`, base_key: `b${n}`, round_number: n, stamped_at: '2026-11-10T10:00:00Z' })
    const visa = pages(data('runner', {}, [stamp(1), stamp(2)]))[16]
    expect(visa).toContain('SELLOS ·')
    expect(visa).toContain('BASE 2')
    expect(visa).not.toContain('ya rompiste el hielo') // what a stamp means is said on the screen, when it is tapped
    const turns = [...visa.matchAll(/rotate\((-?\d+)/g)].map((m) => Number(m[1]))
    expect(new Set(turns).size).toBeGreaterThan(1)
  })

  it('the general pages of the committees show the symbol, the name, the general phrase and the description of each one, the same for every induction', () => {
    const [, , , , , , , one, two, three] = pages(data())
    expect(one).toContain('LOS COMITÉS · 1 DE 3')
    for (const [page, words] of [[one, ['Clausura', 'Meraki']], [two, ['Conzumo', 'Carrera']], [three, ['Caos', 'Bienvenida']]] as const) for (const w of words) expect(page, w).toContain(w)
    expect(one).toContain('Con el alma') // the general phrase of Meraki
    expect(two).toContain('La decisión siempre es tuya')
    for (const s of [one, two, three]) {
      expect(s).not.toContain('Homero') // nothing of the theme: these pages are general
      expect(s).not.toContain('Dionisio')
    }
  })

  it('draw the collection of committee stamps, in the colour of each committee and as a golden medal where the person coordinated', () => {
    const plain = pages(data())[5]
    expect(plain).toContain('>Tus comités<')
    expect(plain).toContain('>CAOS<')
    expect(plain).toContain('>INDUCCIÓN<')
    expect(plain).toContain('>2710<')
    expect(plain).toContain('LOS OTROS COMITÉS')
    expect(plain).not.toContain('#fffaf0')
    const lead = pages(data('runner', {}, [], { committee_lead: true }))[5]
    expect(lead).toContain('>COORDI<')
    expect(lead).toContain('fill:#fffaf0') // the face of the medal
    const foil = /fill="url\(#(p\d+-cs[^)]*m0)\)"/.exec(lead)![1] // the rosette and the crown take the foil of their own piece
    expect(lead).toContain(`id="${foil}"`)
    expect(lead).toContain('M-17 -60L-21 -81') // the crown
  })

  it('a person who was never in a committee has every one waiting on the collection, and no empty sheet in the induction', () => {
    const all = pages(data('runner', {}, [], { committee: null }))
    expect(all[5]).toContain('Aquí se estampan los comités en los que estés')
    for (const name of ['Clausura', 'Meraki', 'Conzumo', 'Carrera', 'Caos', 'Bienvenida']) expect(all[5], name).toContain(`>${name}<`)
    expect(all.join('')).not.toContain('Sin comité todavía')
    expect(all.join('')).not.toMatch(/EN 2710 (ERES|FUISTE) DE/)
  })

  it('the identity page of who has no photo: the campus in the colour of the group and the initials in relief', () => {
    const svgs = passportPageSvgs({ data: data('runner'), assets: { photo: null, campus: 'data:image/jpeg;base64,CAMPUS', font: 'data:font/woff2;base64,AAAA' }, render: (el) => renderToStaticMarkup(el) })
    expect(svgs[1]).toContain('data:image/jpeg;base64,CAMPUS')
    expect(svgs[1]).toContain('<feColorMatrix type="matrix"')
    expect(svgs[1]).toContain('<circle cx="300" cy="200" r="124"')
    const withPhoto = passportPageSvgs({ data: data('runner'), assets: { photo: 'data:image/jpeg;base64,FOTO', campus: null, font: 'data:font/woff2;base64,AAAA' }, render: (el) => renderToStaticMarkup(el) })
    expect(withPhoto[1]).not.toContain('<feColorMatrix')
    expect(withPhoto[1]).not.toContain('r="124"')
  })

  it('draws every medal on one sheet, then the story of the Cruz, and the generation with who is in it, the group mates with their photo and the coordi of the committee', () => {
    const base = data('runner', { second_career: 'Mecatrónica' }, [], { team_id: 't', committee_lead: false })
    const people = [
      { kind: 'partner' as const, record_id: 'r2710', committee: null, person_id: 'a', full_name: 'Sara Lucía Montes', nickname: 'Sarita', photo_path: 'people/sara.jpg', is_lead: false },
      { kind: 'committee' as const, record_id: 'r2710', committee: 'caos', person_id: 'b', full_name: 'Laura Martínez', nickname: 'Lau', photo_path: null, is_lead: true },
      { kind: 'committee' as const, record_id: 'r2710', committee: 'caos', person_id: 'c', full_name: 'Nicolás Rey', nickname: 'Nico', photo_path: null, is_lead: false },
      { kind: 'generation' as const, record_id: null, committee: null, person_id: 'd', full_name: 'Camila Rojas', nickname: 'Cami', photo_path: null, is_lead: false },
    ]
    const d: MemberPassportData = { ...base, people }
    const svgs = passportPageSvgs({ data: d, assets: { photo: null, photos: { 'people/sara.jpg': 'data:image/jpeg;base64,SARA' }, font: 'data:font/woff2;base64,AAAA' }, render: (el) => renderToStaticMarkup(el) })
    expect(svgs).toHaveLength(21) // a second career adds no sheet: both medals share one
    expect(svgs[2]).toContain('TUS INSIGNIAS') // every medal on one sheet
    expect(svgs[2]).toContain('>SISTEMAS</text>')
    expect(svgs[2]).toContain('>MECATRÓNICA</text>')
    expect(svgs[2]).toContain('CRUZ SAN PEDRO CLAVER') // the card that sends to its story
    expect(svgs[3]).toContain('DE DÓNDE VIENE TU INSIGNIA')
    expect(svgs[3]).toContain('distinciones más importantes')
    expect(svgs[3]).toContain('S. PEDRO CLAVER</text>') // the medal as the real one, with its name engraved
    expect(svgs[4]).toContain('TU GENERACIÓN')
    expect(svgs[4]).toContain('GENERACIÓN 7')
    expect(svgs[4]).toContain('Cami')
    expect(svgs[4]).toContain('>Tú<')
    // nobody here has a photo: each one a tile of colour with ids of its own, or they would borrow the first drawing
    expect(svgs[4]).toContain('id="year0tile"')
    expect(svgs[4]).toContain('id="year1tile"')
    expect(svgs[4]).toMatch(/id="p\d+-gm/) // the drawing of the group inside the tile
    const committee = svgs.find((s) => s.includes('EN 2710 ERES DE'))!
    expect(committee).toContain('>Lau<') // who coordinates first, with a golden frame
    expect(committee.indexOf('>Lau<')).toBeLessThan(committee.indexOf('>Tú<'))
    expect(committee).toMatch(/fill="url\(#black\d\)" stroke="#f4d575"/) // the coordi, in black and gold
    expect(committee).not.toContain('El fuego de Prometeo') // under the logo, only the name of the committee
    expect(committee).toContain('>Nico<')
    const team = svgs.find((s) => s.includes('PASE DORADO'))!
    expect(team).toContain('data:image/jpeg;base64,SARA') // her photo
    expect(team).toContain('>SARITA<')
  })

  it('no two drawings of a page share an id: two medals, two generation seals or two tiles would both show the first one', () => {
    const svgs = pages(data('runner', { second_career: 'Mecatrónica', generation: 'Barbies / Peluches' }, [], { career: 'Bioingeniería' }))
    for (const [n, svg] of svgs.entries()) {
      const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), `page ${n + 1}`).toEqual([])
    }
  })

  it('the cover prints the logo in gold, the same for every group of careers', () => {
    const cover = pages(data())[0]
    expect(cover).toContain('color:#ffc53d')
  })

  it('writes the title and the artist of the song of the person on the identity page', () => {
    const dni = pages(data('runner'))[1]
    expect(dni).toContain('CANCIÓN')
    expect(dni).toContain('Mujeriego')
    expect(dni).toContain('Ryan Castro')
  })

  it('never write what is not there: no nickname, song, generation or entry says so', () => {
    const dni = pages(data('runner', { nickname: null, song: null, generation: null, joined_term: null }))[1]
    expect(dni).toContain('Sin apodo')
    expect(dni).not.toContain('Sin canción') // the song is no longer a page of the passport: nothing to say when there is none
    expect(dni).toContain('Por definir')
  })

  it('escape what the coordinator typed (a nickname cannot break the page)', () => {
    const all = pages(data('runner', { nickname: '<b>"Tom & Jerry"</b>' })).join('\n')
    expect(all).not.toContain('<b>')
    expect(all).toContain('&lt;b&gt;')
  })

  it('use the photo when there is one and the initials when there is not', () => {
    expect(pages(data(), 'data:image/jpeg;base64,/9j/AAAA')[1]).toContain('href="data:image/jpeg;base64,/9j/AAAA"')
    expect(pages(data())[1]).toContain('>AM<')
  })
})
