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
    expect(COMMITTEE_LOGOS).toEqual({ meraki: 'morado', carrera: 'rojo', conzumo: 'verde', caos: 'naranja', clausura: 'azul oscuro', bienvenida: 'azul claro' })
    expect(hasLogo('meraki')).toBe(true)
    expect(hasLogo('inventado')).toBe(false)
    expect(hasLogo(null)).toBe(false)
    expect(logoUrl('caos')).toBe('/comites/caos-color.svg')
    expect(logoUrl('caos', true)).toBe('/comites/caos.svg')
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
