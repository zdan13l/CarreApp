// The six logos of the committees: ONE drawing for ever (public/comites), golden for who coordinates the committee and in the colour of the committee for
// everyone else (made by scripts/tint-committee-logos.ts), and the general pages of the passport that introduce them.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { COMMITTEE_LOGOS, COMMITTEES, committeeIntroPages, hasLogo, logoUrl } from '../../src/lib/committees'
import { usesMythology } from '../../src/lib/eventSealStore'
import { TINTS, tintHex } from '../../scripts/tint-committee-logos'

const dir = path.join(__dirname, '..', '..', 'public', 'comites')
const read = (f: string) => fs.readFileSync(path.join(dir, f), 'utf8')
/** The drawing without its colours (and without the gradient of the disc, which is the white one in the white versions). */
const shapes = (svg: string) => svg.replace(/<radialGradient id="bg"[\s\S]*?<\/radialGradient>/, '').replace(/#[0-9a-fA-F]{6}\b/g, '#')
const hueOf = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return 0
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return h * 60
}

describe('the logos of the committees', () => {
  it('every committee of the app has its logo, and the colours are the ones of the committees', () => {
    expect(COMMITTEES.map((c) => c.key).sort()).toEqual(Object.keys(COMMITTEE_LOGOS).sort())
    expect(COMMITTEE_LOGOS).toEqual({ meraki: 'morado', carrera: 'rojo', conzumo: 'vino', caos: 'naranja', clausura: 'azul oscuro', bienvenida: 'azul claro' })
    expect(hasLogo('meraki')).toBe(true)
    expect(hasLogo('inventado')).toBe(false)
    expect(hasLogo(null)).toBe(false)
    // the three versions of a logo: the golden one (always on black) and the colour on black or on white
    expect(logoUrl('caos', true, 'negro')).toBe('/comites/caos.svg')
    expect(logoUrl('caos', false, 'negro')).toBe('/comites/caos-color.svg')
    expect(logoUrl('caos', false, 'blanco')).toBe('/comites/caos-blanco.svg')
    expect(logoUrl('caos', true, 'blanco')).toBe('/comites/caos.svg') // there is no golden version on white
    expect(logoUrl('caos')).toBe('/comites/caos-color.svg')
  })

  it.each(Object.keys(COMMITTEE_LOGOS))('%s: the golden logo and the coloured one exist, are the same drawing and differ only in colour', (key) => {
    const gold = read(`${key}.svg`)
    const colour = read(`${key}-color.svg`)
    expect(gold).toMatch(new RegExp(`<title>${key.toUpperCase()}</title>`))
    expect(colour).toMatch(new RegExp(`<title>${key.toUpperCase()}</title>`))
    expect(gold).toContain('stop-color="#d4a548"') // the gold of the logo
    expect(colour).not.toContain('stop-color="#d4a548"')
    expect(colour.replace(/#[0-9a-fA-F]{6}\b/g, '#').length).toBe(gold.replace(/#[0-9a-fA-F]{6}\b/g, '#').length) // the same shapes: only the colours change
    expect(colour).not.toBe(gold)
  })

  it.each(Object.keys(COMMITTEE_LOGOS))('%s: the white version has a white disc and the same shapes, and there is no gold-on-white one', (key) => {
    const gold = read(`${key}.svg`)
    for (const file of [`${key}-blanco.svg`]) {
      const svg = read(file)
      expect(svg, file).toMatch(/<radialGradient id="bg"[^>]*><stop offset="0" stop-color="#ffffff"\/>/)
      expect(svg, file).not.toContain('stop-color="#1c1810"') // the warm black of the disc is gone
      expect(shapes(svg), file).toBe(shapes(gold))
    }
    expect(fs.existsSync(path.join(dir, `${key}-blanco-dorado.svg`))).toBe(false)
    const fade = /<linearGradient id="fadeG"[\s\S]*?<\/linearGradient>/.exec(gold)?.[0]
    if (fade) expect(read(`${key}-blanco.svg`)).toContain(fade) // the mask that fades the art works on luminance: it is not inverted
  })

  it('the colour of each committee is the same in the logo, the cards of the panel (both themes) and the PDF', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'index.css'), 'utf8')
    for (const key of Object.keys(COMMITTEE_LOGOS)) expect(css.match(new RegExp(`--committee-${key}: #[0-9a-f]{6}`, 'g')), key).toHaveLength(2) // dark and light theme
    expect(css).toContain('--committee-bienvenida: #6c98e3') // the periwinkle blue the coordi chose
    expect(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'Comites.tsx'), 'utf8')).toMatch(/committeeAccent\(c\)/)
    const pdf = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'lib', 'passportPdf.ts'), 'utf8')
    for (const key of Object.keys(COMMITTEE_LOGOS)) expect(pdf, key).toMatch(new RegExp(`${key}: '#[0-9a-f]{6}'`))
  })

  it('the tint moves the gold to the hue of the committee and leaves whites and greys alone', () => {
    for (const [key, tint] of Object.entries(TINTS)) {
      const moved = tintHex('#d4a548', tint)
      const diff = Math.abs(hueOf(moved) - tint.hue)
      expect(Math.min(diff, 360 - diff), key).toBeLessThan(4)
    }
    expect(tintHex('#ffffff', TINTS.meraki)).toBe('#ffffff')
    expect(tintHex('#808080', TINTS.carrera)).toBe('#808080')
    expect(hueOf(tintHex('#d4a548', TINTS.meraki))).toBeGreaterThan(250) // purple
    expect(hueOf(tintHex('#d4a548', TINTS.carrera))).toBeGreaterThan(340) // red
  })

  it('the service worker does not precache the logos (about 3 MB): they load when a page shows them', () => {
    expect(fs.readFileSync(path.join(__dirname, '..', '..', 'vite.config.ts'), 'utf8')).toMatch(/globIgnores: \[[^\]]*'\*\*\/comites\/\*\*'/)
  })
})

describe('the general pages of the committees in the passport', () => {
  it('every committee comes with a description and a general phrase, except the phrase of Bienvenida that is still pending', () => {
    for (const c of COMMITTEES) expect(c.description.length, c.key).toBeGreaterThan(60)
    expect(COMMITTEES.filter((c) => !c.phrase).map((c) => c.key)).toEqual(['bienvenida'])
  })

  it('hold two committees each', () => {
    const pages = committeeIntroPages()
    expect(pages.map((p) => p.length)).toEqual([2, 2, 2])
    expect(pages.flat().map((c) => c.key)).toEqual(COMMITTEES.map((c) => c.key))
  })

  it('the drawings of Mitologías are used when there is no carrera to say otherwise', () => {
    expect(usesMythology(null)).toBe(true)
    expect(usesMythology('unknown')).toBe(true)
  })
})
