// The logo of a committee made from ONE picture: always the same circle, rings, stars and name; three versions drawn at once.
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import CommitteeLogo from '../../src/components/CommitteeLogo'
import { committeeLogoSvg, hexOfColour, logoDataUrl, tintStops } from '../../src/lib/committeeLogo'
import { COMMITTEES, hasFileLogo, hasLogo, setCommittees } from '../../src/lib/committees'
import { SECTIONS } from '../../src/lib/sealElements'

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const base = { art: 'https://x.test/committees/taller.png', name: 'Taller', uid: 't' }

describe('the template of a logo', () => {
  it('the circle, the rings, the stars, the picture and the name are always there', () => {
    const svg = committeeLogoSvg({ ...base, ink: 'gold', surface: 'negro' })
    expect(svg).toContain('viewBox="0 0 1000 1000"')
    expect(svg.match(/<circle cx="500" cy="500" r="(486|468)"/g)).toHaveLength(2) // the two rings
    expect(svg).toContain('<mask id="t-art"') // the picture is the mask of the ink
    expect(svg).toContain('https://x.test/committees/taller.png')
    expect(svg).toMatch(/<textPath[^>]*>TALLER<\/textPath>/) // the name, along the arc
    expect(svg).toContain('stop-color="#d4a548"') // the gold of the six logos
  })

  it('the gold one is on black; the colour one takes the colour of the committee on black or on white', () => {
    const gold = committeeLogoSvg({ ...base, ink: 'gold', surface: 'negro' })
    const onBlack = committeeLogoSvg({ ...base, ink: '#12ab9c', surface: 'negro' })
    const onWhite = committeeLogoSvg({ ...base, ink: '#12ab9c', surface: 'blanco' })
    expect(gold).toContain('stop-color="#1c1810"')
    expect(onBlack).toContain('stop-color="#1c1810"')
    expect(onBlack).not.toContain('stop-color="#d4a548"')
    expect(onWhite).toMatch(/<radialGradient id="t-bg"[^>]*><stop offset="0" stop-color="#ffffff"\/>/)
    expect(onWhite).not.toContain('#1c1810')
    expect(new Set([gold, onBlack, onWhite]).size).toBe(3)
  })

  it('the name grows as much as the arc allows and shrinks when it is long; it is escaped', () => {
    const size = (name: string) => Number(/font-size="(\d+)"/.exec(committeeLogoSvg({ ...base, name, ink: 'gold', surface: 'negro' }))![1])
    expect(size('Meraki')).toBeGreaterThan(size('Bienvenida'))
    expect(size('Bienvenida')).toBeGreaterThan(size('Comité de convivencia y bienestar'))
    const hostile = committeeLogoSvg({ ...base, name: '<script>alert(1)</script>', ink: 'gold', surface: 'negro' })
    expect(hostile).not.toContain('<script>')
    expect(hostile).toContain('&lt;SCRIPT&gt;')
  })

  it('two logos on one page do not mix their gradients', () => {
    const a = committeeLogoSvg({ ...base, uid: 'a', ink: 'gold', surface: 'negro' })
    const b = committeeLogoSvg({ ...base, uid: 'b', ink: '#ad3156', surface: 'blanco' })
    const ids = (s: string) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids(a).filter((i) => ids(b).includes(i))).toEqual([])
  })

  it('the data URL decodes to the same drawing (for the PDF)', () => {
    const o = { ...base, ink: '#ad3156', surface: 'blanco' as const }
    const url = logoDataUrl(o)
    expect(url.startsWith('data:image/svg+xml;base64,')).toBe(true)
    expect(decodeURIComponent(escape(atob(url.split(',')[1])))).toBe(committeeLogoSvg(o))
  })

  it('the colour foil keeps the hue of the committee', () => {
    const hue = (hex: string) => { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); const max = Math.max(r, g, b), min = Math.min(r, g, b); const d = max - min; return d === 0 ? 0 : (max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 }
    for (const hex of tintStops(['#f7e3a1', '#d4a548', '#a77a2a'], '#2f6fd0')) expect(Math.abs(hue(hex) - 217)).toBeLessThan(6)
    expect(hexOfColour('#ABCDEF')).toBe('#abcdef')
    expect(hexOfColour('rojo')).toBeNull()
    expect(hexOfColour(null)).toBeNull()
  })
})

describe('the logo of a committee in the app', () => {
  it('a committee with a picture is drawn over the template (golden for who coordinates, always on black); one without keeps its file or its ring', () => {
    const before = COMMITTEES.map((c) => ({ key: c.key, name: c.name, tagline: c.tagline, myth: c.myth, ink: c.ink, active: true }))
    try {
      setCommittees([...before, { key: 'taller', name: 'Taller', tagline: null, myth: null, ink: 1, active: true, color: '#12ab9c', logo_path: '/pic.png' }])
      expect(hasLogo('taller')).toBe(true)
      expect(hasFileLogo('taller')).toBe(false) // no file of its own: it is drawn
      const plain = renderToStaticMarkup(createElement(CommitteeLogo, { committee: 'taller', size: 80 }))
      expect(plain).toContain('<svg')
      expect(plain).toContain('/pic.png')
      expect(plain).toContain('stop-color="#ffffff"') // the light theme: on white
      const gold = renderToStaticMarkup(createElement(CommitteeLogo, { committee: 'taller', gold: true, size: 80 }))
      expect(gold).toContain('stop-color="#1c1810"') // who coordinates: always on black
      expect(gold).toContain('stop-color="#d4a548"') // and golden
      expect(renderToStaticMarkup(createElement(CommitteeLogo, { committee: 'meraki' }))).toContain('/comites/meraki-blanco.svg') // the six keep their files
    } finally {
      setCommittees(before)
    }
  })

  it('the seal workshop has a section for the committees where only the picture is uploaded', () => {
    expect(SECTIONS.map((s) => s.kind)).toContain('committee')
    expect(SECTIONS.find((s) => s.kind === 'committee')?.perCarrera).toBe(false) // a committee is for ever, not per carrera
    const sellos = read('src', 'pages', 'admin', 'Sellos.tsx')
    expect(sellos).toMatch(/kind === 'committee'/)
    expect(sellos).toContain('CommitteeLogoEditor')
    const editor = read('src', 'components', 'CommitteeLogoEditor.tsx')
    expect(editor).toContain('type="file"')
    expect(editor).toMatch(/Dorado sobre negro/)
    expect(editor).toMatch(/De color sobre negro/)
    expect(editor).toMatch(/De color sobre blanco/)
    expect(editor).not.toMatch(/type="color"/) // the colour is set in Comités: here only the picture
  })

  it('the picture goes to the photos bucket under committees/ and its path is kept in committees.logo_path', () => {
    const lib = read('src', 'lib', 'committeeLogo.ts')
    expect(lib).toMatch(/`committees\/\$\{key\}-\$\{crypto\.randomUUID\(\)\}\.png`/)
    expect(lib).toMatch(/update\(\{ logo_path: path \}\)/)
    expect(read('src', 'lib', 'catalog.ts')).toContain('general_phrase, color, logo_path')
  })
})
