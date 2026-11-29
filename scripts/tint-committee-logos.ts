// The six committee logos are drawn once, in gold (public/comites/<key>.svg): the gold one is for the people who COORDINATE that committee.
// Everyone else gets the same logo in the colour of the committee (public/comites/<key>-color.svg). This script makes the coloured copies from the
// gold ones: every warm colour of the logo (the gold, the browns, the warm blacks) is moved to the hue of the committee, keeping its lightness.
//   npx tsx scripts/tint-committee-logos.ts
// Run it again whenever a gold logo changes. The colours of the committees:
//   Meraki purple · Carrera red · Caos orange · Clausura dark blue · Bienvenida light blue · Conzumo green (the table of the casino)
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

type Tint = { hue: number; sat: number; light: number }
export const TINTS: Record<string, Tint> = {
  meraki: { hue: 268, sat: 1.0, light: 1.0 },
  carrera: { hue: 354, sat: 1.1, light: 0.95 },
  caos: { hue: 24, sat: 1.15, light: 1.0 },
  clausura: { hue: 224, sat: 0.95, light: 0.86 },
  bienvenida: { hue: 199, sat: 1.0, light: 1.1 },
  conzumo: { hue: 146, sat: 0.85, light: 0.92 },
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

/** Moves a warm colour (gold, brown, warm black) to the hue of the committee; whites and greys stay. */
export function tintHex(hex: string, t: Tint): string {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16)
  const [h, s, l] = toHsl(r, g, b)
  if (s < 0.08) return hex
  if (h < 15 || h > 70) return hex
  const [nr, ng, nb] = fromHsl(t.hue, Math.min(1, s * t.sat), Math.min(0.97, l * t.light))
  return `#${hex2(nr)}${hex2(ng)}${hex2(nb)}`
}

const dir = join(process.cwd(), 'public', 'comites')
if (process.argv[1]?.endsWith('tint-committee-logos.ts')) {
  for (const [key, tint] of Object.entries(TINTS)) {
    const svg = readFileSync(join(dir, `${key}.svg`), 'utf8')
    const out = svg.replace(/#[0-9a-fA-F]{6}\b/g, (m) => tintHex(m, tint))
    writeFileSync(join(dir, `${key}-color.svg`), out)
    console.log(`${key}-color.svg  (${Math.round(out.length / 1024)} KB)`)
  }
}
