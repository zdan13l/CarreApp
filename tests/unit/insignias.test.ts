// The insignia of each group of careers: the final medal, in the colours of the flag of the Javeriana, drawn for each career and wired into the app.
import fs from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import { plateFit } from '../../src/lib/careers'
import Insignia, { INSIGNIA_KEYS, MedallaBadge } from '../../src/components/Insignia'
import { EMBLEM } from '../../src/components/InsigniaEmblems'
import { rootPath } from '../static/helpers'

const read = (p: string) => fs.readFileSync(rootPath(p), 'utf8')
const medal = (career: (typeof INSIGNIA_KEYS)[number], ribbon = true) => renderToStaticMarkup(createElement(MedallaBadge, { career, size: 120, ribbon }))

describe('insignia: the final medal', () => {
  it('draws the five careers, each with its name engraved and its OWN drawing in the blue of the flag', () => {
    expect(INSIGNIA_KEYS).toEqual(['sistemas', 'tronicas', 'biomec', 'civil', 'industrial'])
    const drawings = new Set<string>()
    for (const career of INSIGNIA_KEYS) {
      const svg = medal(career)
      expect(svg, career).toMatch(/role="img"/)
      expect(svg, career).toContain('var(--puj-blue)')
      expect(svg, career).not.toContain('JAVERIANA') // only the name of the group is engraved, at the bottom
      drawings.add(renderToStaticMarkup(createElement('svg', null, EMBLEM[career]())))
    }
    expect(drawings.size).toBe(5) // five different drawings
  })
  it('the five drawings share one style: white outline, filled dark-blue parts, light-blue lines and yellow touches', () => {
    for (const career of INSIGNIA_KEYS) {
      const svg = renderToStaticMarkup(createElement('svg', null, EMBLEM[career]()))
      expect(svg, career).toContain('stroke="white"') // the white outline
      expect(svg, career).toContain('black)') // the dark-blue fill (a mix of the blue of the flag with black)
      expect(svg, career).toContain('var(--puj-yellow)') // the yellow touches
      expect(svg, career).toContain('white)') // the light-blue lines (a mix of the blue with white)
      expect(svg, career).toMatch(/stroke-width="1[1-5]"/) // a bold outline, the same weight family in all of them
    }
  })
  it('has a big version with the clasp and the ribbon of the real Cruz (yellow, white, sky blue) and a plain medal for lists', () => {
    const big = medal('civil')
    const plain = medal('civil', false)
    for (const v of ['--puj-yellow', '--puj-white', '--cruz-celeste', '--puj-blue']) expect(big).toContain(v)
    // the very same ribbon as the Cruz: one drawing for both
    for (const f of ['src/components/Insignia.tsx', 'src/components/CruzMedal.tsx']) expect(read(f), f).toContain('<MedalRibbon')
    expect(plain).not.toContain('--puj-white') // no ribbon
    expect(big).toMatch(/viewBox="0 0 200 374"/)
    expect(plain).toMatch(/viewBox="2 64 196 196"/)
    expect(big.match(/rotate\(\d+\)/g)?.length).toBe(8) // the eight arms
  })
  it('the sizes of the medals come from one place: on the sheet, in the card of the Cruz, opened big and in the PDF', () => {
    const page = read('src/components/MemberPassport.tsx')
    expect(page).toMatch(/<Insignia career=\{m\.career\} size=\{MEDAL_SIZE\.sheet\}/)
    expect(page).toMatch(/<CruzClaver size=\{MEDAL_SIZE\.thumb\}/)
    for (const piece of ['<CruzClaver size={MEDAL_SIZE.zoom}', 'size={MEDAL_SIZE.zoom}']) expect(page).toContain(piece)
    const pdf = read('src/lib/passportPdf.ts')
    expect(pdf).toMatch(/Insignia, \{ career: medal\.career, size: MEDAL_SIZE\.pdf/)
    expect(pdf).toMatch(/CruzClaver, \{ size: MEDAL_SIZE\.pdf/)
    for (const code of [page, pdf]) expect(code).not.toMatch(/(<CruzClaver|<Insignia) [^>]*size=\{\d/)
  })
  it('a career without a drawing gets the generic medal with its own name, as the first career or the second', () => {
    const micro = renderToStaticMarkup(createElement(Insignia, { career: 'Microbiología', size: 80 }))
    expect(micro).toContain('aria-label="Insignia de MICROBIOLOGÍA: medalla con cinta"')
    expect(micro).not.toContain('INGENIERÍA') // it is not an engineering
    expect(renderToStaticMarkup(createElement(Insignia, { career: 'Ingeniería de Sistemas', size: 80 }))).toContain('aria-label="Insignia de SISTEMAS: medalla con cinta"')
  })
  it('the name under a medal is fitted to its plate by its longest word, so no word is cut in two', () => {
    expect(plateFit('Microbiología')).toEqual({ word: 13, long: false, narrow: false })
    expect(plateFit('Redes y Telecomunicaciones')).toEqual({ word: 18, long: true, narrow: true })
    expect(read('src/index.css')).toMatch(/\.medal-plate strong \{[^}]*font-size: clamp\(\.75rem, calc\(\(min\(100cqw, var\(--plate\)\)[^}]*var\(--word\)/)
    expect(read('src/components/MemberPassport.tsx')).toMatch(/'--word': plateFit\(plate\.name\)\.word/)
  })
  it('uses the flag and foil variables of the design system, never colour literals, the same in both modes', () => {
    for (const f of ['src/components/Insignia.tsx', 'src/components/MedalRibbon.tsx', 'src/components/InsigniaEmblems.tsx']) expect(read(f), f).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    const css = read('src/index.css')
    const blocks = [/\n:root \{[\s\S]*?\n\}/.exec(css)![0], /\n:root\[data-theme='light'\] \{[\s\S]*?\n\}/.exec(css)![0]]
    const values: Record<string, string> = { '--puj-yellow': '#f6cd00', '--puj-blue': '#2d5799', '--puj-white': '#ffffff' }
    for (const [token, value] of Object.entries(values)) {
      for (const b of blocks) expect(new RegExp(`${token}:\\s*${value};`).exec(b), token).toBeTruthy()
    }
  })
  it('is the insignia of the Insignias page, of the identity page of the passport and of its PDF', () => {
    expect(read('src/components/BadgeArt.tsx')).toMatch(/<MedallaBadge/) // the medal of each insignia in the Insignias page
    expect(read('src/pages/admin/Insignias.tsx')).toMatch(/<BadgeArt item=\{item\}/)
    expect(read('src/components/MemberPassport.tsx')).toMatch(/<Insignia career=\{m\.career\}/)
    const pdf = read('src/lib/passportPdf.ts')
    expect(pdf).toMatch(/createElement\(Insignia, \{ career/)
    expect(pdf).toMatch(/--puj-yellow:#f6cd00;--puj-blue:#2d5799/) // the isolated SVG of the PDF defines the colours of the flag
  })
})
