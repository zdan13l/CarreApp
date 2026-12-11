// The passport as a PDF keepsake. The pages are drawn as SVG (the same components of the screen, rendered to markup, so the stamps are the
// same ones), the browser turns each page into a picture and lib/pdf.ts puts the pictures in a PDF. It all happens on the phone: nothing is
// uploaded. The colours here are fixed and light (the paper of the passport), whatever theme the phone is in; that is why they are
// written out instead of read from the CSS variables.
// The pages are the ones of the booklet of the screen: the cover and the identity page are general (no theme, no committee, no role);
// every induction has its own pages (the induction, the committee, the visas) in its own theme; blank pages wait at the end.
import { emptyLetter, lettersOf, signatureOf, signOff, type Letter } from './passportWords'
import { createElement, type ReactElement } from 'react'
import { airportCode } from './flight'
import { embedBadgePictures } from './badgePictures'
import { logoDataUrl } from './committeeLogo'
import { bakedLogoUrl, COMMITTEES, committeeIntroPages, committeeOf, committeesOfRecord, fileNameMatches, hasFileLogo, hasLogo, logoUrl, type Committee } from './committees'
import { embedSealAssets, generationPicture, generationsOf, sealedGenerationsOf, sealForSeed, sealInkVar, type GenerationSeal } from './seals'
import { ageOf } from './birthday'
import { personNumber, PASSPORT_ROLE_LONG } from './passports'
import { jpegPdf } from './pdf'
import { mrzText, stampLook, stampTime } from './stamp'
import { photoUrl } from './storage'
import { cultureOf, themeOf } from './themes'
import { careerKey } from '../components/CareerEmblem'
import GroupSeal from '../components/GroupSeal'
import { groupLogoOf } from './groupLogo'
import { CAREERS } from './passportWords'
import { medalsOf } from './careers'
import Insignia from '../components/Insignia'
import GenerationSeals from '../components/GenerationSeal'
import { eventSealFilesOf } from './eventSealStore'
import CultureEmblem, { CultureOrnament } from '../components/CultureEmblem'
import {
  contextOf,
  photoSealOf,
  STAMP_WORD,
  visaNote,
  visaSlotsOf,
  type MemberPassportData,
  type MemberRecord,
  type VisaSlot,
  readerOf,
} from '../components/MemberPassport'
import MythologySeal from '../components/MythologySeal'
import { CultureSeal, PhotoSeal, TextSeal } from '../components/Seals'
import Stamp from '../components/Stamp'

export const PAGE_W = 600
export const PAGE_H = 840
const PER_PAGE_PDF = 6 // visas per page of the PDF (two columns, three rows)
const MIN_VISA_PAGES_PDF = 2
const BLANK_PAGES_PDF = 2

const PAPER = '#fafbfd'
const INK = '#0c1740'
const MUTED = '#404c78'
const FAINT = '#525e88'
const LINE = '#8e9bc0'
const INKS = ['', '#1f49b8', '#b3261e', '#1b7a52', '#6a3fa0', '#a85a00']
// The colour of each committee on the paper: the one of its logo, a bit deeper where the logo is light (Bienvenida) so the name can be read.
const COMMITTEE_HEX: Record<string, string> = { meraki: '#8948d4', carrera: '#c42d3d', conzumo: '#ad3156', caos: '#d46a24', clausura: '#2f4fb0', bienvenida: '#5580d6' }
const committeeInk = (key: string, ink: number, color?: string | null): string => color ?? COMMITTEE_HEX[key] ?? INKS[ink] ?? INKS[1]
// The colours of the groups of careers on the paper (the light theme) and on the navy cover (the dark one): the PDF cannot read the CSS variables.
const TONE_LIGHT: Record<string, string> = { orange: '#f27405', yellow: '#c99a00', red: '#d92b2b', green: '#1e9e5a', blue: '#2458d6', purple: '#6a3fa0', teal: '#0f7f87', pink: '#b5338a' }
const TONE_DARK: Record<string, string> = { orange: '#ff8a1f', yellow: '#ffe033', red: '#ff5b57', green: '#35d98a', blue: '#5b8dff', purple: '#c7a6ff', teal: '#3fd0d0', pink: '#ff8fc8' }
/** The colour of the group of a career as a fixed hex: the logo that «Carreras y temáticas» shows, on paper or on the navy cover. */
function groupInk(career: string, onDark = false): string {
  const logo = groupLogoOf(career, CAREERS)
  const tone = /^var\(--tone-([a-z]+)\)$/.exec(logo.colour)?.[1]
  return tone ? (onDark ? TONE_DARK : TONE_LIGHT)[tone] ?? FOIL[0] : logo.colour.startsWith('#') ? logo.colour : FOIL[0]
}
/** The logo of the group of the career as a piece of the page (its drawing, in the colour of the group). */
function groupLogoPiece(ctx: PageContext, career: string, x: number, y: number, size: number, onDark = false): string {
  const logo = groupLogoOf(career, CAREERS)
  return pieces(ctx).piece(createElement(GroupSeal, { groupKey: logo.key, imageUrl: null, initial: logo.initial, size, color: 'currentColor' }), x, y, size, size, 0, groupInk(career, onDark))
}

const NAVY = ['#234bb5', '#0c1c55']
const GOLD = '#ffc53d'
const FOIL = ['#a47c28', '#f7de8f', '#b98b30', '#f4d575']

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ---------- turning the components into pieces of SVG ----------

/** The first <svg> of some markup, with everything inside it (nested svgs included). */
export function svgOf(html: string): string {
  const start = html.indexOf('<svg')
  if (start < 0) return ''
  const re = /<svg\b|<\/svg>/g
  re.lastIndex = start
  let depth = 0
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m[0] === '</svg>') {
      depth--
      if (depth === 0) return html.slice(start, m.index + 6)
    } else depth++
  }
  return html.slice(start)
}

/** Puts an svg at a place of the page and with a size, and makes its ids its own (two pieces can be rendered with the same ids). */
export function place(svg: string, n: number, x: number, y: number, w: number, h: number): string {
  const unique = svg
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="p${n}-${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#p${n}-${id})`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#p${n}-${id}"`)
  return unique.replace(/^<svg([^>]*)>/, (_, attrs: string) => `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, '').replace(/\sstyle="[^"]*"/g, '')} x="${x}" y="${y}" width="${w}" height="${h}" overflow="visible">`)
}

type Render = (element: ReactElement) => string

export interface PdfAssets {
  photo: string | null // the picture of the person as a data URL
  photos?: Record<string, string> // the photos of groups and bases (by storage path) as data URLs
  logos?: Record<string, string> // the logos of the committees as data URLs: `meraki` (the coloured one) and `meraki-gold` (the golden one, for who coordinates)
  font: string // the data URL of the font
  script?: string // and of the cursive one of the signatures
}

// The ink of each seal in the PDF, which cannot read the CSS variables (the same colours as the light theme of the stylesheet, --seal-*).
const SEAL_COLORS: Record<string, string> = {
  horus: '#b07a00',
  anubis: '#444b73',
  khepri: '#0e8a86',
  mjolnir: '#5d7894',
  loki: '#1f8a4c',
  cuervos: '#5b3d9a',
  zeus: '#1f3fbf',
  pegaso: '#1f98c9',
  poseidon: '#14385e',
  jaguar: '#d9731a',
  aguila: '#7a4a22',
  mictlan: '#b0245a',
  dragon: '#c4261d',
  wukong: '#7d9a0c',
  tigre: '#d8587e',
}

function css(font: string, script?: string): string {
  const inks = INKS.map((c, i) => (i ? `--ink-${i}:${c};` : '')).join('') + Object.entries(SEAL_COLORS).map(([k, c]) => `--seal-${k}:${c};`).join('')
  return `
@font-face{font-family:'Archivo Variable';src:url(${font}) format('woff2');font-weight:100 900;font-stretch:62% 125%}
svg{--puj-yellow:#f6cd00;--puj-blue:#2d5799;--puj-white:#ffffff;${inks}--seal-paper:${PAPER};--emblem-paper:${PAPER};--stamp-paper:${PAPER};--surface:${PAPER};--foil-a:${FOIL[0]};--foil-b:${FOIL[1]};--foil-c:${FOIL[2]};--foil-d:${FOIL[3]};--plate-a:#0a1f4a;--plate-b:#031538;--plate-line:rgba(242,207,122,.28);--plate-disc:rgba(2,12,36,.55)}
text{font-family:'Archivo Variable',Helvetica,Arial,sans-serif}
${script ? `@font-face{font-family:'Great Vibes';src:url(${script}) format('woff2')}` : ''}
.script{font-family:'Great Vibes',cursive}
.sans,.stamp-text,.stamp-initial{font-family:'Archivo Variable',Helvetica,Arial,sans-serif;font-stretch:76%}
.mono,.stamp-mono{font-family:ui-monospace,Menlo,Consolas,'Courier New',monospace}
.emblem .f,.ornament .f{fill:currentColor;stroke:none}.emblem .o,.ornament .o{fill:none;stroke:currentColor}
.emblem .pp{fill:var(--emblem-paper);stroke:none}.emblem .ps{fill:none;stroke:var(--emblem-paper)}
.seal-ink{fill:currentColor;stroke:currentColor}.seal-ink text{fill:currentColor;stroke:none}
.seal-emblem .f{fill:currentColor;stroke:none}.seal-emblem .o{fill:none;stroke:currentColor}
.seal-emblem .pp{fill:var(--seal-paper);stroke:none}.seal-emblem .ps{fill:none;stroke:var(--seal-paper)}
.stamp-ink{stroke:var(--stamp-ink);fill:var(--stamp-ink)}.stamp-onink{fill:var(--stamp-paper);stroke:none}
.stamp-empty{stroke:var(--stamp-ink);fill:none}
${INKS.map((c, i) => (i ? `.committee-seal.ink-${i}{color:${c}}.shape-seal.ink-${i}{color:${c}}` : '')).join('')}`
}

// ---------- small drawing helpers ----------

interface TextOpts {
  size?: number
  weight?: number
  fill?: string
  anchor?: 'start' | 'middle' | 'end'
  mono?: boolean
  spacing?: number
  stretch?: boolean
  italic?: boolean
  script?: boolean // the cursive hand of the signatures
}
const text = (x: number, y: number, s: string, o: TextOpts = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 700}" fill="${o.fill ?? INK}" text-anchor="${o.anchor ?? 'start'}" letter-spacing="${o.spacing ?? 0}" class="${o.script ? 'script' : o.mono ? 'mono' : o.stretch ? 'sans' : ''}"${o.italic ? ' font-style="italic"' : ''}>${esc(s)}</text>`

/** Breaks a text into lines of at most `max` characters (by words). */
export function wrap(s: string, max: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of s.split(/\s+/).filter(Boolean)) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line)
      line = word
    } else line = line ? `${line} ${word}` : word
  }
  if (line) lines.push(line)
  return lines
}

const lines = (x: number, y: number, rows: string[], step: number, o: TextOpts) => rows.map((r, i) => text(x, y + i * step, r, o)).join('')

function frame(inner: string, defs = '', background = PAPER): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><defs>${defs}</defs><rect width="${PAGE_W}" height="${PAGE_H}" fill="${background}"/>${inner}</svg>`
}

const foilDefs = `<linearGradient id="foil" x1="0" y1="0" x2="1" y2="0.35">${FOIL.map((c, i) => `<stop offset="${[0, 0.36, 0.58, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`

export interface PageContext {
  data: MemberPassportData
  assets: PdfAssets
  render: Render
}

function pieces(ctx: PageContext) {
  let n = 0
  const piece = (el: ReactElement, x: number, y: number, w: number, h = w, tilt = 0, color?: string, paper?: string) => {
    const svg = place(svgOf(ctx.render(el)), ++n, x, y, w, h)
    const style = `${color ? `color:${color};` : ''}${paper ? `--emblem-paper:${paper};--seal-paper:${paper};` : ''}`
    return `<g${style ? ` style="${style}"` : ''}${tilt ? ` transform="rotate(${tilt} ${x + w / 2} ${y + h / 2})"` : ''}>${svg}</g>`
  }
  return { piece }
}

// ---------- the pages ----------

function cover(ctx: PageContext): string {
  const { person, records } = ctx.data
  const career = person.career?.trim() || records[0]?.career || ''
  const name = wrap(person.full_name.toUpperCase(), 22)
  const defs = `<linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY[0]}"/><stop offset="1" stop-color="${NAVY[1]}"/></linearGradient><radialGradient id="plate" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="#143a78"/><stop offset="1" stop-color="#031d44"/></radialGradient>${foilDefs}`
  const corner = (x: number, y: number, dx: number, dy: number) => `<path d="M${x} ${y + dy * 26}V${y}H${x + dx * 26}" fill="none" stroke="${GOLD}" stroke-width="2.4" opacity=".85"/>`
  const chip = 674 + (name.length - 1) * 38 + 22
  return frame(
    `<rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#navy)"/>
    <rect x="22" y="22" width="556" height="796" fill="none" stroke="url(#foil)" stroke-width="2.6"/>
    <rect x="31" y="31" width="538" height="778" fill="none" stroke="url(#foil)" stroke-width="1" opacity=".7"/>
    ${corner(44, 44, 1, 1)}${corner(556, 44, -1, 1)}${corner(44, 796, 1, -1)}${corner(556, 796, -1, -1)}
    ${text(300, 96, 'PONTIFICIA UNIVERSIDAD JAVERIANA', { size: 11.5, mono: true, spacing: 3.2, fill: '#c9d6ff', anchor: 'middle' })}
    <circle cx="300" cy="290" r="152" fill="url(#plate)" stroke="${GOLD}" stroke-width="2.6"/><circle cx="300" cy="290" r="162" fill="none" stroke="${GOLD}" stroke-opacity=".55" stroke-width="1.4"/><circle cx="300" cy="290" r="140" fill="none" stroke="${GOLD}" stroke-opacity=".45" stroke-dasharray="4 5"/>
    ${groupLogoPiece(ctx, career, 188, 178, 224, true)}
    ${text(300, 540, 'PASAPORTE', { size: 86, weight: 800, fill: 'url(#foil)', anchor: 'middle', stretch: true, spacing: 2 })}
    <path d="M150 566H275M325 566H450" stroke="${GOLD}" stroke-width="1.2" opacity=".7"/><path d="M300 558l2.6 5.2 5.8.8-4.2 4 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4 5.8-.8z" fill="${GOLD}"/>
    ${text(300, 612, 'INDUCCIÓN JAVERIANA', { size: 14, mono: true, spacing: 4.4, fill: '#c9d6ff', anchor: 'middle' })}
    ${lines(300, 674, name, 38, { size: 33, weight: 800, fill: '#ffffff', anchor: 'middle', stretch: true })}
    <rect x="${300 - 130}" y="${chip}" width="260" height="30" rx="7" fill="none" stroke="${GOLD}" stroke-opacity=".5"/>
    <circle cx="${300 - 130 + 18}" cy="${chip + 15}" r="5" fill="${groupInk(career, true)}"/>
    ${text(300 + 8, chip + 20, career.toUpperCase().slice(0, 30), { size: 12, mono: true, spacing: 2, fill: GOLD, anchor: 'middle' })}`,
    defs,
    NAVY[1],
  )
}

interface PageLook {
  culture: string // the ornament and the ink of the page ('general' for the pages that belong to no induction)
  mrz: [string, string]
}

function footer(look: PageLook, no: number, total: number): string {
  return `${text(300, 782, look.mrz[0], { size: 11, mono: true, spacing: 3.4, fill: FAINT, anchor: 'middle' })}${text(300, 797, look.mrz[1], { size: 11, mono: true, spacing: 3.4, fill: FAINT, anchor: 'middle' })}${text(300, 826, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' })}`
}

function page(ctx: PageContext, look: PageLook, body: string, no: number, total: number, ink: string): string {
  const { piece } = pieces(ctx)
  const strip = (y: number) => piece(createElement(CultureOrnament, { culture: look.culture as never, height: 14 }), 36, y, 528, 14, 0, ink)
  return frame(`<rect x="20" y="20" width="560" height="800" fill="none" stroke="${LINE}" stroke-width="1.6" rx="6"/>${strip(34)}${strip(802)}${body}${footer(look, no, total)}`)
}

const mrzOf = (name: string, second: string): [string, string] => [`P<PUJ<<${mrzText(name, 23)}`, second.padEnd(30, '<').slice(0, 30)]

function identity(ctx: PageContext, no: number, total: number): string {
  const { person, records } = ctx.data
  const career = person.career?.trim() || records[0]?.career || ''
  const secondCareer = person.second_career?.trim() || ''
  const medals = medalsOf(career, secondCareer)
  const double = medals.length > 1 // a double program: both medals in the header, a little smaller
  const headX = double ? 166 : 136
  const ink = INKS[1]
  const { piece } = pieces(ctx)
  const nameLines = wrap(person.full_name.toUpperCase(), double ? 21 : 24)
  const inductions = person.inductions ?? null // migration 0044: how many inductions they have taken part in
  const generation = person.generation?.trim()
  const joined = person.joined_term?.trim()
  const age = ageOf(person.birth_date)
  const rows: [string, string][] = [
    ['CARRERA', secondCareer ? `${career} + ${secondCareer}` : career || '—'],
    ['INGRESÓ A INDUCCIÓN', joined || 'Por definir'],
    ['GENERACIÓN', generation || 'Por definir'],
    ['USUARIO', `@${person.username}`],
    ['NÚMERO', personNumber(person.id, person.birth_date)],
  ]
  const grid = rows
    .map(([k, v], i) => {
      const wide = i === 0
      const col = wide ? 0 : (i - 1) % 2
      const row = wide ? 0 : 1 + Math.floor((i - 1) / 2)
      const x = 56 + col * 258
      const y = 408 + row * 54
      return `${text(x, y, k, { size: 9.5, mono: true, spacing: 2, fill: FAINT })}${lines(x, y + 19, wrap(v, wide ? 34 : 26).slice(0, 2), 17, { size: 15, weight: 800, mono: k === 'USUARIO' || k === 'NÚMERO', fill: INK })}`
    })
    .join('')
  const photo = ctx.assets.photo
    ? `<clipPath id="ph"><rect x="56" y="160" width="150" height="190" rx="14"/></clipPath><image href="${ctx.assets.photo}" x="56" y="160" width="150" height="190" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph)"/>`
    : `<rect x="56" y="160" width="150" height="190" rx="14" fill="#dfe5f1"/>${text(131, 275, (person.full_name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase(), { size: 58, weight: 800, fill: MUTED, anchor: 'middle', stretch: true })}`
  const genSeal: GenerationSeal | undefined = sealedGenerationsOf(generation)[0]
  const slot = (x: number, label: string, value: string | undefined, top: string, bottom: string, tilt: number) =>
    `${value ? piece(createElement(TextSeal, { center: value, top, bottom, size: 150, tilt: 0 }), x, 566, 150, 150, tilt, ink, PAPER) : `<circle cx="${x + 75}" cy="641" r="72" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="6 6"/>${text(x + 75, 646, label.toUpperCase(), { size: 12, mono: true, spacing: 2, fill: FAINT, anchor: 'middle' })}`}${text(x + 75, 736, label, { size: 14, weight: 800, anchor: 'middle', stretch: true })}${text(x + 75, 752, (value ?? 'Por definir').toUpperCase().slice(0, 22), { size: 9.5, mono: true, spacing: 1.6, fill: FAINT, anchor: 'middle' })}`
  const body = `
    ${double ? medals.map((m, i) => piece(createElement(Insignia, { career: m.career, other: m.other, size: 44 }), 54 + i * 54, 50, 44, 60, 0)).join('') : groupLogoPiece(ctx, career, 54, 50, 66)}
    ${text(headX, 82, 'DOCUMENTO DE IDENTIDAD · INDUCCIÓN', { size: 11, mono: true, spacing: 2.4, fill: FAINT })}
    ${lines(headX, 112, nameLines.slice(0, 2), 30, { size: 26, weight: 800, stretch: true })}
    <path d="M56 140H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${photo}<rect x="56" y="160" width="150" height="190" rx="14" fill="none" stroke="${ink}" stroke-width="4"/>
    ${text(242, 184, 'APODO', { size: 10, mono: true, spacing: 2.4, fill: FAINT })}
    ${person.nickname?.trim() ? lines(242, 222, wrap(`«${person.nickname.trim()}»`, 15).slice(0, 2), 36, { size: 34, weight: 800, fill: ink, stretch: true }) : text(242, 216, 'Sin apodo', { size: 20, fill: FAINT })}
    ${person.song ? `${text(242, 266, 'CANCIÓN', { size: 10, mono: true, spacing: 2.4, fill: FAINT })}${lines(242, 292, wrap(person.song.title, 24).slice(0, 2), 21, { size: 17, weight: 800, fill: INK })}${text(242, 336, person.song.artist.slice(0, 40), { size: 13, fill: MUTED })}` : text(242, 290, 'Sin canción', { size: 15, fill: FAINT })}
    ${grid}
    ${inductions !== null ? `${text(400, 408, 'INDUCCIONES', { size: 9.5, mono: true, spacing: 2, fill: FAINT })}${text(400, 436, String(inductions), { size: 26, weight: 800, fill: ink, stretch: true })}` : ''}
    ${age !== null ? `${text(494, 408, 'EDAD', { size: 9.5, mono: true, spacing: 2, fill: FAINT })}${text(494, 436, String(age), { size: 26, weight: 800, fill: ink, stretch: true })}` : ''}
    ${genSeal ? piece(createElement(GenerationSeals, { generation: genSeal.name, size: 150 }), 86, 566, 150, 150, -3, ink, PAPER) + text(161, 740, 'GENERACIÓN', { size: 9.5, mono: true, spacing: 2, fill: FAINT, anchor: 'middle' }) : slot(86, 'Generación', generation, 'Generación', 'Inducción Javeriana', -3)}${slot(364, 'Ingresó a inducción', joined, 'Ingresó a inducción', 'Pontificia Universidad Javeriana', 4)}`
  return page(ctx, { culture: 'general', mrz: mrzOf(person.full_name, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`) }, body, no, total, ink)
}

/** The logo of a committee as a picture inside the page (it comes as a data URL: an SVG drawn as a picture cannot load files). A committee without a logo gets a ring with its initial. */
function logoImage(ctx: PageContext, key: string, gold: boolean, x: number, y: number, size: number): string {
  const href = ctx.assets.logos?.[`${key}${gold ? '-gold' : ''}`]
  if (href) return `<image href="${href}" x="${x}" y="${y}" width="${size}" height="${size}"/>`
  const c = committeeOf(key)
  const r = size / 2
  const initial = (c?.name ?? key).charAt(0).toUpperCase()
  return `<circle cx="${x + r}" cy="${y + r}" r="${r - 4}" fill="none" stroke="${gold ? '#a47c28' : committeeInk(key, c?.ink ?? 1, c?.color)}" stroke-width="3"/>${text(x + r, y + r + size * 0.14, initial, { size: size * 0.4, weight: 800, fill: gold ? '#a47c28' : committeeInk(key, c?.ink ?? 1, c?.color), anchor: 'middle' })}`
}

/** A general page of the committees: the symbol, the name, the general phrase and what the committee is, two to a page. */
function committeesIntro(ctx: PageContext, items: Committee[], index: number, count: number, no: number, total: number): string {
  const { person } = ctx.data
  const career = person.career?.trim() || ctx.data.records[0]?.career || ''
  const ink = INKS[1]
  const block = (c: Committee, i: number) => {
    const y = 176 + i * 300
    const color = committeeInk(c.key, c.ink, c.color)
    return `${logoImage(ctx, c.key, false, 56, y, 130)}
    ${text(214, y + 52, c.name, { size: 36, weight: 800, fill: color, stretch: true })}
    ${c.phrase ? lines(214, y + 86, wrap(c.phrase, 30), 22, { size: 16, italic: true, fill: MUTED }) : ''}
    ${lines(56, y + 168, wrap(c.description, 62).slice(0, 7), 20, { size: 14 })}`
  }
  const body = `
    ${text(56, 82, `LOS COMITÉS · ${index + 1} DE ${count}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${text(56, 124, 'Quiénes son', { size: 40, weight: 800, fill: ink, stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${items.map(block).join('')}`
  return page(ctx, { culture: 'general', mrz: mrzOf(person.full_name, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`) }, body, no, total, ink)
}

function look(ctx: PageContext, record: MemberRecord): PageLook & { ink: string } {
  const culture = cultureOf(record.term.theme, record.culture)
  return {
    culture: culture.key,
    ink: INKS[culture.ink],
    mrz: mrzOf(ctx.data.person.full_name, `${mrzText(record.term.name, 8).replace(/<+$/, '')}<<${mrzText(themeOf(record.term.theme).name, 10).replace(/<+$/, '')}`),
  }
}

/** The cover of an induction: its number and its theme (the same for everybody who took part). */
function induction(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const theme = themeOf(record.term.theme)
  const l = look(ctx, record)
  const { piece } = pieces(ctx)
  const medallion = theme.key === 'mitologias' ? createElement(MythologySeal, { size: 240, color: l.ink }) : createElement(CultureEmblem, { culture: 'general', size: 200 })
  const body = `
    ${text(300, 140, 'INDUCCIÓN', { size: 14, mono: true, spacing: 9, fill: FAINT, anchor: 'middle' })}
    ${text(300, 242, record.term.name, { size: 104, weight: 800, fill: l.ink, stretch: true, anchor: 'middle' })}
    <path d="M190 276H278M322 276H410" stroke="${LINE}" stroke-width="1.2"/><path d="M300 268l2.6 5.2 5.8.8-4.2 4 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4 5.8-.8z" fill="${GOLD}"/>
    ${piece(medallion, 170, 306, 260, 260, 0, l.ink, PAPER)}
    ${text(300, 620, 'TEMÁTICA', { size: 13, mono: true, spacing: 7, fill: FAINT, anchor: 'middle' })}
    ${lines(300, 684, wrap(theme.name.toUpperCase(), 14).slice(0, 2), 56, { size: 52, weight: 800, anchor: 'middle', stretch: true })}
    <path d="M120 730H480" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${text(300, 756, `${PASSPORT_ROLE_LONG[record.role]} · ${record.career}`.toUpperCase().slice(0, 52), { size: 10.5, mono: true, spacing: 2, fill: MUTED, anchor: 'middle' })}`
  return page(ctx, l, body, no, total, l.ink)
}

/** The subtheme (culture) they got, with the group of their career. */
function subthemePage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const culture = cultureOf(record.term.theme, record.culture)
  const l = look(ctx, record)
  const { piece } = pieces(ctx)
  const group = readerOf(ctx.data, record).group ?? record.career
  const body = `
    ${piece(createElement(CultureEmblem, { culture: culture.key, size: 64 }), 52, 62, 70, 70, 0, l.ink)}
    ${text(136, 82, `TU SUBTEMÁTICA · ${record.term.name}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(136, 120, wrap(culture.name, 20).slice(0, 2), 38, { size: 38, weight: 800, fill: l.ink, stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${piece(createElement(CultureSeal, { culture: culture.key, theme: record.term.theme, top: `Cultura ${culture.name}`, bottom: `Te tocó · ${record.term.name}`, size: 250, tilt: 0 }), 175, 172, 250, 250, -3, l.ink, PAPER)}
    ${lines(300, 462, wrap(`${culture.myth}.`, 52).slice(0, 2), 19, { size: 14, italic: true, fill: MUTED, anchor: 'middle' })}
    <rect x="56" y="520" width="488" height="150" rx="14" fill="#eef1fb" stroke="${LINE}"/><rect x="56" y="520" width="5" height="150" fill="${l.ink}"/>
    ${groupLogoPiece(ctx, record.career, 84, 548, 96)}
    ${text(204, 568, 'TU GRUPO DE CARRERA', { size: 10, mono: true, spacing: 2.4, fill: FAINT })}
    ${lines(204, 604, wrap(group, 20).slice(0, 2), 30, { size: 28, weight: 800, fill: l.ink, stretch: true })}
    ${text(204, 650, `Con tu grupo te tocó la cultura ${culture.name}.`.slice(0, 46), { size: 12.5, fill: MUTED })}`
  return page(ctx, l, body, no, total, l.ink)
}

/** The group a runner runs with or the base an inductor staffs, and who is with them. */
function teamPage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const l = look(ctx, record)
  const c = contextOf(ctx.data, record)
  const { piece } = pieces(ctx)
  const role = record.role
  const photo = photoSealOf(record, c)
  const mates = c?.partners ?? []
  const kicker = role === 'runner' ? 'TU GRUPO' : role === 'base' ? 'TU BASE' : 'TU CARRERA'
  const name = (role === 'runner' ? c?.team_name : role === 'base' ? c?.base_name : c?.event_name) ?? (role === 'runner' ? 'Sin grupo todavía' : role === 'base' ? 'Sin base todavía' : 'Sin Carrera todavía')
  const withWhom = role === 'base' ? 'CON QUIÉN ESTÁS EN LA BASE' : 'CON QUIÉN CORRES'
  const alone = role === 'base' ? 'Nadie más contigo en esta base todavía.' : 'Todavía nadie más en tu grupo.'
  const seal = photo
    ? piece(createElement(PhotoSeal, { url: photo.path ? (ctx.assets.photos?.[photo.path] ?? null) : null, top: photo.top, bottom: photo.bottom, size: 230, tilt: 0 }), 185, 176, 230, 230, 3)
    : role === 'coordinator' && c?.event_name
      ? piece(createElement(CultureSeal, { culture: cultureOf(record.term.theme, record.culture).key, theme: record.term.theme, top: 'Carrera coordinada', bottom: c.event_name, size: 230, tilt: 0 }), 185, 176, 230, 230, -3, l.ink, PAPER)
      : `<circle cx="300" cy="290" r="100" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="6 6"/>`
  const people =
    role === 'coordinator'
      ? lines(300, 480, wrap('Tú coordinas: esta Carrera queda en tu historia de la inducción.', 46), 20, { size: 14, fill: MUTED, anchor: 'middle' })
      : `${text(56, 460, withWhom, { size: 10.5, mono: true, spacing: 2.4, fill: FAINT })}${
          mates.length
            ? mates.slice(0, 5).map((m, i) => `<rect x="56" y="${478 + i * 56}" width="488" height="46" rx="12" fill="#eef1fb" stroke="${LINE}"/><circle cx="84" cy="${501 + i * 56}" r="15" fill="${NAVY[0]}"/>${text(84, 506 + i * 56, (m.trim()[0] ?? '?').toUpperCase(), { size: 14, weight: 800, fill: '#ffffff', anchor: 'middle' })}${text(112, 507 + i * 56, m.slice(0, 40), { size: 16, weight: 800 })}`).join('')
            : text(56, 498, alone, { size: 14, fill: MUTED })
        }`
  const body = `
    ${text(56, 82, `${kicker} · ${record.term.name}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(56, 124, wrap(name, 22).slice(0, 2), 40, { size: 40, weight: 800, fill: l.ink, stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${seal}
    ${people}`
  return page(ctx, l, body, no, total, l.ink)
}

function committeePage(ctx: PageContext, record: MemberRecord, which: { key: string | null; lead: boolean }, no: number, total: number): string {
  const committee = committeeOf(which.key)
  const l = look(ctx, record)
  const body = `
    ${text(56, 82, `TU COMITÉ · ${record.term.name}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${text(56, 124, committee ? committee.name : 'Sin comité todavía', { size: 40, weight: 800, fill: l.ink, stretch: true })}
    ${which.lead ? `<rect x="400" y="96" width="144" height="26" rx="6" fill="#f4d575"/>${text(472, 114, 'COORDI', { size: 11, mono: true, spacing: 2, fill: '#1a1200', anchor: 'middle' })}` : ''}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${committee ? logoImage(ctx, committee.key, which.lead, 56, 172, 220) : `<circle cx="166" cy="282" r="100" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="6 6"/>${text(166, 288, 'COMITÉ', { size: 15, mono: true, spacing: 2, fill: FAINT, anchor: 'middle' })}`}
    ${committee ? lines(310, 250, wrap(committee.tagline, 18), 34, { size: 30, weight: 800, fill: l.ink, stretch: true }) : ''}
    ${committee ? lines(310, 330, wrap(committee.myth, 34), 17, { size: 13, italic: true, fill: MUTED }) : ''}`
  return page(ctx, l, body, no, total, l.ink)
}

/** One letter of the induction: what was written to this person, signed by its author. */
function letterPage(ctx: PageContext, record: MemberRecord, letter: Letter, no: number, total: number): string {
  const l = look(ctx, record)
  const { kind, committee, title, group, word } = letter
  const rows = (word ? word.message : emptyLetter(kind, committee)).split('\n').flatMap((part) => (part.trim() ? wrap(part, 56) : [''])).slice(0, 17)
  const signature = word ? signatureOf(word) : null
  const names = word?.author_name ? wrap(word.author_name, kind === 'coordis' ? 40 : 34).slice(0, 3) : [] // all the coordis sign with several lines
  const signed = word
    ? `${signature ? text(420, 640, signature, { size: Math.min(44, Math.round(520 / Math.max(signature.length, 1))), weight: 400, anchor: 'middle', script: true }) : ''}
    <path d="M300 660H540" stroke="${LINE}"/>
    ${text(420, 680, signOff(kind, committee, group), { size: 11, fill: MUTED, anchor: 'middle' })}
    ${lines(420, 700, names, 17, { size: names.length > 1 ? 13 : 15, weight: 800, anchor: 'middle' })}`
    : ''
  const body = `
    ${text(56, 82, `CARTA · ${record.term.name}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(56, 124, wrap(title, 24).slice(0, 2), 34, { size: 32, weight: 800, fill: l.ink, stretch: true })}
    <path d="M56 176H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${lines(56, 214, rows, 21, word ? { size: 15 } : { size: 15, italic: true, fill: FAINT })}
    ${signed}`
  return page(ctx, l, body, no, total, l.ink)
}

function visaPageSvg(ctx: PageContext, record: MemberRecord, index: number, slots: VisaSlot[], no: number, total: number): string {
  const l = look(ctx, record)
  const theme = themeOf(record.term.theme)
  const { piece } = pieces(ctx)
  const cellOf = (i: number): string => {
    const slot = slots[i]
    const x = 85 + (i % 2) * 235
    const y = 128 + Math.floor(i / 2) * 215
    if (!slot) return `<circle cx="${x + 75}" cy="${y + 75}" r="72" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-dasharray="5 6" opacity=".55"/>`
    if (slot.kind === 'stamp') {
      const s = slot.stamp
      const lk = stampLook(s.base_key ?? s.base_name ?? '')
      const stamp = piece(createElement(Stamp, { seed: s.base_key ?? s.base_name ?? '', name: s.base_name ?? '', round: s.round_number, time: stampTime(s.stamped_at), state: 'done', size: 150, straight: true }), x, y, 150, 150, lk.tilt, sealInkVar(s.base_key ?? s.base_name ?? ''))
      return `<g style="--stamp-ink:${sealInkVar(s.base_key ?? s.base_name ?? '')}">${stamp}</g>${text(x + 75, y + 172, s.base_name ?? '', { size: 14, weight: 800, anchor: 'middle', stretch: true })}${text(x + 75, y + 188, record.role === 'base' ? `RONDA ${s.round_number}` : `${airportCode(s.base_name ?? '')} · R${s.round_number}`, { size: 9.5, mono: true, spacing: 1.6, fill: FAINT, anchor: 'middle' })}`
    }
    const top = slot.kind === 'entry' ? 'Visado de entrada' : 'Carrera coordinada'
    const bottom = slot.kind === 'entry' ? `${slot.term} · ${theme.name}` : slot.event
    return `${piece(createElement(CultureSeal, { culture: slot.culture, theme: slot.theme, top, bottom, size: 150, tilt: 0 }), x, y, 150, 150, i % 2 ? 4 : -5, l.ink, PAPER)}${text(x + 75, y + 172, slot.kind === 'entry' ? 'Visado de entrada' : slot.event, { size: 14, weight: 800, anchor: 'middle', stretch: true })}${text(x + 75, y + 188, slot.kind === 'entry' ? 'BIENVENIDA' : 'COORDINADA', { size: 9.5, mono: true, spacing: 1.6, fill: FAINT, anchor: 'middle' })}`
  }
  // a small generic message under each visa (the same words as the booklet of the screen)
  const cells = Array.from({ length: PER_PAGE_PDF }, (_, i) => {
    const slot = slots[i]
    const note = slot ? text(85 + (i % 2) * 235 + 75, 128 + Math.floor(i / 2) * 215 + 205, visaNote(slot, index * PER_PAGE_PDF + i, record.role).slice(0, 40), { size: 10.5, weight: 600, fill: MUTED, anchor: 'middle' }) : ''
    return cellOf(i) + note
  }).join('')
  const earned = visaSlotsOf(record, ctx.data.stamps, ctx.data.records).filter((s) => s.kind !== 'entry').length
  const word = STAMP_WORD[record.role]
  return page(ctx, l, `${text(56, 96, `VISADOS · ${record.term.name} · PÁGINA ${index + 1}`, { size: 11, mono: true, spacing: 2.4, fill: FAINT })}${text(544, 96, `${earned} ${earned === 1 ? word.one : word.many}`.toUpperCase(), { size: 10, mono: true, spacing: 1.6, fill: l.ink, anchor: 'end' })}<g style="color:${l.ink}">${cells}</g>${index === 0 && earned === 0 ? text(300, 752, 'Las páginas en blanco se llenan con el tiempo.', { size: 12, italic: true, fill: MUTED, anchor: 'middle' }) : ''}`, no, total, l.ink)
}

/** The closing page of an induction: its seal, what the person did in it, a farewell and their own signature. */
function closingPage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const l = look(ctx, record)
  const { piece } = pieces(ctx)
  const { person } = ctx.data
  const done = !record.term.is_current
  const earned = visaSlotsOf(record, ctx.data.stamps, ctx.data.records).filter((x) => x.kind !== 'entry').length
  const word = STAMP_WORD[record.role]
  const mates = (contextOf(ctx.data, record)?.partners ?? []).length
  const nCommittees = committeesOfRecord(record).length
  const tiles: [number, string][] = [
    [earned, earned === 1 ? word.one : word.many],
    [mates, mates === 1 ? 'compañero' : 'compañeros'],
    [nCommittees, nCommittees === 1 ? 'comité' : 'comités'],
  ]
  const tile = ([n, label]: [number, string], i: number) => `<rect x="${56 + i * 170}" y="430" width="148" height="104" rx="14" fill="#eef1fb" stroke="${LINE}"/>${text(130 + i * 170, 486, String(n), { size: 44, weight: 800, fill: l.ink, anchor: 'middle', stretch: true })}${text(130 + i * 170, 514, label.toUpperCase().slice(0, 18), { size: 10, mono: true, spacing: 1.4, fill: FAINT, anchor: 'middle' })}`
  const message = `${done ? 'Gracias por darle vida a la inducción.' : 'Esta inducción todavía está en marcha.'} Cada sello de este pasaporte guarda una historia que ya es tuya: las bases, la gente, las risas del camino. ${done ? 'Esta página queda cerrada hasta que vuelvas a empezar.' : 'Lo que falte por sellar lo irás llenando; esta página se cierra cuando termine.'}`
  const name = person.nickname?.trim() || person.full_name.split(' ')[0]
  const body = `
    ${text(56, 82, `CIERRE · ${record.term.name}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${text(56, 124, done ? 'Hasta la próxima' : 'Sigue la aventura', { size: 40, weight: 800, fill: l.ink, stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${piece(createElement(TextSeal, { center: record.term.name, top: done ? 'Inducción completada' : 'Inducción en curso', bottom: 'Pontificia Universidad Javeriana', size: 220, tilt: 0 }), 190, 172, 220, 220, -4, l.ink, PAPER)}
    ${tiles.map(tile).join('')}
    ${lines(56, 584, wrap(message, 62), 22, { size: 15, fill: INK })}
    ${text(300, 706, name, { size: Math.min(48, Math.round(420 / Math.max(name.length, 1))), weight: 400, anchor: 'middle', script: true })}
    <path d="M190 722H410" stroke="${LINE}"/>
    ${text(300, 742, `TU FIRMA · ${record.term.name}`, { size: 10, mono: true, spacing: 2, fill: FAINT, anchor: 'middle' })}`
  return page(ctx, l, body, no, total, l.ink)
}

function blankPage(ctx: PageContext, n: number, no: number, total: number): string {
  const { person } = ctx.data
  const body = n === 0 ? text(300, 420, 'PÁGINAS PARA TUS PRÓXIMAS INDUCCIONES', { size: 12, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' }) : ''
  return frame(`<rect x="20" y="20" width="560" height="800" fill="none" stroke="${LINE}" stroke-width="1.6" rx="6" opacity=".7"/>${body}${text(300, 826, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' })}<title>${esc(person.full_name)}</title>`)
}

/** Every page of the passport as an SVG document (before it becomes a picture). */
/** One page for each committee of a record (a person with none gets the page that waits for it). */
function committeePagesOf(record: MemberRecord): { key: string | null; lead: boolean }[] {
  const mine = committeesOfRecord(record)
  return mine.length === 0 ? [{ key: null, lead: false }] : mine.map((m) => ({ key: m.key, lead: m.lead }))
}

export function passportPageSvgs(ctx: PageContext): string[] {
  const { records, stamps } = ctx.data
  const visaCount = (r: MemberRecord) => Math.max(MIN_VISA_PAGES_PDF, Math.ceil(visaSlotsOf(r, stamps, records).length / PER_PAGE_PDF))
  const intro = committeeIntroPages()
  const lettersFor = (r: MemberRecord) => lettersOf(r, ctx.data.person.joined_term, ctx.data.words ?? [], readerOf(ctx.data, r))
  const letterCount = (r: MemberRecord) => lettersFor(r).general.length + Object.values(lettersFor(r).byCommittee).reduce((n, list) => n + list.length, 0)
  // per induction: the cover, the subtheme, the team page and the closing page, plus the letters, the committee pages and the visas
  const total = 2 + intro.length + records.reduce((n, r) => n + 4 + letterCount(r) + committeePagesOf(r).length + visaCount(r), 0) + BLANK_PAGES_PDF
  const svgs = [cover(ctx), identity(ctx, 2, total)]
  let no = 3
  intro.forEach((items, i) => svgs.push(committeesIntro(ctx, items, i, intro.length, no++, total)))
  // the same order as the booklet of the screen: the cover of the induction, the words of all the coordis, the subtheme with the group of the career,
  // the words of the coordi of that group, each committee with its words, the group or base they run with or staff, the visas and the closing page
  for (const r of records) {
    svgs.push(induction(ctx, r, no++, total))
    const letters = lettersFor(r)
    for (const letter of letters.general.filter((x) => x.kind === 'coordis' || x.kind === 'to_neos')) svgs.push(letterPage(ctx, r, letter, no++, total))
    svgs.push(subthemePage(ctx, r, no++, total))
    for (const letter of letters.general.filter((x) => x.kind === 'to_group' || x.kind === 'from_group')) svgs.push(letterPage(ctx, r, letter, no++, total))
    for (const w of committeePagesOf(r)) {
      svgs.push(committeePage(ctx, r, w, no++, total))
      for (const letter of (w.key ? letters.byCommittee[w.key] : undefined) ?? []) svgs.push(letterPage(ctx, r, letter, no++, total))
    }
    svgs.push(teamPage(ctx, r, no++, total))
    const slots = visaSlotsOf(r, stamps, records)
    for (let i = 0; i < visaCount(r); i++) svgs.push(visaPageSvg(ctx, r, i, slots.slice(i * PER_PAGE_PDF, (i + 1) * PER_PAGE_PDF), no++, total))
    svgs.push(closingPage(ctx, r, no++, total))
  }
  for (let n = 0; n < BLANK_PAGES_PDF; n++) svgs.push(blankPage(ctx, n, no++, total))
  const style = `<style>${css(ctx.assets.font, ctx.assets.script)}</style>`
  return svgs.map((s) => s.replace(/<defs>/, `<defs>${style}`))
}

// ---------- the browser side: pictures and the file ----------

async function svgToJpeg(svg: string, scale: number): Promise<Uint8Array> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('No se pudo dibujar una página.'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(PAGE_W * scale)
    canvas.height = Math.round(PAGE_H * scale)
    const g = canvas.getContext('2d')
    if (!g) throw new Error('Este teléfono no puede armar el PDF.')
    g.fillStyle = PAPER
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
    if (!blob) throw new Error('No se pudo armar el PDF.')
    return new Uint8Array(await blob.arrayBuffer())
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function dataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null // no picture (or no network): the page shows the initials
  }
}

/** The photos the pages need (the person, their groups and bases) as data URLs: an SVG drawn as a picture cannot load them itself. */
async function loadPhotos(data: MemberPassportData): Promise<{ photo: string | null; photos: Record<string, string> }> {
  const url = photoUrl(data.person.photo_path)
  const photo = url ? await dataUrl(url) : null
  const photos: Record<string, string> = {}
  for (const r of data.records) {
    const seal = photoSealOf(r, contextOf(data, r))
    const href = seal?.path ? photoUrl(seal.path) : null
    if (seal?.path && href && !photos[seal.path]) {
      const d = await dataUrl(href)
      if (d) photos[seal.path] = d
    }
  }
  return { photo, photos }
}

/** The logos the pages need: the coloured one of every committee the booklet introduces, on a white background like the paper, and the golden one on black where the person coordinates. */
export async function loadLogos(data: MemberPassportData): Promise<Record<string, string>> {
  const wanted = new Map<string, { key: string; gold: boolean }>()
  for (const c of COMMITTEES) if (hasLogo(c.key)) wanted.set(c.key, { key: c.key, gold: false })
  for (const r of data.records) for (const { key, lead } of committeesOfRecord(r)) if (hasLogo(key)) wanted.set(`${key}${lead ? '-gold' : ''}`, { key, gold: lead })
  const logos: Record<string, string> = {}
  await Promise.all([...wanted].map(async ([id, w]) => {
    const c = committeeOf(w.key)
    if (c?.logoPath) {
      // a logo made in the workshop from a picture: drawn here, with the picture inside the SVG (an SVG used as an image cannot load others)
      const art = await dataUrl(photoUrl(c.logoPath) ?? '')
      if (art) logos[id] = logoDataUrl({ art, name: c.name, ink: w.gold ? 'gold' : committeeInk(c.key, c.ink, c.color), surface: w.gold ? 'negro' : 'blanco', uid: `pdf${id.replace(/[^a-zA-Z0-9]/g, '')}` })
      return
    }
    if (c && hasFileLogo(c.key) && !fileNameMatches(c)) {
      // a renamed committee: its logo file without the name, with the name of the committee written over it
      const baked = await dataUrl(bakedLogoUrl(w.key, w.gold, 'blanco'))
      if (baked) logos[id] = logoDataUrl({ baked, name: c.name, ink: w.gold ? 'gold' : committeeInk(c.key, c.ink, c.color), surface: w.gold ? 'negro' : 'blanco', uid: `pdf${id.replace(/[^a-zA-Z0-9]/g, '')}` })
      return
    }
    const d = await dataUrl(logoUrl(w.key, w.gold, 'blanco'))
    if (d) logos[id] = d
  }))
  return logos
}

/** The picture files of the seals this passport shows: the base stamps and the generation. */
function sealFilesOf(data: MemberPassportData): string[] {
  const files = data.stamps.filter((s) => s.kind !== 'coordinated').map((s) => sealForSeed(s.base_key ?? s.base_name ?? '').file)
  for (const g of generationsOf(data.person.generation)) {
    if (g.source) files.push(g.source.file)
    const own = generationPicture(g)
    if (own) files.push(own) // the picture the coordi gave to the generation's seal
  }
  files.push(...eventSealFilesOf(data.records.map((r) => r.term_id))) // the seals this carrera gave to its subthemes
  return files
}

/** The passport as a PDF (A5, one page per page of the booklet). */
export async function buildPassportPdf(data: MemberPassportData, scale = 2.2): Promise<Blob> {
  const [{ renderToStaticMarkup }, fontModule, scriptModule, photos, logos] = await Promise.all([
    import('react-dom/server'),
    import('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?inline'),
    import('@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?inline'),
    loadPhotos(data),
    loadLogos(data),
    embedBadgePictures(), // the pictures inside the medals of the insignias, for the same reason
    embedSealAssets(sealFilesOf(data)), // the seals are pictures turned into ink: an SVG drawn as a picture cannot fetch them itself
  ])
  const svgs = passportPageSvgs({ data, assets: { ...photos, logos, font: fontModule.default, script: scriptModule.default }, render: (el) => renderToStaticMarkup(el) })
  const pages = []
  for (const svg of svgs) pages.push({ jpeg: await svgToJpeg(svg, scale), width: Math.round(PAGE_W * scale), height: Math.round(PAGE_H * scale) })
  const bytes = jpegPdf(pages, { width: 420, height: 588, title: `Pasaporte de ${data.person.full_name}` })
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
}

/** Builds the PDF and hands it over: the share sheet on a phone (to save it in Files), a download on a computer. */
export async function downloadPassportPdf(data: MemberPassportData): Promise<void> {
  const blob = await buildPassportPdf(data)
  const file = new File([blob], `pasaporte-${data.person.username}.pdf`, { type: 'application/pdf' })
  const phone = window.matchMedia?.('(pointer: coarse)').matches
  if (phone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Mi pasaporte de CarreApp' })
      return
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // they closed the sheet
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 8000)
}
