// The logo of a committee made from ONE picture: the circle, its rings, the stars and the name along the arc are always the same (the template of the
// six logos of public/comites), so every committee follows the same dynamic; only the picture in the middle changes. From that picture the three
// versions are drawn at once: the gold one on black (who coordinates), the colour of the committee on black and the colour of the committee on white.
import { pictureToInk } from './customSeals'
import { deletePhoto } from './storage'
import { supabase } from './supabase'

export type LogoSurface = 'negro' | 'blanco'

// The gold of the logos of public/comites (the foil of the rings and of the picture, and of the name).
const GOLD_RING = ['#f7e3a1', '#d4a548', '#fbe7a6', '#b78a33', '#e9c873']
const GOLD_NAME = ['#fdf0c2', '#e2b75e', '#a77a2a']
const SURFACE: Record<LogoSurface, [string, string, string]> = { negro: ['#1c1810', '#0b0a07', '#020202'], blanco: ['#ffffff', '#fdfcfa', '#f7f5f0'] }

type Hsl = [number, number, number]
function toHsl(hex: string): Hsl {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function fromHsl([h, s, l]: Hsl): string {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** The gold stops moved to the colour of the committee: its hue and saturation, the lightness of the gold shifted so the middle of the foil is the colour itself. */
export function tintStops(stops: string[], colour: string): string[] {
  const [h, s, l] = toHsl(colour)
  const shift = (l - toHsl('#d4a548')[2]) * 0.8
  return stops.map((hex) => fromHsl([h, Math.max(0.35, s), Math.min(0.93, Math.max(0.12, toHsl(hex)[2] + shift))]))
}
/** The lightness turned upside down: the light foil becomes the dark ink of a white surface. */
const invertStops = (stops: string[]): string[] => stops.map((hex) => { const [h, s, l] = toHsl(hex); return fromHsl([h, s, Math.min(0.9, Math.max(0.1, 1 - l))]) })

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!)
const stopsOf = (colours: string[]) => colours.map((c, i) => `<stop offset="${(i / (colours.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')

export interface LogoOptions {
  art?: string // the address (or data URL) of the picture: white ink on transparent (see `logoInk`)
  baked?: string // instead of the picture: a logo drawn WITHOUT its name (public/comites/<key>…-sin-nombre.svg), so the name is the one of the committee
  name: string
  ink: 'gold' | string // gold (who coordinates) or the #rrggbb colour of the committee
  surface: LogoSurface
  uid: string // a prefix for the ids, so two logos on one page do not mix their gradients
}

/** The whole logo as an SVG document (1000 × 1000). */
export function committeeLogoSvg({ art = '', baked, name, ink, surface, uid }: LogoOptions, size = 1000): string {
  const dark = surface === 'blanco'
  const ring = ink === 'gold' ? GOLD_RING : tintStops(GOLD_RING, ink)
  const text = ink === 'gold' ? GOLD_NAME : tintStops(GOLD_NAME, ink)
  const ringStops = dark ? invertStops(ring) : ring
  const textStops = dark ? invertStops(text) : text
  const [b0, b1, b2] = SURFACE[surface]
  const label = name.trim().toUpperCase()
  const n = Math.max(1, label.length)
  const fontSize = Math.round(Math.min(96, 780 / (n * 0.98))) // the name is as big as the arc lets it be
  const id = (s: string) => `${uid}-${s}`
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 1000" width="${size}" height="${size}" role="img" aria-label="${esc(name)}">
<title>${esc(label)}</title>
<defs>
<radialGradient id="${id('bg')}" cx="50%" cy="44%" r="55%"><stop offset="0" stop-color="${b0}"/><stop offset="0.65" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></radialGradient>
<linearGradient id="${id('ink')}" x1="0" y1="0" x2="0.35" y2="1">${stopsOf(ringStops)}</linearGradient>
<linearGradient id="${id('txt')}" x1="0" y1="790" x2="0" y2="940" gradientUnits="userSpaceOnUse">${stopsOf(textStops)}</linearGradient>
<radialGradient id="${id('glow')}" cx="50%" cy="45%" r="50%"><stop offset="0" stop-color="${ringStops[1]}" stop-opacity="${dark ? 0.05 : 0.16}"/><stop offset="1" stop-color="${ringStops[1]}" stop-opacity="0"/></radialGradient>
${baked ? '' : `<clipPath id="${id('clip')}"><circle cx="500" cy="500" r="378"/></clipPath>
<linearGradient id="${id('fadeG')}" x1="0" y1="656" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="${id('fade')}" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="url(#${id('fadeG')})"/></mask>
<mask id="${id('art')}" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><image href="${esc(art)}" xlink:href="${esc(art)}" x="122" y="122" width="756" height="756" preserveAspectRatio="xMidYMid meet"/></mask>`}
<path id="${id('arc')}" d="M 129.1 697.2 A 420 420 0 0 0 870.9 697.2" fill="none"/>
</defs>
${baked ? `<image href="${esc(baked)}" xlink:href="${esc(baked)}" x="0" y="0" width="1000" height="1000"/>
` : `<circle cx="500" cy="500" r="492" fill="url(#${id('bg')})"/>
<circle cx="500" cy="500" r="378" fill="url(#${id('glow')})"/>
<circle cx="500" cy="500" r="486" fill="none" stroke="url(#${id('ink')})" stroke-width="10"/>
<circle cx="500" cy="500" r="468" fill="none" stroke="url(#${id('ink')})" stroke-width="2.5"/>
<path d="M218.78 773.09A392 392 0 1 1 781.22 773.09" fill="none" stroke="url(#${id('ink')})" stroke-width="3" stroke-linecap="round"/>
<path fill="url(#${id('ink')})" d="M135.3 263.1Q137.28 270.12 144.3 272.1Q137.28 274.08 135.3 281.1Q133.32 274.08 126.3 272.1Q133.32 270.12 135.3 263.1Z M161.2 757.7Q162.74 763.16 168.2 764.7Q162.74 766.24 161.2 771.7Q159.66 766.24 154.2 764.7Q159.66 763.16 161.2 757.7Z M864.7 263.1Q866.68 270.12 873.7 272.1Q866.68 274.08 864.7 281.1Q862.72 274.08 855.7 272.1Q862.72 270.12 864.7 263.1Z M838.8 757.7Q840.34 763.16 845.8 764.7Q840.34 766.24 838.8 771.7Q837.26 766.24 831.8 764.7Q837.26 763.16 838.8 757.7Z"/>
<g clip-path="url(#${id('clip')})" mask="url(#${id('fade')})"><rect width="1000" height="1000" fill="url(#${id('ink')})" mask="url(#${id('art')})"/></g>`}
<text font-family="Cinzel, 'Trajan Pro', Georgia, 'Times New Roman', serif" font-weight="600" font-size="${fontSize}" letter-spacing="${(fontSize * 0.14).toFixed(1)}" fill="url(#${id('txt')})" text-anchor="middle"><textPath href="#${id('arc')}" xlink:href="#${id('arc')}" startOffset="50%">${esc(label)}</textPath></text>
</svg>`
}

/** The logo as a data URL, ready to be an <img> or to be drawn on a canvas (the picture must already be a data URL: an SVG used as an image cannot load others). */
export const logoDataUrl = (o: LogoOptions): string => `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(committeeLogoSvg(o))))}`

/** A colour of the page as #rrggbb: a `var(--x)` is read from the page. Null when it cannot be read. */
export function hexOfColour(css: string | null | undefined): string | null {
  if (!css) return null
  if (/^#[0-9a-fA-F]{6}$/.test(css)) return css.toLowerCase()
  const v = /^var\((--[\w-]+)\)$/.exec(css)
  if (!v || typeof document === 'undefined') return null
  const value = getComputedStyle(document.documentElement).getPropertyValue(v[1]).trim()
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : null
}

/**
 * The picture of a logo turned into ink (white where there is drawing, transparent elsewhere). A drawing on a dark background (gold on black, like
 * the six of the app) is read by its light, one on a light background by its darkness: it is guessed from the corners and `invert` corrects it.
 */
/** An SVG picture as a PNG file (createImageBitmap does not read SVG): drawn on a canvas through an <img>. */
async function rasterise(file: File, side = 900): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const ratio = (img.naturalWidth || side) / (img.naturalHeight || side)
    const c = document.createElement('canvas')
    c.width = ratio >= 1 ? side : Math.round(side * ratio)
    c.height = ratio >= 1 ? Math.round(side / ratio) : side
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo leer la imagen.'))), 'image/png'))
    return new File([blob], 'logo.png', { type: 'image/png' })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function logoInk(source: File, invert: boolean | null = null): Promise<{ blob: Blob; inverted: boolean }> {
  const file = source.type === 'image/svg+xml' ? await rasterise(source) : source
  let inverted = invert ?? false
  if (invert === null) {
    const bitmap = await createImageBitmap(file)
    const c = document.createElement('canvas')
    c.width = c.height = 16
    const ctx = c.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 16, 16)
    ctx.drawImage(bitmap, 0, 0, 16, 16)
    const d = ctx.getImageData(0, 0, 16, 16).data
    let sum = 0, count = 0
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (x === 0 || y === 0 || x === 15 || y === 15) { const i = (y * 16 + x) * 4; sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; count++ }
    inverted = sum / count < 0.35 // dark corners: a light drawing on a dark background
  }
  return { blob: await pictureToInk(file, inverted, 900), inverted }
}

/** Saves the picture of a committee (its ink) and keeps the new path in `committees.logo_path`; the old picture goes away. Returns an error text or null. */
export async function saveCommitteeLogo(key: string, previous: string | null | undefined, blob: Blob): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  const path = `committees/${key}-${crypto.randomUUID()}.png`
  const up = await supabase.storage.from('photos').upload(path, blob, { contentType: 'image/png', cacheControl: '31536000' })
  if (up.error) return 'No se pudo subir la imagen (máximo 2 MB).'
  const { error } = await supabase.from('committees').update({ logo_path: path }).eq('key', key)
  if (error) {
    await deletePhoto(path)
    return /logo_path/.test(error.message) ? 'Falta aplicar la migración 0053 (el logo de los comités) en Supabase.' : 'No se pudo guardar el logo.'
  }
  if (previous) await deletePhoto(previous)
  return null
}

/** Takes the picture away: the committee goes back to its logo of always (the six) or to its ring with the initial. */
export async function removeCommitteeLogo(key: string, previous: string | null | undefined): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  const { error } = await supabase.from('committees').update({ logo_path: null }).eq('key', key)
  if (error) return 'No se pudo quitar el logo.'
  if (previous) await deletePhoto(previous)
  return null
}
