// The insignia opened in the passport: the medal at a big size and what it says about the career (and about engineering). The Cruz San Pedro Claver it
// comes from is explained ONCE, on its own sheet.
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import InsigniaStory, { CruzStory } from '../../src/components/InsigniaStory'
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
  it('shows the big medal with its ribbon, the name of the career and its paragraphs', () => {
    const html = renderToStaticMarkup(createElement(InsigniaStory, { career: 'Ingeniería Civil' }))
    expect(html).toContain('Tu insignia')
    expect(html).toContain('viewBox="0 0 200 374"') // with the ribbon
    expect(html).toContain('Ingeniería Civil')
    for (const text of insigniaText('Ingeniería Civil').paragraphs) expect(html).toContain(text)
    expect(html).not.toContain('Claver')
  })
  it('the Cruz opens big: the medal with the name of the saint and its three paragraphs', () => {
    const html = renderToStaticMarkup(createElement(CruzStory))
    expect(html).toContain('Cruz San Pedro Claver')
    expect(html).toContain('S. PEDRO CLAVER')
    expect(html).toContain('S. PEDRO CLAVER</text>') // the face with the name, as on the real medal
    for (const text of CRUZ_TEXT) expect(html).toContain(text)
  })
  it('opens from its own sheet of the passport (one for the career, one for the other career), in the same zoom as the stamps', () => {
    const src = fs.readFileSync(rootPath('src/components/MemberPassport.tsx'), 'utf8')
    expect(src).toMatch(/aria-label=\{m\.other \? 'Ver tu otra insignia en grande' : 'Ver tu insignia de la carrera en grande'\} onClick=\{\(\) => setZoom\(<InsigniaStory career=\{m\.career\} other=\{m\.other\} \/>\)\}/)
    expect(src).toMatch(/className="moment zoom member-zoom"/)
  })
})
