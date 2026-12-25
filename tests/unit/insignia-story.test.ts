// The words of the sheets of the insignias and of the Cruz San Pedro Claver (explained ONCE, on its own sheet), and the medal opened big: alone.
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import Insignia from '../../src/components/Insignia'
import PeoplePortraits from '../../src/components/PeoplePortraits'
import PersonCard from '../../src/components/PersonCard'
import PassportWindow from '../../src/components/PassportWindow'
import { paragraphsOf, setBadgeTexts } from '../../src/lib/badgeTexts'
import { CAREER_TEXT, CRUZ_TEXT, ENGINEER_TEXT, defaultInsigniaParagraphs, insigniaText } from '../../src/lib/insigniaTexts'
import { rootPath } from '../static/helpers'

afterEach(() => setBadgeTexts([]))

describe('insignia story', () => {
  it('has a text for every career, written without gender (it speaks of «tu ingeniería»)', () => {
    expect(Object.keys(CAREER_TEXT).sort()).toEqual(['biomec', 'civil', 'general', 'industrial', 'sistemas', 'tronicas'])
    for (const [key, text] of Object.entries(CAREER_TEXT)) {
      expect(text, key).toMatch(/^Tu ingeniería /)
      expect(text.length, key).toBeGreaterThan(60)
    }
    expect(new Set(Object.values(CAREER_TEXT)).size).toBe(6) // each one says something different
  })
  it('picks the text of the career by its name, and the general one for a career the app does not know', () => {
    expect(insigniaText('Ingeniería de Sistemas').paragraphs[0]).toBe(CAREER_TEXT.sistemas)
    expect(insigniaText('Bioingeniería').paragraphs[0]).toBe(CAREER_TEXT.biomec)
    expect(insigniaText('Ingeniería Civil').paragraphs[0]).toBe(CAREER_TEXT.civil)
    expect(insigniaText('Arquitectura').paragraphs[0]).toBe(CAREER_TEXT.general)
    expect(insigniaText('Ingeniería Civil').custom).toBe(false)
  })
  it('the insignia no longer explains the Cruz San Pedro Claver: its text is about the career and about engineering', () => {
    expect(ENGINEER_TEXT).toMatch(/ingeniería/i)
    for (const key of Object.keys(CAREER_TEXT)) expect(defaultInsigniaParagraphs(key as keyof typeof CAREER_TEXT).join(' '), key).not.toMatch(/Claver/)
  })
  it('the Cruz has its own text: what it is, whom it is for, and what it means in the Javeriana community', () => {
    const text = CRUZ_TEXT.join(' ')
    expect(text).toMatch(/Cruz San Pedro Claver/)
    expect(text).toMatch(/distinciones más altas/)
    expect(text).toMatch(/cada carrera/)
    expect(text).toMatch(/escudo de la Universidad/)
    expect(text).toMatch(/servicio/)
    expect(text).toMatch(/comunidad javeriana/)
  })
  it('the text the coordinator wrote for an insignia replaces the one of the app, in paragraphs', () => {
    setBadgeTexts([{ key: 'civil', passport_text: 'Primero.\n\nSegundo  párrafo\ncon salto.' }, { key: 'sistemas', passport_text: '   ' }])
    expect(insigniaText('Ingeniería Civil')).toEqual({ paragraphs: ['Primero.', 'Segundo párrafo con salto.'], custom: true })
    expect(insigniaText('Ingeniería de Sistemas').custom).toBe(false) // blank = the one of the app
    expect(paragraphsOf('a\n\n\nb')).toEqual(['a', 'b'])
  })
  it('a medal opens big in the window of the seals: what it is in the head, the X to leave and the piece, without its story', () => {
    const html = renderToStaticMarkup(createElement(PassportWindow, { shown: { eyebrow: 'Tu insignia', title: 'Ingeniería Civil', kind: 'medal', piece: createElement(Insignia, { career: 'Ingeniería Civil', size: 320 }) }, onClose: () => {} }))
    expect(html).toContain('viewBox="0 0 200 374"') // with the ribbon
    expect(html).toContain('seal-modal compact pp-window') // the same window as the seals of the coordinator
    expect(html).toContain('Tu insignia')
    expect(html).toContain('aria-label="Cerrar"')
    for (const text of insigniaText('Ingeniería Civil').paragraphs) expect(html).not.toContain(text)
    const css = fs.readFileSync(rootPath('src/index.css'), 'utf8')
    expect(css).toMatch(/\.pp-show\.medal \.pp-show-piece \{[^}]*animation: medal-hang/) // it keeps swinging
  })
  it('every seal is put on the paper as it appears, on the sheets and in the window, and stays still for who asks for less motion', () => {
    const css = fs.readFileSync(rootPath('src/index.css'), 'utf8')
    for (const place of ['.theme-medallion > .seal-btn', '.subtheme-seal > .seal-btn', '.committee-seal-row > .seal-btn', '.generation-page > .seal-btn', '.team-seal', '.closing-seal']) expect(css, place).toContain(place)
    expect(css).toMatch(/\.pp-show\.seal \.pp-show-piece > \* \{ animation: seal-press/)
    expect(css).toMatch(/\.slot:not\(\.striking\) button\.slot-btn > :first-child \{ animation: seal-press/) // the new ones keep their own strike
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.pp-show \.pp-show-piece,[^{]*\{ animation: none !important; \}/)
  })
  it('a person opens big too: their photo (or initials) and what they study, with their name in the head', () => {
    const person = { kind: 'partner' as const, record_id: 'r', committee: null, person_id: 'p', full_name: 'Sara Lucía Montes', nickname: 'Sarita', photo_path: null, is_lead: false, career: 'Ingeniería Industrial', second_career: 'Derecho' }
    const html = renderToStaticMarkup(createElement(PassportWindow, { shown: { eyebrow: 'En tu grupo', title: 'Sarita', subtitle: person.full_name, kind: 'person', piece: createElement(PersonCard, { person }) }, onClose: () => {} }))
    for (const text of ['Sarita', 'Sara Lucía Montes', 'Ingeniería Industrial', 'Derecho', '>SL<']) expect(html).toContain(text)
    const list = renderToStaticMarkup(createElement(PeoplePortraits, { people: [person], size: 's' }))
    expect(list).toContain('aria-label="Ver la foto y la carrera de Sara Lucía Montes"')
    // without a career on record the card shows only the photo
    expect(renderToStaticMarkup(createElement(PersonCard, { person: { ...person, career: undefined, second_career: undefined } }))).not.toContain('person-career')
  })
  it('opens from its own sheet of the passport: the Cruz, each insignia, the theme seal and the generation', () => {
    const src = fs.readFileSync(rootPath('src/components/MemberPassport.tsx'), 'utf8')
    expect(src).toMatch(/setShown\(\{[^\n]*title: 'Cruz San Pedro Claver'[^\n]*kind: 'medal', piece: <CruzClaver/)
    expect(src).toMatch(/aria-label=\{m\.other \? 'Ver tu otra insignia en grande' : 'Ver tu insignia de la carrera en grande'\} onClick=\{\(\) => setShown\(\{[^\n]*kind: 'medal', piece: <Insignia career=\{m\.career\}/)
    expect(src).toMatch(/aria-label="Ver el sello de tu generación" onClick=\{\(\) => setShown\(\{[^\n]*kind: 'seal'/)
    expect(src).toMatch(/aria-label="Ver el sello de la temática" onClick=\{\(\) => setShown\(\{ eyebrow: 'Sello de la temática'/)
  })
})
