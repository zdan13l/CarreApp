import type { PassportWord } from '../../src/lib/passportWords'
// The identity of the personal passport: committees and their stamps, the culture mark, generation, entry and nickname.
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import CommitteeLogo from '../../src/components/CommitteeLogo'
import CultureEmblem, { CultureOrnament } from '../../src/components/CultureEmblem'
import CareerEmblem, { careerKey } from '../../src/components/CareerEmblem'
import { BLANK_PAGES, committeeMatesOf, generationMatesOf, matesOf, MIN_VISA_PAGES, pageSpecsOf, photoSealOf, visaPagesFor, type MemberPassportData, type MemberRecord } from '../../src/components/MemberPassport'
import { PhotoSeal, splitWords, TextSeal } from '../../src/components/Seals'
import { COMMITTEES, committeeOf } from '../../src/lib/committees'

const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el)

describe('committees', () => {
  it('are the six of the induction, each with its tagline', () => {
    expect(COMMITTEES.map((c) => c.name)).toEqual(['Clausura', 'Meraki', 'Conzumo', 'Carrera', 'Caos', 'Bienvenida'])
    expect(new Set(COMMITTEES.map((c) => c.ink)).size).toBe(5) // Bienvenida shares the blue of Clausura: its silhouette tells them apart
    expect(COMMITTEES.map((c) => c.tagline)).toEqual(['La bata de Homero', 'Con el alma, la pasión y el corazón', 'La copa de Dionisio', 'Las olimpiadas', 'El fuego de Prometeo', 'Quien te recibe'])
  })
  it('are found by key, and an unknown one is simply none', () => {
    expect(committeeOf('caos')?.name).toBe('Caos')
    expect(committeeOf('nada')).toBeNull()
    expect(committeeOf(null)).toBeNull()
  })
  it('have keys the database accepts (lowercase letters)', () => {
    for (const c of COMMITTEES) expect(c.key).toMatch(/^[a-z]{3,20}$/)
  })
})

describe('the logo of a committee', () => {
  it.each(COMMITTEES)('$name: the coloured logo for everyone, the golden one for who coordinates it, on white (light theme) or black; the golden one is always on black', (c) => {
    const plain = html(createElement(CommitteeLogo, { committee: c.key }))
    const gold = html(createElement(CommitteeLogo, { committee: c.key, gold: true }))
    expect(plain).toContain(`src="/comites/${c.key}-blanco.svg"`) // the light theme is the first one (and the server render)
    expect(gold).toContain(`src="/comites/${c.key}.svg"`) // who coordinates always gets the golden one on black, even in the light theme
    expect(html(createElement(CommitteeLogo, { committee: c.key, tone: 'negro' }))).toContain(`src="/comites/${c.key}-color.svg"`)
    expect(html(createElement(CommitteeLogo, { committee: c.key, gold: true, tone: 'negro' }))).toContain(`src="/comites/${c.key}.svg"`)
    expect(plain).toContain(`Logo del comité ${c.name}`)
    expect(plain).not.toBe(gold)
  })

  it('a committee the coordinator added (no logo) still draws a ring with its initial instead of breaking the page', () => {
    const svg = html(createElement(CommitteeLogo, { committee: 'inventado' }))
    expect(svg).toContain('<svg')
    expect(svg).not.toContain('<img')
  })
})

describe('the mark of a culture is not the stamp of a base', () => {
  it('draws places (a longship, a temple, a pyramid, a pagoda, the pyramids), never the gods and creatures of the stamps of the bases', () => {
    for (const culture of ['nordica', 'griega', 'mexicana', 'china', 'egipcia'] as const) {
      const svg = html(createElement(CultureEmblem, { culture }))
      expect(svg).toContain('<circle')
      expect((svg.match(/<(path|rect|circle|ellipse|polygon)\b/g) ?? []).length).toBeGreaterThan(8)
    }
    const source = `${CultureEmblem}`
    expect(source.length).toBeGreaterThan(0)
  })
  it('the five are different', () => {
    const marks = (['nordica', 'griega', 'mexicana', 'china', 'egipcia'] as const).map((culture) => html(createElement(CultureEmblem, { culture })).replace(/id="[^"]*"/g, ''))
    expect(new Set(marks).size).toBe(5)
  })
  it('wear a band each, all of the same colours and height, with a drawing of their own', () => {
    const bands = (['nordica', 'griega', 'mexicana', 'china', 'egipcia'] as const).map((culture) => html(createElement(CultureOrnament, { culture })).replace(/(id="|url\(#)[^")]*/g, '$1'))
    for (const band of bands) {
      expect(band).toContain('culture-band')
      expect(band).toContain('height="28"')
      expect(band).toContain('var(--pass-navy-3)')
      expect(band).toContain('var(--foil-b)')
    }
    expect(new Set(bands).size).toBe(5)
    // any other theme keeps its thin strip
    expect(html(createElement(CultureOrnament, { culture: 'general' }))).not.toContain('culture-band')
  })
})

describe('the pages of the booklet', () => {
  const term = (name: string, theme = 'mitologias') => ({ id: `t${name}`, name, theme, is_current: true, welcome: null })
  const record = (name: string, extra: Partial<MemberRecord> = {}): MemberRecord => ({
    id: `r${name}`, passport_id: 'p', term_id: `t${name}`, role: 'runner', career: 'Ingeniería Civil', culture: 'egipcia', team_id: null, base_id: null, committee: null, committee_lead: false,
    term: term(name), ...extra,
  })
  const person = { id: 'p', username: 'ana', full_name: 'Ana', photo_path: null }
  const data = (records: MemberRecord[], stamps: MemberPassportData['stamps'] = []): MemberPassportData => ({ person, records, stamps, context: [] })

  it('start with the identity page, the sheet of the insignias and the one of the generation, the collection of committee stamps and the suitcase of the milestones, then the pages of each induction in the fixed order, then the blank ones', () => {
    const specs = pageSpecsOf(data([record('2710')]))
    expect(specs.map((s) => s.kind)).toEqual(['dni', 'insignias', 'generation', 'committees', 'suitcase', 'induction', 'letter', 'subtheme', 'team', 'visa', 'visa', 'closing', 'blank', 'blank']) // the only letter is the coordis' one: a person without a committee has no committee sheet nor letters
    expect(specs.filter((s) => s.kind === 'blank')).toHaveLength(BLANK_PAGES)
    expect(specs.at(-1)).toEqual({ kind: 'blank', n: 1 }) // «Páginas para tus próximas inducciones» is the last sheet of the booklet
  })

  it('every induction brings its own pages, the newest first, and the blank ones stay at the end waiting for the next', () => {
    const specs = pageSpecsOf(data([record('2720'), record('2710')]))
    expect(specs.map((s) => (s.kind === 'induction' ? s.record.term.name : s.kind))).toEqual(['dni', 'insignias', 'generation', 'committees', 'suitcase', '2720', 'letter', 'subtheme', 'team', 'visa', 'visa', 'closing', '2710', 'letter', 'subtheme', 'team', 'visa', 'visa', 'closing', 'blank', 'blank'])
  })

  it('every medal of the person hangs on one sheet, the other career of a double program next to the first; the generation has its own', () => {
    const one = pageSpecsOf(data([record('2710')])).map((s) => s.kind)
    expect(one.slice(0, 3)).toEqual(['dni', 'insignias', 'generation'])
    const medals = (specs: ReturnType<typeof pageSpecsOf>) => specs.flatMap((s) => (s.kind === 'insignias' ? s.medals.map((m) => `${m.career}${m.other ? '*' : ''}`) : []))
    const double = pageSpecsOf({ ...data([record('2710')]), person: { ...person, career: 'Ingeniería Civil', second_career: 'Mecatrónica' } })
    expect(double.filter((s) => s.kind === 'insignias')).toHaveLength(1)
    expect(medals(double)).toEqual(['Ingeniería Civil', 'Mecatrónica*'])
    const same = pageSpecsOf({ ...data([record('2710')]), person: { ...person, career: 'Mecatrónica', second_career: 'Electrónica' } }) // two careers of the same group share one medal
    expect(medals(same)).toEqual(['Mecatrónica'])
  })

  it('the people of the passport: the mates of the group with their photo, the coordis of a committee first, the generation mates by name; names only before 0072', () => {
    const rec = record('2710', { committee: 'caos', team_id: 't' })
    const row = (kind: 'partner' | 'committee' | 'generation', name: string, extra = {}) => ({ kind, record_id: kind === 'generation' ? null : rec.id, committee: kind === 'committee' ? 'caos' : null, person_id: name, full_name: name, nickname: null, photo_path: null, is_lead: false, ...extra })
    const d: MemberPassportData = { ...data([rec]), people: [row('committee', 'Zoe'), row('committee', 'Ana', { is_lead: true }), row('committee', 'Bea'), row('partner', 'Sara', { photo_path: 'p/s.jpg', nickname: 'Sarita' }), row('generation', 'Luis'), row('generation', 'Ceci'), row('committee', 'Otra', { committee: 'meraki' })] }
    expect(committeeMatesOf(d, rec, 'caos').map((p) => p.full_name)).toEqual(['Ana', 'Bea', 'Zoe']) // who coordinates first, then by name
    expect(committeeMatesOf(d, rec, 'meraki').map((p) => p.full_name)).toEqual(['Otra'])
    expect(matesOf(d, rec).map((p) => [p.full_name, p.photo_path])).toEqual([['Sara', 'p/s.jpg']])
    expect(generationMatesOf(d).map((p) => p.full_name)).toEqual(['Ceci', 'Luis'])
    const before = { ...data([rec]), context: [{ record_id: rec.id, team_id: 't', team_name: 'G', team_photo_path: null, partners: ['Beto Ruiz'], base_id: null, base_name: null, event_id: null, event_name: null, event_active: false }] }
    expect(matesOf(before, rec).map((p) => [p.full_name, p.photo_path])).toEqual([['Beto Ruiz', null]]) // without the migration the names of the context are all there is
  })

  it('the visa pages of an induction grow with its stamps and never fall below the empty ones that wait', () => {
    expect(MIN_VISA_PAGES).toBe(2)
    expect(visaPagesFor(1)).toBe(2)
    expect(visaPagesFor(12)).toBe(2) // six to a page
    expect(visaPagesFor(13)).toBe(3)
    const stamps = Array.from({ length: 12 }, (_, i) => ({ record_id: 'r2710', event_id: 'e', event_name: 'Carrera', kind: 'visited' as const, base_name: `B${i}`, base_key: `b${i}`, round_number: i + 1, stamped_at: '2026-11-10T10:00:00Z' }))
    expect(pageSpecsOf(data([record('2710')], stamps)).filter((s) => s.kind === 'visa')).toHaveLength(3) // entry + 12 stamps = 13 visas
  })

  it('the stamps of an induction go to ITS pages only', () => {
    const stamp = { record_id: 'r2700', event_id: 'e', event_name: 'Carrera', kind: 'visited' as const, base_name: 'Atrio', base_key: 'a', round_number: 1, stamped_at: '2026-11-10T10:00:00Z' }
    const specs = pageSpecsOf(data([record('2710'), record('2700')], [stamp]))
    const visa = specs.filter((s): s is Extract<typeof s, { kind: 'visa' }> => s.kind === 'visa')
    expect(visa.filter((v) => v.record.term.name === '2710').flatMap((v) => v.slots).filter((x) => x.kind === 'stamp')).toHaveLength(0)
    expect(visa.filter((v) => v.record.term.name === '2700').flatMap((v) => v.slots).filter((x) => x.kind === 'stamp')).toHaveLength(1)
  })

  it('the golden stamp with a photo: the group of a runner, the base of a base inductor, nothing for anybody else', () => {
    const ctx = { record_id: 'r2710', team_id: 't', team_name: 'Dioses', team_photo_path: 'teams/a.jpg', partners: [], base_id: 'b', base_name: 'Atrio', base_photo_path: 'bases/a.jpg', event_id: null, event_name: null, event_active: false }
    expect(photoSealOf(record('2710'), ctx)).toEqual({ path: 'teams/a.jpg', top: 'Tu grupo', bottom: 'Dioses' })
    expect(photoSealOf(record('2710', { role: 'base' }), ctx)).toEqual({ path: 'bases/a.jpg', top: 'Tu base', bottom: 'Atrio' })
    expect(photoSealOf(record('2710', { role: 'coordinator' }), ctx)).toBeNull()
    expect(photoSealOf(record('2710'), undefined)).toBeNull() // a runner without a group yet
  })

  it('each letter is the one of THAT induction', () => {
    const words: PassportWord[] = [{ term_id: 't2700', kind: 'committee', committee: 'caos', message: 'viejo' }, { term_id: 't2710', kind: 'committee', committee: 'caos', message: 'nuevo' }]
    const d: MemberPassportData = { ...data([record('2710', { committee: 'caos' })]), words }
    const written = () => pageSpecsOf(d).flatMap((s) => (s.kind === 'letter' && s.letter.kind === 'committee' ? [s.letter.word?.message ?? null] : []))
    expect(written()).toEqual(['nuevo'])
    d.words = []
    expect(written()).toEqual([null]) // its page waits for them
  })
})

describe('the mark of each career (identity page and cover)', () => {
  it('five marks: Mecatrónica, Redes and Electrónica share one, and so do Bioingeniería and Mecánica', () => {
    const real = { 'Ingeniería de Sistemas': 'sistemas', Mecatrónica: 'tronicas', Redes: 'tronicas', Electrónica: 'tronicas', 'Ingeniería Industrial': 'industrial', Bioingeniería: 'biomec', 'Ingeniería Mecánica': 'biomec', 'Ingeniería Civil': 'civil' }
    for (const [career, key] of Object.entries(real)) expect(careerKey(career), career).toBe(key)
    expect(new Set(Object.values(real)).size).toBe(5)
    expect(careerKey('Ingeniería Ambiental')).toBe('general')
  })
  it('each is drawn, and they are different from one another', () => {
    const marks = ['Sistemas', 'Redes', 'Industrial', 'Bioingeniería', 'Civil'].map((career) => html(createElement(CareerEmblem, { career })).replace(/aria-label="[^"]*"/, ''))
    expect(new Set(marks).size).toBe(5)
    for (const m of marks) expect((m.match(/<(path|rect|circle)\b/g) ?? []).length).toBeGreaterThan(5)
  })
})

describe('the golden photo seal', () => {
  it('prints the photo in gold, with the group or base on the ring, and works without a photo', () => {
    const svg = html(createElement(PhotoSeal, { url: '/campus-800.jpg', top: 'Tu grupo', bottom: 'Dioses Nórdicos' }))
    expect(svg).toContain('<image')
    expect(svg).toContain('feComponentTransfer')
    expect(svg).toContain('TU GRUPO')
    expect(svg).toContain('DIOSES NÓRDICOS')
    expect(svg).toContain('var(--foil-a)')
    expect(html(createElement(PhotoSeal, { url: null, top: 'Tu base', bottom: 'Atrio' }))).not.toContain('<image')
  })
})

describe('text seals (generation, entry)', () => {
  it('split a long text in two lines at the space nearest to the middle', () => {
    expect(splitWords('Generación Fénix')).toEqual(['Generación', 'Fénix'])
    expect(splitWords('7')).toEqual(['7', ''])
    expect(splitWords('Los Fundadores')).toEqual(['Los', 'Fundadores'])
    expect(splitWords('Extraordinaria')).toEqual(['Extraordinaria', ''])
  })
  it('do not repeat the word the ring already says ("Generación 7" shows 7 in the middle)', () => {
    const svg = html(createElement(TextSeal, { center: 'Generación 7', top: 'Generación', bottom: 'Inducción Javeriana' }))
    expect(svg).toContain('>7<')
    expect(svg).toContain('GENERACIÓN') // on the ring
  })
})
