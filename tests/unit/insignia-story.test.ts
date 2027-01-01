// The words of the sheets of the insignias and of the Cruz San Pedro Claver (explained ONCE, on its own sheet), and the medal opened big: alone.
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Insignia from '../../src/components/Insignia'
import PeoplePortraits from '../../src/components/PeoplePortraits'
import PersonCard from '../../src/components/PersonCard'
import CruzClaver from '../../src/components/CruzMedal'
import PassportWindow from '../../src/components/PassportWindow'
import { CRUZ_TEXT } from '../../src/lib/insigniaTexts'
import { rootPath } from '../static/helpers'

describe('insignia story', () => {
  it('the Cruz has its own text, in the words of the coordinator: what it is, whom it is for, and what it means in the Javeriana community', () => {
    expect(CRUZ_TEXT).toHaveLength(2)
    expect(CRUZ_TEXT[0]).toMatch(/^Es una de las distinciones más importantes que otorga la Pontificia Universidad Javeriana\./)
    expect(CRUZ_TEXT[0]).toMatch(/a un estudiante de cada carrera de pregrado/)
    expect(CRUZ_TEXT[1]).toMatch(/^Esta distinción lleva el nombre del jesuita/)
    expect(CRUZ_TEXT[1]).toMatch(/el conocimiento cobra verdadero sentido cuando se pone al servicio de los demás\.$/)
  })
  it('the story of the Cruz goes under its medal, in the same window', () => {
    const html = renderToStaticMarkup(createElement(PassportWindow, { shown: { eyebrow: 'De dónde vienen tus insignias', title: 'Cruz San Pedro Claver', kind: 'medal', piece: createElement(CruzClaver, { size: 320 }), story: CRUZ_TEXT.map((t, i) => createElement('p', { key: i }, t)) }, onClose: () => {} }))
    expect(html).toContain('pp-show medal with-story')
    expect(html).toContain('class="pp-show-story"')
    for (const text of CRUZ_TEXT) expect(html).toContain(text)
  })
  it('a medal opens big in the window of the seals: what it is in the head, the X to leave and the piece, without its story', () => {
    const html = renderToStaticMarkup(createElement(PassportWindow, { shown: { eyebrow: 'Tu insignia', title: 'Ingeniería Civil', kind: 'medal', piece: createElement(Insignia, { career: 'Ingeniería Civil', size: 320 }) }, onClose: () => {} }))
    expect(html).toContain('viewBox="0 0 200 374"') // with the ribbon
    expect(html).toContain('seal-modal compact pp-window') // the same window as the seals of the coordinator
    expect(html).toContain('Tu insignia')
    expect(html).toContain('aria-label="Cerrar"')
    expect(html).not.toContain('pp-show-story')
    const css = fs.readFileSync(rootPath('src/index.css'), 'utf8')
    expect(css).toMatch(/\.pp-show\.medal \.pp-show-piece \{[^}]*animation: medal-hang/) // it keeps swinging
  })
  it('every seal is put on the paper as it appears, on the sheets and in the window, and stays still for who asks for less motion', () => {
    const css = fs.readFileSync(rootPath('src/index.css'), 'utf8')
    for (const place of ['.theme-medallion > .seal-btn', '.subtheme-seal > .seal-btn', '.committee-emblem > .seal-btn', '.year-disc > .seal-btn', '.team-seal', '.closing-seal']) expect(css, place).toContain(place)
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
  it('opens from its own sheet of the passport: the card of the Cruz, each insignia, the theme seal and the generation', () => {
    const src = fs.readFileSync(rootPath('src/components/MemberPassport.tsx'), 'utf8')
    expect(src).toMatch(/setShown\(\{[^\n]*title: 'Cruz San Pedro Claver'[^\n]*kind: 'medal', piece: <CruzClaver[^\n]*story: CRUZ_TEXT/)
    expect(src).toMatch(/aria-label=\{m\.other \? 'Ver tu otra insignia en grande' : 'Ver tu insignia de la carrera en grande'\} onClick=\{\(\) => setShown\(\{[^\n]*kind: 'medal', piece: <Insignia career=\{m\.career\}/)
    expect(src).toMatch(/aria-label="Ver el sello de tu generación" onClick=\{\(\) => setShown\(\{[^\n]*kind: 'seal'/)
    expect(src).toMatch(/aria-label="Ver el sello de la temática" onClick=\{\(\) => setShown\(\{ eyebrow: 'Sello de la temática'/)
  })
})
