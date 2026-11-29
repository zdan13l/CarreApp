// The six committee logos are drawn once, in gold on black (public/comites/<key>.svg). From that one drawing this script makes the other two versions: the
// colour of the committee on black and on white. Who COORDINATES a committee always gets the golden one on black, so there is no gold-on-white version.
//   <key>.svg                 black background, gold (who coordinates)  (the drawing itself)
//   <key>-color.svg           black background, the colour of the committee
//   <key>-blanco.svg          white background, the colour of the committee
// Each of the three also has a copy WITHOUT the name (<key>-sin-nombre.svg, <key>-color-sin-nombre.svg, <key>-blanco-sin-nombre.svg): when a committee is
// renamed, the name is written over that copy so the logo and the committee always carry the same name.
// The colour of a committee: every warm colour of the logo (the gold, the browns, the warm blacks) is moved to its hue, keeping the lightness. The white
// versions turn the lightness upside down (the highlights of the black logo become the ink of the white one) and make the disc white.
//   npx tsx scripts/tint-committee-logos.ts
// Run it again whenever a gold logo changes. The colours of the committees:
//   Meraki purple · Carrera red · Caos orange · Clausura dark blue · Bienvenida light blue · Conzumo wine (the cup of Dionisio)
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** `gamma` below 1 lightens the lights and the mids (Bienvenida is a light periwinkle blue) without touching the darks that make the black disc. */
type Tint = { hue: number; sat: number; light: number; gamma?: number }
export const TINTS: Record<string, Tint> = {
  meraki: { hue: 268, sat: 1.0, light: 1.0 },
  carrera: { hue: 354, sat: 1.1, light: 0.95 },
  caos: { hue: 24, sat: 1.15, light: 1.0 },
  clausura: { hue: 224, sat: 0.95, light: 0.86 },
  bienvenida: { hue: 218, sat: 1.1, light: 1.05, gamma: 0.8 },
  conzumo: { hue: 342, sat: 0.9, light: 0.78 },
}

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function fromHsl(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360 / 360
  const hue = (p: number, q: number, t: number) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p }
  if (s === 0) return [l * 255, l * 255, l * 255]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q
  return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255]
}
const hex2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
const rgbOf = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
const hexOf = ([r, g, b]: [number, number, number]) => `#${hex2(r)}${hex2(g)}${hex2(b)}`

/** Moves a warm colour (gold, brown, warm black) to the hue of the committee; whites and greys stay. */
export function tintHex(hex: string, t: Tint): string {
  const [h, s, l] = toHsl(...rgbOf(hex))
  if (s < 0.08) return hex
  if (h < 15 || h > 70) return hex
  const lifted = t.gamma && l >= 0.15 ? Math.pow(l, t.gamma) : l
  return hexOf(fromHsl(t.hue, Math.min(1, s * t.sat), Math.min(0.97, lifted * t.light)))
}

/** The lightness turned upside down (black becomes white, the pale highlights become the darkest ink); the hue stays. */
export function invertHex(hex: string): string {
  const [h, s, l] = toHsl(...rgbOf(hex))
  return hexOf(fromHsl(h, s, Math.min(0.98, Math.max(0.02, 1 - l))))
}

/** The same logo for a white background: every colour inverted, except the mask that fades the art into the name (it works on luminance), and a white disc. */
export function onWhite(svg: string): string {
  const mask = /<linearGradient id="fadeG"[\s\S]*?<\/linearGradient>/.exec(svg)?.[0] ?? ''
  const guarded = mask ? svg.replace(mask, '@@FADE@@') : svg
  const inverted = guarded.replace(/#[0-9a-fA-F]{6}\b/g, invertHex)
  const white = inverted.replace(/<radialGradient id="bg"[\s\S]*?<\/radialGradient>/, '<radialGradient id="bg" cx="50%" cy="44%" r="55%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.65" stop-color="#fdfcfa"/><stop offset="1" stop-color="#f7f5f0"/></radialGradient>')
  return mask ? white.replace('@@FADE@@', mask) : white
}

/** The logo without the name: the last drawing (the glyphs of the name, filled with the gradient `goldText`) is taken out. */
export const withoutName = (svg: string): string => svg.replace(/<path fill="url\(#goldText\)" d="[^"]*"\/>\s*/, '')

const dir = join(process.cwd(), 'public', 'comites')
if (process.argv[1]?.endsWith('tint-committee-logos.ts')) {
  for (const [key, tint] of Object.entries(TINTS)) {
    const gold = readFileSync(join(dir, `${key}.svg`), 'utf8')
    const colour = gold.replace(/#[0-9a-fA-F]{6}\b/g, (m) => tintHex(m, tint))
    const versions: Record<string, string> = { [`${key}.svg`]: gold, [`${key}-color.svg`]: colour, [`${key}-blanco.svg`]: onWhite(colour) }
    const files: Record<string, string> = { [`${key}-color.svg`]: colour, [`${key}-blanco.svg`]: onWhite(colour) }
    // the same three WITHOUT the name drawn in them: the name is the one of the committee and it is written over them (it can be renamed)
    for (const [name, svg] of Object.entries(versions)) files[name.replace(/\.svg$/, '-sin-nombre.svg')] = withoutName(svg)
    for (const [name, svg] of Object.entries(files)) {
      writeFileSync(join(dir, name), svg)
      console.log(`${name}  (${Math.round(svg.length / 1024)} KB)`)
    }
  }
}
