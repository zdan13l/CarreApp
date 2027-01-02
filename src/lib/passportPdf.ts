// The passport as a PDF keepsake. The pages are drawn as SVG (the same components of the screen, rendered to markup, so the stamps are the
// same ones), the browser turns each page into a picture and lib/pdf.ts puts the pictures in a PDF. It all happens on the phone: nothing is
// uploaded. The colours here are fixed and light (the paper of the passport), whatever theme the phone is in; that is why they are
// written out instead of read from the CSS variables.
// The pages are the ones of the booklet of the screen: the cover and the identity page are general (no theme, no committee, no role);
// every induction has its own pages (the induction, the committee, the visas) in its own theme; blank pages wait at the end.
import { Hourglass, Plane } from 'lucide-react'
import { ArrivalMedal, ArrivalRoute, NeosSeal } from '../components/Arrival'
import { spotOf, STAMP_OF_HEIGHT, STAMP_OF_WIDTH } from './visaSpots'
import { stampLook } from './stamp'
import { arrivalOf, podiumSteps, routeLayout, ROUTE_WIDTH, serviceOf, tallyText, walkedStops, type RouteStop } from './arrival'
import { nextInduction, writtenOn, type FutureLetter } from './futureLetters'
import { emptyLetter, lettersOf, signatureOf, signedName, signOff, type Letter } from './passportWords'
import { createElement, type ReactElement } from 'react'
import { airportCode } from './flight'
import { careerPlate, shortCareer, GROUP_MEDAL_CAREER } from './careers'
import { embedBadgePictures } from './badgePictures'
import { logoDataUrl } from './committeeLogo'
import { bakedLogoUrl, COMMITTEES, committeeIntroPages, committeeOf, committeesOfRecord, fileNameMatches, hasFileLogo, hasLogo, logoUrl, type Committee } from './committees'
import { stampArtOf, stampSheetsOf, type StampSheet } from './committeeStamps'
import CommitteeStamps, { type StampPalette } from '../components/CommitteeStamps'
import { assetUrl, embedSealAssets, generationPicture, generationsOf, initialsOf, sealedGenerationsOf, sealForSeed, sealInkVar } from './seals'
import { ageOf } from './birthday'
import { callName, personNumber, PASSPORT_COVER_ROLE } from './passports'
import { jpegPdf } from './pdf'
import { mrzText, stampTime } from './stamp'
import { photoUrl } from './storage'
import { cultureOf, isMythology, themeOf } from './themes'
import { careerKey } from '../components/CareerEmblem'
import GroupSeal from '../components/GroupSeal'
import { groupLogoOf } from './groupLogo'
import { CAREERS } from './passportWords'
import { CRUZ_TEXT, diplomaName } from './insigniaTexts'
import { MEDAL_SIZE } from './medalSize'
import CruzClaver from '../components/CruzMedal'
import Insignia from '../components/Insignia'
import GenerationSeals from '../components/GenerationSeal'
import { eventSealFilesOf } from './eventSealStore'
import CultureEmblem, { CultureOrnament } from '../components/CultureEmblem'
import {
  committeeMatesOf,
  contextOf,
  generationCount,
  generationMatesOf,
  matesOf,
  medalSheetsOf,
  photoSealOf,
  STAMP_WORD,
  visaSlotsOf,
  type MemberPassportData,
  type MemberRecord,
  type VisaSlot,
  readerOf,
  careerOfData,
} from '../components/MemberPassport'
import MythologySeal, { MYTHOLOGY_SEAL_FILE, subthemeMedalFile, subthemeSymbolFile } from '../components/MythologySeal'
import { CultureSeal, SubthemeSeal, TextSeal } from '../components/Seals'
import EntryMedal from '../components/EntryMedal'
import MilestoneSuitcase from '../components/MilestoneSuitcase'
import { earnedCount, MILESTONE_COUNT, milestonesOf, suitcasesOf } from './milestones'
import Stamp from '../components/Stamp'
import { BrokenWax, PostageStamp } from '../components/Airmail'
import { richRows, richRowSvg, roughMeasure, type Measure, type Row } from './richPdf'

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
function groupLogoPiece(ctx: PageContext, career: string, x: number, y: number, size: number, ink?: string): string {
  const logo = groupLogoOf(career, CAREERS)
  return pieces(ctx).piece(createElement(GroupSeal, { groupKey: logo.key, imageUrl: null, initial: logo.initial, size, color: 'currentColor' }), x, y, size, size, 0, ink ?? groupInk(career))
}

type Sitter = { full_name: string; nickname: string | null; photo_path: string | null; me?: boolean; is_lead?: boolean; career?: string | null }

const NAVY: [string, string] = ['#234bb5', '#0c1c55']
// the banner of «Tu subtemática» in each subtheme of Mitologías, the same as --enamel-a / --enamel-b on the screen
const ENAMEL: Record<string, [string, string]> = { nordica: ['#4a2c8f', '#1a0f40'], griega: ['#1766a8', '#072b52'], mexicana: ['#17734f', '#06301f'], china: ['#a3261f', '#430a09'], egipcia: ['#8d5c0c', '#351f02'] }
const GOLD = '#ffc53d'
const ON_NIGHT = '#c9d6ff' // the quiet letters on the navy
const FOIL = ['#a47c28', '#f7de8f', '#b98b30', '#f4d575']
const SILVER = ['#7d8796', '#f6f8fc', '#97a2b3', '#cbd3de']
const BRONZE = ['#96582a', '#f6cba3', '#b4713c', '#dc9d66']
const PASS_INK = '#241800' // the letters of the golden pass, and the quieter ones on its cream cards
const PASS_SOFT = '#5c4306'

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
  campus?: string | null // the picture of the campus, for the identity page of who has no photo
  crest?: string // the crest of the postage stamp of the letters to oneself
  measure?: Measure // the real widths of the words of the letters, to wrap and justify them
  photos?: Record<string, string> // the photos of groups and bases (by storage path) as data URLs
  ratios?: Record<string, number> // and the shape of the ones of groups and bases (width over height), so their frame is theirs
  logos?: Record<string, string> // the logos of the committees as data URLs: `meraki` (the coloured one) and `meraki-gold` (the golden one, for who coordinates)
  stampArt?: Record<string, string> // the drawing of each committee inside its stamp, by key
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
svg{--puj-yellow:#f6cd00;--puj-blue:#2d5799;--puj-white:#ffffff;--cruz-celeste:#72c3de;--sticker-blue:#1f49b8;--case:#ecdfbd;--case-light:#f7efd9;--case-deep:#d5c190;--case-ink:#0b1a47;--case-stitch:#7d5a1e;--case-strap:#a8652f;--case-strap-deep:#633619;--ms-paper:#f6edd4;--ms-blue:#1d3f8f;--ms-green:#17603f;--ms-purple:#5a2f8f;--ms-red:#b0391f;--ms-teal:#0f6b70;--ms-wine:#93204c;--ms-amber:#8a5a00;--ms-navy:#142a63;--ms-face:#fffbf1;${inks}--seal-paper:${PAPER};--emblem-paper:${PAPER};--stamp-paper:${PAPER};--surface:${PAPER};--ok:#066543;--danger:#a71c26;--medal-ink:#3a2a02;--text:${INK};--text-muted:${MUTED};--text-faint:${FAINT};--foil-a:${FOIL[0]};--foil-b:${FOIL[1]};--foil-c:${FOIL[2]};--foil-d:${FOIL[3]};--silver-a:${SILVER[0]};--silver-b:${SILVER[1]};--silver-c:${SILVER[2]};--silver-d:${SILVER[3]};--bronze-a:${BRONZE[0]};--bronze-b:${BRONZE[1]};--bronze-c:${BRONZE[2]};--bronze-d:${BRONZE[3]};--plate-a:#0a1f4a;--plate-b:#031538;--plate-line:rgba(242,207,122,.28);--plate-disc:rgba(2,12,36,.55);--post-paper:#fffdf6;--post-navy:#031d44;--post-navy-2:#15396f;--wax-light:#fdf1c8;--wax-deep:#bc9238;--wax-ring:#7a5b18;--wax-ink:#52390a;--wax-caption:#645222}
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

// every piece numbers its own ids: two drawings of one page that share them would both show the first one
let pieceNo = 0

function pieces(ctx: PageContext) {
  const piece = (el: ReactElement, x: number, y: number, w: number, h = w, tilt = 0, color?: string, paper?: string) => {
    const svg = place(svgOf(ctx.render(el)), ++pieceNo, x, y, w, h)
    const style = `${color ? `color:${color};` : ''}${paper ? `--emblem-paper:${paper};--seal-paper:${paper};` : ''}`
    return `<g${style ? ` style="${style}"` : ''}${tilt ? ` transform="rotate(${tilt} ${x + w / 2} ${y + h / 2})"` : ''}>${svg}</g>`
  }
  return { piece }
}

// ---------- the pages ----------

/** The security engraving of the cover: fine rings that start at the medal and at the two lower corners, like the cover of the app. */
function engraving(): string {
  const rings = (cx: number, cy: number, from: number, to: number, step: number, opacity: number) => {
    const circles = Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => `<circle cx="${cx}" cy="${cy}" r="${from + i * step}"/>`)
    return `<g fill="none" stroke="${GOLD}" stroke-width=".8" opacity="${opacity}">${circles.join('')}</g>`
  }
  return `${rings(300, 290, 176, 560, 8, 0.1)}${rings(0, PAGE_H, 24, 420, 9, 0.07)}${rings(PAGE_W, PAGE_H, 24, 420, 9, 0.07)}`
}

function cover(ctx: PageContext): string {
  const { person, records } = ctx.data
  const career = person.career?.trim() || records[0]?.career || ''
  const name = wrap(person.full_name.toUpperCase(), 22)
  const defs = `<linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY[0]}"/><stop offset="1" stop-color="${NAVY[1]}"/></linearGradient><radialGradient id="plate" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="#143a78"/><stop offset="1" stop-color="#031d44"/></radialGradient>${foilDefs}`
  const corner = (x: number, y: number, dx: number, dy: number) => `<path d="M${x} ${y + dy * 26}V${y}H${x + dx * 26}" fill="none" stroke="${GOLD}" stroke-width="2.4" opacity=".85"/>`
  const chip = 674 + (name.length - 1) * 38 + 22
  return frame(
    `<rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#navy)"/>
    ${engraving()}
    <rect x="22" y="22" width="556" height="796" fill="none" stroke="url(#foil)" stroke-width="2.6"/>
    <rect x="31" y="31" width="538" height="778" fill="none" stroke="url(#foil)" stroke-width="1" opacity=".7"/>
    ${corner(44, 44, 1, 1)}${corner(556, 44, -1, 1)}${corner(44, 796, 1, -1)}${corner(556, 796, -1, -1)}
    ${text(300, 96, 'PONTIFICIA UNIVERSIDAD JAVERIANA', { size: 11.5, mono: true, spacing: 3.2, fill: '#c9d6ff', anchor: 'middle' })}
    ${groupLogoPiece(ctx, career, 168, 158, 264, GOLD)}
    ${text(300, 540, 'PASAPORTE', { size: 86, weight: 800, fill: 'url(#foil)', anchor: 'middle', stretch: true, spacing: 2 })}
    <path d="M150 566H275M325 566H450" stroke="${GOLD}" stroke-width="1.2" opacity=".7"/><path d="M300 558l2.6 5.2 5.8.8-4.2 4 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4 5.8-.8z" fill="${GOLD}"/>
    ${text(300, 612, 'INDUCCIÓN', { size: 14, mono: true, spacing: 4.4, fill: '#c9d6ff', anchor: 'middle' })}
    ${lines(300, 674, name, 38, { size: 33, weight: 800, fill: '#ffffff', anchor: 'middle', stretch: true })}
    <rect x="${300 - 130}" y="${chip}" width="260" height="30" rx="7" fill="none" stroke="${GOLD}" stroke-opacity=".5"/>
    <circle cx="${300 - 130 + 18}" cy="${chip + 15}" r="5" fill="${GOLD}"/>
    ${text(300 + 8, chip + 20, career.toUpperCase().slice(0, 30), { size: 12, mono: true, spacing: 2, fill: GOLD, anchor: 'middle' })}`,
    defs,
    NAVY[1],
  )
}

interface PageLook {
  culture: string // the ornament and the ink of the page ('general' for the pages that belong to no induction)
  mrz: [string, string]
  enamel?: [string, string] // a dark sheet instead of paper, with gold: the cover of an induction and «Tu subtemática», both navy
  bare?: boolean // without the strips of the culture at the top and the bottom
  plain?: boolean // no strips nor border, and the footer stays where it is: the sheet draws its own (the insignias, the photo of the identity page)
  symbol?: string | null // the sheets of a subtheme with a medal of its own: its symbol as watermark, a double gold frame and a dotted rule
}

/** The top of the identity page of who has no photo: the campus printed in the colour of the group and the initials in relief inside two rings. */
function noPhotoHero(campus: string | null, tint: string, initials: string, height: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16) / 255)
  // grey with a little more contrast and light, multiplied by the colour: the same as the screen does with CSS
  const slope = 1.15 * 1.15
  const lift = (0.5 - 0.5 * 1.15) * 1.15
  const rows = [r, g, b].map((c) => `${(c * slope * 0.2126).toFixed(4)} ${(c * slope * 0.7152).toFixed(4)} ${(c * slope * 0.0722).toFixed(4)} 0 ${(c * lift).toFixed(4)}`).join(' ')
  const photo = campus
    ? `<filter id="duo" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="${rows} 0 0 0 1 0"/></filter>
      <image href="${campus}" x="0" y="0" width="${PAGE_W}" height="${height}" preserveAspectRatio="xMidYMid slice" filter="url(#duo)"/>`
    : ''
  const deep = mixHex(tint, '#000000', 0.34)
  const letters = (dx: number, fill: string) => text(300 + dx, 244 + dx, initials, { size: 128, weight: 800, fill, anchor: 'middle', stretch: true })
  return `<rect width="${PAGE_W}" height="${height}" fill="${tint}"/>${photo}
    <circle cx="300" cy="200" r="124" fill="${tint}" fill-opacity=".82" stroke="#ffffff" stroke-opacity=".9" stroke-width="3.5"/>
    <circle cx="300" cy="200" r="114" fill="#ffffff" fill-opacity=".13" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.5"/>
    ${[8, 7, 6, 5, 4, 3, 2, 1].map((d) => letters(d, deep)).join('')}${letters(0, '#ffffff')}`
}

/** A line of the machine-readable zone: the «<» of the filler are fainter, so the words stand out and the two lines do not look crammed. */
function ocrLine(y: number, s: string, fill = FAINT): string {
  const parts = s.split(/(<+)/).filter(Boolean).map((p) => (p.startsWith('<') ? `<tspan fill-opacity=".34">${esc(p)}</tspan>` : esc(p)))
  return `<text x="300" y="${y}" font-size="11" font-weight="700" fill="${fill}" text-anchor="middle" letter-spacing="3.6" class="mono">${parts.join('')}</text>`
}

function footer(look: PageLook, no: number, total: number): string {
  const fill = look.enamel ? ON_NIGHT : FAINT
  // everything stays inside the border (ends at 820) and, on a sheet with strips, above the bottom one (starts at 802)
  const [first, second, number] = look.bare ? [776, 794, 812] : [762, 780, 795]
  return `${ocrLine(first, look.mrz[0], fill)}${ocrLine(second, look.mrz[1], fill)}${text(300, number, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill, anchor: 'middle' })}`
}

function page(ctx: PageContext, look: PageLook, body: string, no: number, total: number, ink: string): string {
  const { piece } = pieces(ctx)
  const strip = (y: number) => piece(createElement(CultureOrnament, { culture: look.culture as never, height: 14 }), 36, y, 528, 14, 0, ink)
  const border = look.enamel ? GOLD : look.symbol ? FOIL[2] : LINE
  const double = look.symbol ? `<rect x="25" y="25" width="550" height="790" fill="none" stroke="${border}" stroke-opacity=".45" rx="4"/>` : ''
  const watermark = look.symbol && !look.enamel
    ? `<mask id="symbol" maskUnits="userSpaceOnUse" x="0" y="0" width="${PAGE_W}" height="${PAGE_H}"><image href="${assetUrl(look.symbol)}" x="48" y="230" width="504" height="470"/></mask><rect width="${PAGE_W}" height="${PAGE_H}" fill="${ink}" opacity=".11" mask="url(#symbol)"/>`
    : ''
  const strips = look.bare || look.plain ? '' : `${strip(34)}${strip(802)}`
  const edge = look.plain ? '' : `<rect x="20" y="20" width="560" height="800" fill="none" stroke="${border}" stroke-width="1.6" rx="6"/>`
  const inner = `${watermark}${edge}${double}${strips}${body}${footer(look, no, total)}`
  if (!look.enamel) return frame(inner)
  const [light, deep] = look.enamel
  const enamel = `<radialGradient id="enamel" cx=".5" cy=".46" r=".75"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></radialGradient>${foilDefs}`
  const rings = Array.from({ length: 62 }, (_, i) => `<circle cx="300" cy="436" r="${8 + i * 9}"/>`).join('')
  return frame(`<rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#enamel)"/><g fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".12">${rings}</g>${inner}`, enamel, deep)
}

/** The line under the header of a sheet: dashed, or the dotted ring of the medal on the sheets of a subtheme that has one. */
function rule(look: PageLook, y: number): string {
  return look.symbol
    ? `<path d="M58 ${y}H542" stroke="${FOIL[2]}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="0 9"/>`
    : `<path d="M56 ${y}H544" stroke="${LINE}" stroke-dasharray="3 4"/>`
}

const mrzOf = (name: string, second: string): [string, string] => [`P<PUJ<<${mrzText(name, 23)}`, second.padEnd(30, '<').slice(0, 30)]

/** Mixes two #rrggbb colours (t of the second): the PDF cannot read color-mix(), so the deeper ink of the letters is worked out here. */
function mixHex(a: string, b: string, t: number): string {
  const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [n(a), n(b)]
  return `#${x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('')}`
}

/** The strips of a barcode drawn from a text (it only looks like one: the same number always gives the same strips). */
function barcode(code: string, x: number, y: number, w: number, h: number, fill: string): string {
  const units = [...code].flatMap((ch) => {
    const n = ch.charCodeAt(0)
    return [1 + (n % 3), 1 + ((n >> 2) % 2), 1 + ((n >> 1) % 2), 2 + (n % 2)]
  })
  const sum = units.reduce((t, u) => t + u, 0)
  let at = x
  return units
    .map((u, i) => {
      const width = (u / sum) * w
      const bar = i % 2 === 0 ? `<rect x="${at.toFixed(2)}" y="${y}" width="${width.toFixed(2)}" height="${h}" fill="${fill}"/>` : ''
      at += width
      return bar
    })
    .join('')
}

function identity(ctx: PageContext, no: number, total: number): string {
  const { person } = ctx.data
  const career = careerOfData(ctx.data)
  const raw = groupInk(career) // the colour of the group of careers, for the drawings
  const ink = mixHex(raw, INK, 0.48) // and a deeper one for the letters, so a light group still reads on the paper
  const inductions = person.inductions ?? null // migration 0044: how many inductions they have taken part in
  const generation = person.generation?.trim()
  const joined = person.joined_term?.trim()
  const age = ageOf(person.birth_date)
  const code = personNumber(person.id, person.birth_date)
  const nickname = person.nickname?.trim() ?? ''
  const shout = (x: number, y: number, value: string, size: number, fill: string) => `<text x="${x}" y="${y}" class="sans" font-size="${size}" font-weight="800" fill="${fill}" text-anchor="middle" style="text-transform:uppercase">${esc(value)}</text>`
  // the photo is the protagonist: full width, what does not fit trimmed mostly from the shoulders, as on a short phone
  const HERO = 470
  const names = wrap(person.full_name, 40).slice(0, 2)
  const initials = (person.full_name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase()
  const picture = ctx.assets.photo
    ? `<clipPath id="ph"><rect width="${PAGE_W}" height="${HERO}"/></clipPath>
      <g clip-path="url(#ph)"><image href="${ctx.assets.photo}" x="0" y="${-Math.round((PAGE_W - HERO) * 0.3)}" width="${PAGE_W}" height="${PAGE_W}" preserveAspectRatio="xMidYMid slice"/></g>`
    : noPhotoHero(ctx.assets.campus ?? null, raw, initials, HERO)
  const nickY = HERO - 40 - names.length * 22
  const hero = `${picture}
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03163c" stop-opacity=".68"/><stop offset=".22" stop-color="#03163c" stop-opacity="0"/><stop offset=".52" stop-color="#03163c" stop-opacity="0"/><stop offset="1" stop-color="#03163c" stop-opacity=".92"/></linearGradient>
    <rect width="${PAGE_W}" height="${HERO}" fill="url(#shade)"/>
    ${text(300, 38, 'PONTIFICIA UNIVERSIDAD JAVERIANA', { size: 11, mono: true, spacing: 2.4, fill: '#ffffff', anchor: 'middle' })}
    ${nickname ? shout(300, nickY, nickname, 78, '#ffffff') : text(300, nickY, 'Sin apodo', { size: 26, fill: '#dfe5f1', anchor: 'middle' })}
    ${lines(300, nickY + 34, names, 22, { size: 18, weight: 800, fill: '#ffffff', anchor: 'middle' })}
    <defs>${foilDefs}</defs><rect x="0" y="${HERO}" width="${PAGE_W}" height="8" fill="url(#foil)"/>`
  // the group they belong to, riding the edge of the photo; the careers are told by the insignias
  const group = career ? (groupLogoOf(career, CAREERS).name ?? shortCareer(career)).toUpperCase().slice(0, 30) : ''
  const groupW = Math.min(420, Math.round(group.length * 11.5) + 64)
  const tag = group
    ? `<rect x="${300 - groupW / 2}" y="${HERO - 12}" width="${groupW}" height="32" rx="15" fill="#ffffff" stroke="${raw}" stroke-width="2.5"/>${text(300, HERO + 10, group, { size: 15, weight: 800, spacing: 1.6, fill: ink, anchor: 'middle' })}`
    : ''
  const stats: [string, string][] = [
    ['INGRESÓ', joined || 'Por definir'],
    ['GENERACIÓN', generation || 'Por definir'],
    ...(inductions !== null ? ([['INDUCCIONES', String(inductions)]] as [string, string][]) : []),
    ['EDAD', age === null ? 'Por definir' : `${age} años`],
  ]
  const cells = stats
    .map(([k, v], i) => {
      const alone = i === stats.length - 1 && i % 2 === 0
      const x = alone ? 300 : i % 2 ? 422 : 178
      const y = 540 + Math.floor(i / 2) * 56
      return `${shout(x, y, v, v.length > 16 ? 18 : 27, ink)}${text(x, y + 18, k, { size: 9.5, mono: true, spacing: 2, fill: MUTED, anchor: 'middle' })}`
    })
    .join('')
  const body = `
    <g opacity=".1">${groupLogoPiece(ctx, career, 200, 474, 200, raw)}</g>
    ${hero}
    ${tag}
    ${cells}
    ${person.song ? `${text(56, 646, 'CANCIÓN', { size: 9.5, mono: true, spacing: 2, fill: ink })}${text(140, 646, `${person.song.title} · ${person.song.artist}`.slice(0, 52), { size: 13, weight: 800, fill: INK })}` : ''}
    ${barcode(code, 56, 662, 488, 30, INK)}
    ${text(56, 712, `@${person.username}`.slice(0, 30), { size: 12, mono: true, spacing: 1, fill: MUTED })}${text(544, 712, code, { size: 13, mono: true, spacing: 3, weight: 800, fill: ink, anchor: 'end' })}`
  return page(ctx, { culture: 'general', plain: true, mrz: mrzOf(person.full_name, `PUJ<<${careerKey(career).toUpperCase()}<<${code.slice(4)}`) }, body, no, total, ink)
}

/** Paragraphs as lines of text with a blank line between two: the size and the width follow the length, so a long text the coordinator wrote still fits. */
function paragraphRows(paragraphs: string[], limit: number): { rows: string[]; size: number; step: number } {
  for (const [size, width, step] of [[15, 58, 20], [13, 62, 18], [12, 68, 16], [11, 76, 15], [10, 86, 13]] as const) {
    const rows = paragraphs.flatMap((para, i) => [...(i ? [''] : []), ...wrap(para, width)])
    if (rows.length * step <= limit || size === 10) return { rows: rows.slice(0, Math.floor(limit / step)), size, step }
  }
  return { rows: [], size: 10, step: 13 }
}

/** A suitcase of the milestones with its stamps, as in the booklet. */
function suitcasePage(ctx: PageContext, index: number, count: number, no: number, total: number): string {
  const ink = INKS[1]
  const milestones = milestonesOf(ctx.data)
  const { piece } = pieces(ctx)
  const body = `
    ${text(56, 82, `TU EQUIPAJE${count > 1 ? ` · ${index + 1} DE ${count}` : ''}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(56, 124, ['TUS HITOS'], 38, { size: 34, weight: 800, fill: ink, stretch: true })}
    ${text(544, 124, `${earnedCount(milestones)} de ${MILESTONE_COUNT}`, { size: 22, weight: 800, fill: ink, anchor: 'end', stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${piece(createElement(MilestoneSuitcase, { stickers: suitcasesOf(milestones)[index], initials: initialsOf(diplomaName(ctx.data.person.full_name)), art: stampArtIn(ctx) }), 105, 164, 390, 560, 0)}`
  return page(ctx, { culture: 'general', mrz: mrzOf(ctx.data.person.full_name, 'PUJ<<EQUIPAJE') }, body, no, total, ink)
}

/** Every medal of the person on one sheet, hung from a golden rail, as on the screen; the story of the Cruz goes on the next one (a page cannot be tapped). */
function insigniasPage(ctx: PageContext, medals: { career: string; other: boolean }[], no: number, total: number): string {
  const several = medals.length > 1
  const centres = several ? [165, 435] : [300]
  const width = several ? 140 : 148
  const plates = medals.map((medal) => {
    const plate = careerPlate(medal.career || 'Ingeniería')
    return { kind: plate.kind, name: wrap(plate.name.toUpperCase(), several ? 18 : 26).slice(0, 4) } // a very long name takes a taller plate, it is not cut
  })
  const height = Math.max(...plates.map((p) => (p.name.length > 2 ? 46 + p.name.length * 17 : 74))) // both plates as tall as the taller one
  const hung = medals.map((medal, i) => {
    const { kind, name } = plates[i]
    const size = name.length > 2 ? 15 : name.length > 1 ? 18 : 23
    const drop = Math.round((height - (name.length > 2 ? 46 + name.length * 17 : 74)) / 2) // what is written stays in the middle of its plate
    return `${pieces(ctx).piece(createElement(Insignia, { career: medal.career, size: MEDAL_SIZE.pdf }), centres[i] - width / 2, 176, width, Math.round(width * 1.87), 0)}
    <rect x="${centres[i] - 108}" y="462" width="216" height="${height}" rx="8" fill="${FOIL[1]}" stroke="${FOIL[2]}" stroke-width="1.5"/>
    ${text(centres[i], 482 + drop, kind.toUpperCase(), { size: 10, mono: true, spacing: 2.5, fill: '#5a3d0a', anchor: 'middle' })}
    ${lines(centres[i], (name.length > 2 ? 503 : name.length > 1 ? 504 : 516) + drop, name, name.length > 2 ? 17 : 20, { size, weight: 800, fill: '#241800', anchor: 'middle', stretch: true })}`
  }).join('')
  const body = `
    <rect x="22" y="22" width="556" height="796" rx="7" fill="none" stroke="${FOIL[2]}" stroke-width="2.6"/>
    <rect x="30" y="30" width="540" height="780" rx="4" fill="none" stroke="${FOIL[2]}" stroke-opacity=".6"/>
    ${lines(300, 102, [several ? 'TUS INSIGNIAS' : 'TU INSIGNIA'], 38, { size: 36, weight: 800, fill: INKS[1], anchor: 'middle', stretch: true })}
    ${text(300, 132, `de ${diplomaName(ctx.data.person.full_name)}`, { size: 14, weight: 700, fill: FAINT, anchor: 'middle' })}
    <rect x="56" y="166" width="488" height="13" rx="6.5" fill="${FOIL[2]}"/>
    ${hung}
    <linearGradient id="cruzCard" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#0d3584"/><stop offset="1" stop-color="#1c52b8"/></linearGradient>
    <clipPath id="cruzCardClip"><rect x="56" y="606" width="488" height="112" rx="14"/></clipPath>
    <rect x="56" y="606" width="488" height="112" rx="14" fill="url(#cruzCard)"/>
    <g clip-path="url(#cruzCardClip)"><rect x="56" y="711" width="163" height="7" fill="#f6cd00"/><rect x="219" y="711" width="163" height="7" fill="#ffffff"/><rect x="382" y="711" width="162" height="7" fill="#72c3de"/></g>
    ${pieces(ctx).piece(createElement(CruzClaver, { size: MEDAL_SIZE.thumb }), 78, 580, 76, 128, 0)}
    ${text(176, 634, several ? 'DE DÓNDE VIENEN' : 'DE DÓNDE VIENE', { size: 11, mono: true, spacing: 2.5, fill: '#cfe0ff' })}
    ${lines(176, 665, ['CRUZ SAN PEDRO CLAVER'], 26, { size: 24, weight: 800, fill: '#ffffff', stretch: true })}
    <rect x="176" y="677" width="252" height="25" rx="12.5" fill="#ffffff"/>
    ${text(302, 694, 'Su historia, en la hoja siguiente', { size: 12, weight: 800, fill: '#0d3584', anchor: 'middle' })}`
  return page(ctx, { culture: 'general', plain: true, mrz: mrzOf(ctx.data.person.full_name, several ? 'PUJ<<INSIGNIAS' : `PUJ<<${careerKey(medals[0].career).toUpperCase()}<<INSIGNIA`) }, body, no, total, INKS[1])
}

/** The Cruz San Pedro Claver the insignias come from, explained once: the medal and what it means in the Javeriana community. */
function cruzPage(ctx: PageContext, no: number, total: number): string {
  const ink = INKS[1]
  const { rows, size, step } = paragraphRows(CRUZ_TEXT, 262)
  const body = `
    ${text(56, 82, 'DE DÓNDE VIENE TU INSIGNIA', { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(56, 124, ['CRUZ SAN PEDRO CLAVER'], 38, { size: 30, weight: 800, fill: ink, stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${pieces(ctx).piece(createElement(CruzClaver, { size: MEDAL_SIZE.pdf }), (PAGE_W - MEDAL_SIZE.pdf) / 2, 164, MEDAL_SIZE.pdf, 292, 0)}
    ${lines(56, 484, rows, step, { size, fill: INK })}`
  return page(ctx, { culture: 'general', mrz: mrzOf(ctx.data.person.full_name, 'PUJ<<CRUZ<<SAN<<PEDRO<<CLAVER') }, body, no, total, ink)
}

/** Who has no photo in the yearbook: a square in the colour of their group of careers (or of the generation), its drawing faint and the initials in relief. */
function careerTile(ctx: PageContext, i: number, career: string | null | undefined, initials: string, at: { x: number; y: number; w: number; h: number }, fallback: string): string {
  const id = `year${i}`
  const logo = groupLogoOf(career, CAREERS)
  const grouped = Boolean(logo.name || logo.key)
  const tile = grouped ? groupInk(career ?? '') : fallback
  const box = `x="${at.x}" y="${at.y}" width="${at.w}" height="${at.h}" rx="2"`
  const size = at.w * 0.42
  const letters = (d: number, fill: string) => text(at.x + at.w / 2 + d, at.y + at.h / 2 + size * 0.35 + d, initials, { size, weight: 800, fill, anchor: 'middle', stretch: true })
  const deep = mixHex(tile, '#000000', 0.45)
  // the drawing of the group in white; each tile numbers its own ids, or they would all borrow the first drawing
  const drawing = grouped && !logo.image && logo.key && GROUP_MEDAL_CAREER[logo.key] ? createElement(GroupSeal, { groupKey: logo.key, initial: logo.initial, size: 100, color: 'currentColor' }) : null
  const side = at.w * 1.05
  const mark = drawing
    ? `<g opacity=".3" clip-path="url(#${id}box)" style="color:#ffffff">${place(svgOf(ctx.render(drawing)), ++pieceNo, at.x + at.w * 0.17, at.y + at.h * 0.17, side, side)}</g>`
    : ''
  return `<linearGradient id="${id}tile" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${mixHex(tile, '#ffffff', 0.12)}"/><stop offset=".45" stop-color="${tile}"/><stop offset="1" stop-color="${mixHex(tile, '#000000', 0.38)}"/></linearGradient>
    <clipPath id="${id}box"><rect ${box}/></clipPath><rect ${box} fill="url(#${id}tile)"/>${mark}
    ${[0.075, 0.05, 0.025].map((d) => letters(size * d, deep)).join('')}${letters(0, '#ffffff')}`
}

/** One photo of the yearbook: a card, a little crooked, with the photo, a golden dash and the nickname; the reader's is gold. */
function yearCard(ctx: PageContext, i: number, person: Sitter, x: number, y: number, side: number, nameSize: number, tint: string): string {
  const w = side + 10
  const h = side + nameSize + 22
  const n = i + 1
  const tilt = n % 3 === 0 ? -0.8 : n % 2 === 0 ? 1.6 : -1.8
  const cx = x + w / 2
  const inner = { x: x + 5, y: y + 5, w: side, h: side } // square, as the photos are saved: nothing is cut
  const box = `x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" rx="2"`
  const href = person.photo_path ? ctx.assets.photos?.[person.photo_path] : null
  const initials = (person.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('') || '?').toUpperCase()
  const picture = href
    ? `<clipPath id="year${i}"><rect ${box}/></clipPath><image href="${href}" x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#year${i})"/>`
    : careerTile(ctx, i, person.career, initials, inner, tint)
  const name = person.me ? 'Tú' : callName(person)
  return `<g transform="rotate(${tilt} ${cx} ${y + h / 2})">
    <rect x="${x + 1}" y="${y + 5}" width="${w}" height="${h}" rx="5" fill="${INK}" opacity=".13"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${person.me ? 'url(#foil)' : '#ffffff'}" stroke="${person.me ? FOIL[0] : LINE}" stroke-opacity=".6"/>
    ${picture}
    <rect x="${cx - 10}" y="${inner.y + inner.h + 5}" width="20" height="2.4" rx="1.2" fill="${person.me ? '#1a1200' : FOIL[2]}"/>
    ${text(cx, y + h - 7, name.slice(0, Math.floor(w / (nameSize * 0.52))), { size: nameSize, weight: 800, fill: person.me ? '#1a1200' : mixHex(tint, INK, 0.4), anchor: 'middle', stretch: true })}
  </g>`
}

/** The colour the page of a generation takes from its own logo (the PDF cannot read the CSS variable the app uses). */
const LOGO_TONES: Record<string, string> = { textiles: '#1c4a5a', tono: '#263b44', ogs: '#263b44', funados: '#4a1a55', fantasmitas: '#9a6a12', champinones: '#b22c3c', peluches: '#1f4b7c', minichips: '#5a2d14', barbies: '#d6377c' }

/** The generation as the page of a yearbook, the same as on the screen: a band in the colour of its seal, the seal riding on its edge and
 * everybody's photo with their nickname. */
function generationPage(ctx: PageContext, no: number, total: number): string {
  const { person } = ctx.data
  const generation = person.generation?.trim()
  const sealed = sealedGenerationsOf(generation)
  const own = sealed[0]?.color ?? (sealed[0]?.logo ? LOGO_TONES[sealed[0].key] : undefined)
  const tint = own && /^#[0-9a-f]{6}$/i.test(own) ? own : INKS[sealed[0]?.ink ?? 1]
  const folk: Sitter[] = [{ full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, career: careerOfData(ctx.data), me: true }, ...generationMatesOf(ctx.data)]
  const shown = folk.slice(0, 20)
  // three to a row as on the phone; more people, smaller cards, so that all of them stay on the one page
  const grid = shown.length <= 9 ? { perRow: 3, side: 90, gap: 34, name: 16 } : shown.length <= 12 ? { perRow: 4, side: 92, gap: 18, name: 14 } : { perRow: 5, side: 58, gap: 26, name: 12 }
  const card = { w: grid.side + 10, h: grid.side + grid.name + 22 }
  const cards = shown
    .map((m, i) => {
      const row = Math.floor(i / grid.perRow)
      const inRow = Math.min(grid.perRow, shown.length - row * grid.perRow)
      const x = 300 - (inRow * card.w + (inRow - 1) * grid.gap) / 2 + (i % grid.perRow) * (card.w + grid.gap)
      return yearCard(ctx, i, m, x, 320 + row * (card.h + 8), grid.side, grid.name, tint)
    })
    .join('')
  const title = (generation || 'Por definir').toUpperCase()
  // a logo of its own fills its disc: a wide one makes the disc wider, one with a shape of its own sits in a round one
  const logo = sealed.length === 1 && !sealed[0].shape ? sealed[0].logo : undefined
  const oval = Boolean(logo) && !logo?.round
  const inRound = logo?.round ? { w: 176 * logo.round.fit, h: (176 * logo.round.fit) / logo.ratio, lift: 176 * (logo.round.lift ?? 0) } : null
  const disc = sealed.length > 1 ? `x="138" width="324"` : oval ? `x="188" width="224"` : `x="212" width="176"`
  const seals = sealed.length > 0
    ? oval
      ? pieces(ctx).piece(createElement(GenerationSeals, { generation: sealed[0].name, size: 200 }), 197, 132, 206, 162)
      : inRound
      ? pieces(ctx).piece(createElement(GenerationSeals, { generation: sealed[0].name, size: 200 }), 300 - inRound.w / 2, 213 - inRound.h / 2 - inRound.lift, inRound.w, inRound.h)
      : sealed.slice(0, 2).map((g, i) => pieces(ctx).piece(createElement(GenerationSeals, { generation: g.name, size: 100 }), sealed.length > 1 ? 162 + i * 142 : 223, sealed.length > 1 ? 145 : 136, sealed.length > 1 ? 134 : 154, sealed.length > 1 ? 134 : 154, 0, tint, PAPER)).join('')
    : generation
      ? pieces(ctx).piece(createElement(TextSeal, { center: generation, top: 'Generación', bottom: 'Inducción Javeriana', size: 154, tilt: 0 }), 223, 136, 154, 154, -3, tint, PAPER)
      : `<circle cx="300" cy="213" r="72" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="6 6"/>`
  const alone = folk.length === 1 && generation ? text(300, 500, 'Eres la primera persona de tu generación en la app', { size: 14, fill: MUTED, anchor: 'middle' }) : ''
  // how many they are, closing the photos; who does not fit on the one page is counted there too
  const more = folk.length - shown.length
  const count = generation && folk.length > 1 ? `${generationCount(generation, folk.length)}${more > 0 ? ` · aquí salen ${shown.length}` : ''}`.toUpperCase() : ''
  const body = `<defs>${foilDefs}<radialGradient id="band" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${mixHex(tint, '#000000', 0.34)}"/><stop offset="1" stop-color="${mixHex(tint, '#000000', 0.6)}"/></radialGradient></defs>
    <path d="M21 199V27q0-6 6-6h546q6 0 6 6v172z" fill="url(#band)"/>
    <rect x="21" y="199" width="558" height="4" fill="url(#foil)"/>
    ${text(300, 64, 'TU GENERACIÓN', { size: 12, mono: true, spacing: 3, fill: '#ffffff', anchor: 'middle' })}
    ${text(300, 110, title, { size: Math.min(44, Math.round(820 / Math.max(title.length, 1))), weight: 800, fill: '#ffffff', anchor: 'middle', stretch: true })}
    <rect ${disc} y="125" height="176" rx="88" fill="#ffffff" stroke="url(#foil)" stroke-width="4"/>
    ${seals}
    ${generation ? cards : ''}${alone}
    ${count ? `<path d="M56 746H${Math.round(292 - count.length * 4.4)}M${Math.round(308 + count.length * 4.4)} 746H544" stroke="${FOIL[2]}" stroke-opacity=".7"/>${text(300, 750, count, { size: 11, mono: true, spacing: 2, fill: FAINT, anchor: 'middle' })}` : ''}`
  return page(ctx, { culture: 'general', bare: true, mrz: mrzOf(person.full_name, `PUJ<<GENERACION<<${mrzText(generation ?? '', 10)}`) }, body, no, total, tint)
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

// The inks of the committee stamps on the paper of the PDF: the colour of the committee; who coordinated it gets a golden medal.
const STAMP_PDF: StampPalette = {
  ink: (c) => committeeInk(c.key, c.ink, c.color),
  medal: { foil: ['#a47c28', '#f7de8f', '#b98b30', '#f4d575'], face: '#fffaf0', ink: '#6e4a00', deep: '#3d2800' },
  gold: '#8a6008', paper: PAPER, faint: FAINT, line: LINE,
}

/** The logo of each committee as it was embedded for this PDF. */
const stampArtIn = (ctx: PageContext) => (c: Committee) => {
  const href = ctx.assets.stampArt?.[c.key]
  return href ? { href, kind: c.logoPath ? ('picture' as const) : ('logo' as const) } : null
}

/** «Tus comités»: the collection of stamps, the same drawing as the sheet of the screen. */
function stampsPage(ctx: PageContext, sheet: StampSheet, index: number, count: number, no: number, total: number): string {
  const { person } = ctx.data
  const career = person.career?.trim() || ctx.data.records[0]?.career || ''
  const { piece } = pieces(ctx)
  const art = stampArtIn(ctx)
  const body = `
    ${text(300, 82, `TU COLECCIÓN${count > 1 ? ` · ${index + 1} DE ${count}` : ''}`, { size: 12, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' })}
    ${text(300, 124, 'Tus comités', { size: 40, weight: 800, fill: INKS[1], anchor: 'middle', stretch: true })}
    <path d="M56 148H544" stroke="${LINE}" stroke-dasharray="3 4"/>
    ${piece(createElement(CommitteeStamps, { sheet, palette: STAMP_PDF, art }), 82, 158, 436, 594)}`
  return page(ctx, { culture: 'general', mrz: mrzOf(person.full_name, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`) }, body, no, total, INKS[1])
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
    symbol: subthemeSymbolFile(record.term.theme, culture.key),
    ink: INKS[culture.ink],
    mrz: mrzOf(ctx.data.person.full_name, `${mrzText(record.term.name, 8).replace(/<+$/, '')}<<${mrzText(themeOf(record.term.theme).name, 10).replace(/<+$/, '')}`),
  }
}

/** The cover of an induction: its number and its theme (the same for everybody who took part). */
function induction(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const theme = themeOf(record.term.theme)
  const l = { ...look(ctx, record), culture: 'general', enamel: NAVY, symbol: null } // the theme as a whole: navy and gold, none of the person's subtheme
  const { piece } = pieces(ctx)
  const medallion = isMythology(theme) ? createElement(MythologySeal, { size: 250 }) : createElement(CultureEmblem, { culture: 'general', size: 200 })
  const body = `
    ${text(300, 140, 'INDUCCIÓN', { size: 14, mono: true, spacing: 9, fill: ON_NIGHT, anchor: 'middle' })}
    ${text(300, 242, record.term.name, { size: 104, weight: 800, fill: 'url(#foil)', stretch: true, anchor: 'middle' })}
    <path d="M190 276H278M322 276H410" stroke="${GOLD}" stroke-width="1.2"/><path d="M300 268l2.6 5.2 5.8.8-4.2 4 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4 5.8-.8z" fill="${GOLD}"/>
    ${piece(medallion, 170, 306, 260, 260, 0, GOLD, NAVY[1])}
    ${text(300, 604, 'TEMÁTICA', { size: 13, mono: true, spacing: 7, fill: ON_NIGHT, anchor: 'middle' })}
    ${lines(300, 658, wrap(theme.name.toUpperCase(), 14).slice(0, 2), 50, { size: 48, weight: 800, fill: 'url(#foil)', anchor: 'middle', stretch: true })}
    <path d="M120 724H480" stroke="${GOLD}" stroke-opacity=".55" stroke-dasharray="3 4"/>
    ${text(300, 744, PASSPORT_COVER_ROLE[record.role].toUpperCase(), { size: 10.5, mono: true, spacing: 2, fill: ON_NIGHT, anchor: 'middle' })}`
  return page(ctx, l, body, no, total, GOLD)
}

/** The subtheme (culture) they got, with the group of their career. With a medal of its own: navy and gold like the medal, everything on a
 * banner in the colour of the subtheme, and the career on a plate (its logo and its name in one line). */
function subthemePage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const culture = cultureOf(record.term.theme, record.culture)
  const base = look(ctx, record)
  const medal = Boolean(base.symbol)
  const l = medal ? { ...base, enamel: NAVY, bare: true } : base
  const { piece } = pieces(ctx)
  const group = readerOf(ctx.data, record).group ?? record.career
  const kicker = `TU SUBTEMÁTICA · ${record.term.name}`.toUpperCase()
  const seal = (x: number, y: number, size: number, tilt: number) => piece(createElement(SubthemeSeal, { culture: culture.key, theme: record.term.theme, top: `Cultura ${culture.name}`, bottom: `Te tocó · ${record.term.name}`, size, tilt: 0 }), x, y, size, size, tilt, l.ink, PAPER)
  if (!medal) {
    const body = `
    ${piece(createElement(CultureEmblem, { culture: culture.key, size: 64 }), 52, 62, 70, 70, 0, l.ink)}
    ${text(136, 82, kicker, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(136, 120, wrap(culture.name, 20).slice(0, 2), 38, { size: 38, weight: 800, fill: l.ink, stretch: true })}
    ${rule(l, 148)}
    ${seal(150, 208, 300, -3)}
    ${groupLogoPiece(ctx, record.career, 228, 550, 144)}
    ${lines(300, 728, wrap(group, 24).slice(0, 1), 32, { size: 30, weight: 800, fill: l.ink, anchor: 'middle', stretch: true })}`
    return page(ctx, l, body, no, total, l.ink)
  }
  const [light, deep] = ENAMEL[culture.key]
  // the plate is as wide as the name needs: a long one goes on two smaller lines
  const names = wrap(group.toUpperCase(), 15).slice(0, 2)
  const size = names.length > 1 ? 21 : 28
  const width = 88 + Math.max(...names.map((n) => n.length)) * (size * 0.62 + 2)
  const x = Math.round(300 - (width + 14) / 2)
  const body = `
    <defs><radialGradient id="banner" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs>
    <path d="M66 20H534V748L300 692L66 748Z" fill="url(#foil)"/>
    <path d="M70 20H530V742L300 687L70 742Z" fill="url(#banner)"/>
    ${text(300, 96, kicker, { size: 12, mono: true, spacing: 4, fill: ON_NIGHT, anchor: 'middle' })}
    ${text(300, 150, culture.name.toUpperCase(), { size: 48, weight: 800, fill: 'url(#foil)', anchor: 'middle', stretch: true })}
    <path d="M110 176H490" stroke="${GOLD}" stroke-opacity=".5"/>
    ${seal(160, 214, 280, 0)}
    <rect x="${x - 10}" y="544" width="${Math.round(width + 34)}" height="92" rx="46" fill="#000000" fill-opacity=".3" stroke="${GOLD}" stroke-width="1.6"/>
    <rect x="${x - 5}" y="549" width="${Math.round(width + 24)}" height="82" rx="41" fill="none" stroke="${GOLD}" stroke-opacity=".35"/>
    ${groupLogoPiece(ctx, record.career, x, 554, 72, GOLD)}
    ${lines(x + 88, names.length > 1 ? 585 : 600, names, size + 4, { size, weight: 800, fill: 'url(#foil)', stretch: true, spacing: 2 })}`
  return page(ctx, l, body, no, total, l.ink)
}

/** A passenger of the golden pass: the square photo, the nickname and the career; the reader has a dark frame. */
function passengerCard(ctx: PageContext, i: number, person: Sitter & { career?: string | null }, x: number, y: number, w: number, small: boolean): string {
  const side = small ? 60 : w - 30
  const px = x + (w - side) / 2
  const py = y + (small ? 6 : 8)
  const cx = x + w / 2
  const href = person.me && ctx.assets.photo ? ctx.assets.photo : person.photo_path ? ctx.assets.photos?.[person.photo_path] : null
  const initials = (person.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('') || '?').toUpperCase()
  const box = `x="${px}" y="${py}" width="${side}" height="${side}" rx="8"`
  const picture = href
    ? `<clipPath id="seat${i}"><rect ${box}/></clipPath><image href="${href}" x="${px}" y="${py}" width="${side}" height="${side}" preserveAspectRatio="xMidYMid slice" clip-path="url(#seat${i})"/>`
    : `<rect ${box} fill="#f1e2b0"/>${text(cx, py + side / 2 + side * 0.13, initials, { size: side * 0.36, weight: 800, fill: PASS_SOFT, anchor: 'middle', stretch: true })}`
  const nameSize = small ? 13 : 17
  const name = (person.me ? 'Tú' : callName(person)).toUpperCase().slice(0, Math.floor(w / (nameSize * 0.56)))
  const career = person.career ? shortCareer(person.career) : ''
  const under = small
    ? text(cx, py + side + 17, name, { size: nameSize, weight: 800, fill: PASS_INK, anchor: 'middle', stretch: true })
    : `${text(cx, py + side + 22, name, { size: nameSize, weight: 800, fill: PASS_INK, anchor: 'middle', stretch: true })}${career ? text(cx, py + side + 40, career.slice(0, 20), { size: 11.5, fill: PASS_SOFT, anchor: 'middle' }) : ''}`
  return `<rect x="${x}" y="${y}" width="${w}" height="${small ? 96 : side + 54}" rx="12" fill="#fffaea"${person.me ? ` stroke="${PASS_INK}" stroke-width="3"` : ''}/>${picture}${under}`
}

/** The golden boarding pass of the group (runner) or the base (inductor), the same as on the screen: its photo, whole, and who goes on board. */
function boardingPass(ctx: PageContext, record: MemberRecord, name: string, path: string | null): string {
  const { person } = ctx.data
  const me = { full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, career: person.career?.trim() || record.career, me: true }
  const mates = matesOf(ctx.data, record)
  const passengers = [me, ...mates].slice(0, 8)
  const many = passengers.length > 3
  const w = many ? 108 : 146
  const gap = many ? 10 : 12
  const perRow = many ? 4 : 3
  // the photos of the groups and bases are square, so its frame is too: as big as what goes on board leaves room for
  const cardsHigh = many ? Math.ceil(passengers.length / perRow) * 106 - 10 : w + 24
  const side = Math.min(320, 456 - cardsHigh)
  const top = 128
  const route = top + side + 48
  const cut = route + 52
  const label = cut + 24
  const cards = passengers
    .map((m, i) => {
      const row = Math.floor(i / perRow)
      const inRow = Math.min(perRow, passengers.length - row * perRow)
      return passengerCard(ctx, i, m, 300 - (inRow * w + (inRow - 1) * gap) / 2 + (i % perRow) * (w + gap), label + 10 + row * 106, w, many)
    })
    .join('')
  const href = path ? ctx.assets.photos?.[path] : null
  // the frame takes the shape of the picture, inside the square: the whole photo, with no band around it
  const ratio = (href && path && ctx.assets.ratios?.[path]) || 1
  const wide = Math.round(side * Math.min(1, ratio))
  const tall = Math.round(side / Math.max(1, ratio))
  const [x, y] = [300 - wide / 2, top + (side - tall) / 2]
  const window = `x="${x}" y="${y}" width="${wide}" height="${tall}"`
  const photo = href
    ? `<clipPath id="passPhoto"><rect ${window} rx="12"/></clipPath><image href="${href}" ${window} preserveAspectRatio="xMidYMid meet" clip-path="url(#passPhoto)"/>`
    : `<rect ${window} rx="12" fill="#fffaea"/>${text(300, top + side / 2 + 30, airportCode(name), { size: 90, weight: 800, fill: PASS_SOFT, anchor: 'middle', stretch: true })}`
  const dashes = (x1: number, x2: number, y: number) => `<path d="M${x1} ${y}H${x2}" stroke="${PASS_INK}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="7 6"/>`
  const rings = (cx: number, cy: number) => Array.from({ length: 34 }, (_, i) => `<circle cx="${cx}" cy="${cy}" r="${10 + i * 9}"/>`).join('')
  const title = name.toUpperCase()
  const role = record.role
  return `<linearGradient id="passGold" x1="0" y1="0" x2="1" y2=".7">${['#c59e3b', '#f9e39a', '#d6ac4c', '#fdf0bd', '#c9a040', '#f3d479'].map((c, i) => `<stop offset="${[0, 0.22, 0.4, 0.55, 0.74, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
    <rect x="56" y="66" width="488" height="684" rx="22" fill="url(#passGold)" stroke="#5c4306" stroke-opacity=".5"/>
    <clipPath id="passShape"><rect x="56" y="66" width="488" height="684" rx="22"/></clipPath>
    <g clip-path="url(#passShape)" fill="none" stroke="#5c4306" stroke-opacity=".12">${rings(544, 66)}${rings(56, 750)}</g>
    <path d="M62 118V89Q62 72 79 72H521Q538 72 538 89V118Z" fill="#1a1405"/>
    <path transform="translate(90 95)" d="M0 -8L2.4 -2.6L8 -2L3.8 1.8L5 7.4L0 4.4L-5 7.4L-3.8 1.8L-8 -2L-2.4 -2.6Z" fill="${GOLD}"/>
    ${text(106, 100, 'PASE DORADO', { size: 13, mono: true, weight: 800, spacing: 2, fill: GOLD })}
    ${text(518, 100, `INDUCCIÓN ${record.term.name}`, { size: 13, mono: true, weight: 800, spacing: 2, fill: GOLD, anchor: 'end' })}
    <rect x="${x - 3}" y="${y - 3}" width="${wide + 6}" height="${tall + 6}" rx="15" fill="#fffaea"/>
    ${photo}
    ${text(78, route, 'PUJ', { size: 50, weight: 800, fill: PASS_INK, stretch: true })}
    ${text(522, route, airportCode(name), { size: 50, weight: 800, fill: PASS_INK, anchor: 'end', stretch: true })}
    ${dashes(196, 270, route - 18)}${dashes(330, 404, route - 18)}
    <path transform="translate(300 ${route - 18}) rotate(90) scale(1.35) translate(-12 -12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="${PASS_INK}"/>
    ${text(300, route + 34, title, { size: Math.min(31, Math.floor(440 / (title.length * 0.54))), weight: 800, fill: PASS_INK, anchor: 'middle', stretch: true })}
    ${dashes(56, 544, cut)}
    <circle cx="56" cy="${cut}" r="13" fill="${PAPER}"/><circle cx="544" cy="${cut}" r="13" fill="${PAPER}"/>
    ${text(78, label, role === 'base' ? 'TRIPULACIÓN' : 'PASAJEROS', { size: 11, mono: true, weight: 800, spacing: 2.4, fill: PASS_INK })}
    ${cards}
    ${barcode(`${record.id}${name}`, 78, 722, 444, 18, PASS_INK)}`
}

/** The group a runner runs with or the base an inductor staffs, as a golden boarding pass; a sheet of its own while there is none yet, or for who coordinates. */
function teamPage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const l = look(ctx, record)
  const c = contextOf(ctx.data, record)
  const { piece } = pieces(ctx)
  const role = record.role
  const photo = photoSealOf(record, c)
  if (photo) return page(ctx, l, boardingPass(ctx, record, photo.bottom, photo.path), no, total, l.ink)
  const kicker = role === 'runner' ? 'TU GRUPO' : role === 'base' ? 'TU BASE' : 'TU CARRERA'
  const name = (role === 'coordinator' ? c?.event_name : null) ?? (role === 'runner' ? 'Sin grupo todavía' : role === 'base' ? 'Sin base todavía' : 'Sin Carrera todavía')
  const seal = role === 'coordinator' && c?.event_name
    ? piece(createElement(CultureSeal, { culture: cultureOf(record.term.theme, record.culture).key, theme: record.term.theme, top: 'Carrera coordinada', bottom: c.event_name, size: 230, tilt: 0 }), 185, 176, 230, 230, -3, l.ink, PAPER)
    : `<circle cx="300" cy="290" r="100" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="6 6"/>`
  const note = role === 'coordinator' ? 'Tú coordinas: esta Carrera queda en tu historia de la inducción.' : `Cuando el coordi te asigne ${role === 'base' ? 'una base' : 'un grupo'}, aquí estará tu pase dorado con tus compañeros.`
  const body = `
    ${text(56, 82, `${kicker} · ${record.term.name}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${lines(56, 124, wrap(name, 22).slice(0, 2), 40, { size: 40, weight: 800, fill: l.ink, stretch: true })}
    ${rule(l, 148)}
    ${seal}
    ${lines(300, 480, wrap(note, 46), 20, { size: 14, fill: MUTED, anchor: 'middle' })}`
  return page(ctx, l, body, no, total, l.ink)
}

/** The colour of a committee deepened until white letters read on it (a light one the coordi chose, too). */
function deepOf(hex: string): string {
  const light = (h: string) => [1, 3, 5].reduce((sum, i, n) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return sum + [0.2126, 0.7152, 0.0722][n] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) }, 0)
  let out = /^#[0-9a-f]{6}$/i.test(hex) ? hex : INKS[1]
  while (light(out) > 0.13) out = mixHex(out, '#000000', 0.08)
  return out
}

/** One instant photo of the team: the picture square, the name under it; who coordinates has a golden frame and a crown. */
function teamCard(ctx: PageContext, i: number, person: Sitter, x: number, y: number, side: number, lead: boolean, tint: string): string {
  const pad = Math.max(3, Math.round(side * 0.08))
  const nameSize = Math.max(10, Math.round(side * 0.15))
  const w = side + pad * 2
  const h = side + nameSize + pad * 2 + 8
  const tilt = [-4, 3, -2][i % 3]
  const cx = x + w / 2
  const gold = person.is_lead || (lead && person.me)
  const href = person.me && ctx.assets.photo ? ctx.assets.photo : person.photo_path ? ctx.assets.photos?.[person.photo_path] : null
  const initials = (person.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('') || '?').toUpperCase()
  const box = `x="${x + pad}" y="${y + pad}" width="${side}" height="${side}" rx="2"`
  const picture = href
    ? `<clipPath id="team${i}"><rect ${box}/></clipPath><image href="${href}" x="${x + pad}" y="${y + pad}" width="${side}" height="${side}" preserveAspectRatio="xMidYMid slice" clip-path="url(#team${i})"/>`
    : `<rect ${box} fill="#ffffff"/><rect ${box} fill="${tint}" fill-opacity=".13"/>${text(cx, y + pad + side / 2 + side * 0.13, initials, { size: side * 0.36, weight: 800, fill: tint, anchor: 'middle', stretch: true })}`
  const name = person.me ? 'Tú' : callName(person)
  const crown = person.is_lead
    ? `<g transform="translate(${cx} ${y + 2})"><circle r="9" fill="#f4d575" stroke="#fffdf7" stroke-width="2"/><path d="M-5 3.5L-6 -3.5L-2.5 -.5L0 -5L2.5 -.5L6 -3.5L5 3.5Z" fill="#1a1200"/></g>`
    : ''
  return `<g transform="rotate(${tilt} ${cx} ${y + h / 2})">
    <rect x="${x + 2}" y="${y + 6}" width="${w}" height="${h}" rx="4" fill="#000000" opacity=".3"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fffdf7"${gold ? ` stroke="${FOIL[3]}" stroke-width="3"` : ''}/>
    ${picture}${crown}
    ${text(cx, y + h - pad - 1, name.slice(0, Math.max(4, Math.floor(w / (nameSize * 0.52)))), { size: nameSize, weight: 800, fill: person.me ? tint : INK, anchor: 'middle', stretch: true })}
  </g>`
}

/** The team as big as the room under the name lets it be. */
function teamPhotos(ctx: PageContext, people: Sitter[], lead: boolean, tint: string): string {
  const top = 436
  const room = 318
  const gap = 12
  let best = { perRow: 3, side: 0 }
  for (let perRow = 2; perRow <= 9; perRow++) {
    const rows = Math.ceil(people.length / perRow)
    const side = Math.min(112, Math.floor(488 / perRow) - 26, Math.floor((room / rows - gap) * 0.76) - 6)
    if (side > best.side) best = { perRow, side }
  }
  const side = Math.max(34, best.side)
  const pad = Math.max(3, Math.round(side * 0.08))
  const w = side + pad * 2
  const h = side + Math.max(10, Math.round(side * 0.15)) + pad * 2 + 8
  const rows = Math.ceil(people.length / best.perRow)
  const y0 = top + Math.max(0, (room - rows * (h + gap)) / 2)
  return people
    .map((person, i) => {
      const row = Math.floor(i / best.perRow)
      const inRow = Math.min(best.perRow, people.length - row * best.perRow)
      const x = 300 - (inRow * w + (inRow - 1) * gap) / 2 + (i % best.perRow) * (w + gap)
      return teamCard(ctx, i, person, x, y0 + row * (h + gap), side, lead, tint)
    })
    .join('')
}

/** The sheet that reveals the committee of an induction: all of it in the colour of the committee, black and gold for who coordinated it. */
function committeePage(ctx: PageContext, record: MemberRecord, which: { key: string; lead: boolean }, no: number, total: number): string {
  const committee = committeeOf(which.key)
  const { person } = ctx.data
  const lead = which.lead
  const deep = deepOf(committee ? committeeInk(committee.key, committee.ink, committee.color) : INKS[1])
  const accent = lead ? FOIL[3] : '#ffe9c2'
  const crew = committeeMatesOf(ctx.data, record, which.key)
  const me: Sitter = { full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, is_lead: lead, me: true }
  const leads = crew.filter((m) => m.is_lead)
  const others = crew.filter((m) => !m.is_lead)
  const team = (lead ? [me, ...leads, ...others] : [...leads, me, ...others]).slice(0, 36)
  const current = record.term.is_current
  const kicker = lead ? `${current ? 'Coordinas' : 'Coordinaste'} en ${record.term.name}` : `En ${record.term.name} ${current ? 'eres' : 'fuiste'} de`
  const name = (committee?.name ?? 'Tu comité').toUpperCase()
  const body = `
    ${text(300, 74, kicker.toUpperCase(), { size: 13, mono: true, spacing: 3.4, fill: accent, anchor: 'middle' })}
    <circle cx="300" cy="190" r="96" fill="${lead ? '#0b0a07' : '#ffffff'}"/>
    ${committee ? logoImage(ctx, committee.key, lead, 206, 96, 188) : ''}
    <circle cx="300" cy="190" r="96" fill="none" stroke="${accent}" stroke-width="3.4"/>
    ${text(300, 356, name, { size: Math.min(62, Math.round(900 / Math.max(name.length, 1))), weight: 800, fill: lead ? FOIL[3] : '#ffffff', anchor: 'middle', stretch: true })}
    ${committee?.tagline ? text(300, 388, committee.tagline, { size: 17, italic: true, fill: accent, anchor: 'middle' }) : ''}
    ${teamPhotos(ctx, team, lead, lead ? '#7e5806' : deep)}`
  const l = look(ctx, record)
  const enamel: [string, string] = lead ? ['#342910', '#0b0a07'] : [deep, mixHex(deep, '#000000', 0.45)]
  return page(ctx, { culture: 'general', mrz: l.mrz, enamel, bare: true }, body, no, total, accent)
}

// how many rows fit on a sheet of a letter: the first one carries the title, and the last one the signature
const LETTER_ROWS = { first: { plain: 25, signed: 17 }, next: { plain: 28, signed: 20 } }

/** The rows of a letter shared out in the sheets it needs: nothing is cut, and the signature never goes alone. */
export function letterSheets<T>(rows: T[], blank: (row: T) => boolean = (row) => !row): T[][] {
  const sheets: T[][] = []
  let rest = rows
  for (;;) {
    const room = sheets.length ? LETTER_ROWS.next : LETTER_ROWS.first
    if (rest.length <= room.signed) return [...sheets, rest]
    const take = Math.min(room.plain, Math.max(rest.length - 3, 1))
    sheets.push(rest.slice(0, take))
    rest = rest.slice(take)
    while (rest.length > 1 && blank(rest[0])) rest = rest.slice(1) // a new sheet does not start with an empty line
  }
}

const LETTER_WIDTH = 488 // from margin to margin of the sheet of a letter
const measureOf = (ctx: PageContext) => ctx.assets.measure ?? roughMeasure
const sheetsOf = (ctx: PageContext, message: string) => letterSheets(richRows(message.trim(), LETTER_WIDTH, measureOf(ctx)), (row) => !row.words.length)
const letterSheetsOf = (ctx: PageContext, { kind, author, word }: Letter) => sheetsOf(ctx, word ? word.message : emptyLetter(kind, author))
const letterText = (ctx: PageContext, rows: Row[], y: number, fill: string, italic = false) =>
  rows.map((row, i) => richRowSvg(row, 56, y + i * 21, LETTER_WIDTH, measureOf(ctx), fill, italic)).join('')

/** One letter of the induction: what was written to this person, signed by its author, on as many sheets as it takes. */
function letterPages(ctx: PageContext, record: MemberRecord, letter: Letter, no: number, total: number): string[] {
  const l = look(ctx, record)
  const { kind, committee, title, group, word } = letter
  const signature = word ? signatureOf(word) : null
  const signer = word ? signedName(word) : null
  const names = signer ? wrap(signer, kind === 'coordis' ? 40 : 34).slice(0, 3) : [] // all the coordis sign with several lines
  const signed = word
    ? `${signature ? text(420, 640, signature, { size: Math.min(44, Math.round(520 / Math.max(signature.length, 1))), weight: 400, anchor: 'middle', script: true }) : ''}
    <path d="M300 660H540" stroke="${LINE}"/>
    ${text(420, 680, signOff(kind, committee, group), { size: 11, fill: MUTED, anchor: 'middle' })}
    ${lines(420, 700, names, 17, { size: names.length > 1 ? 13 : 15, weight: 800, anchor: 'middle' })}`
    : ''
  const sheets = letterSheetsOf(ctx, letter)
  return sheets.map((rows, i) => {
    const count = sheets.length > 1 ? ` · HOJA ${i + 1} DE ${sheets.length}` : ''
    const head = i === 0
      ? `${lines(56, 124, wrap(title, 24).slice(0, 2), 34, { size: 32, weight: 800, fill: l.ink, stretch: true })}
    ${rule(l, 176)}`
      : rule(l, 108)
    const body = `
    ${text(56, 82, `CARTA · ${record.term.name}${count}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${head}
    ${letterText(ctx, rows, i === 0 ? 214 : 146, word ? INK : FAINT, !word)}
    ${i === sheets.length - 1 ? signed : ''}`
    return page(ctx, l, body, no + i, total, l.ink)
  })
}

// the part of the page where the stamps fall
const VISA_AREA = { x: 56, y: 112, w: 488, h: 620 }

function visaPageSvg(ctx: PageContext, record: MemberRecord, index: number, slots: VisaSlot[], no: number, total: number): string {
  const l = look(ctx, record)
  const { piece } = pieces(ctx)
  const side = Math.round(Math.min(STAMP_OF_WIDTH * VISA_AREA.w, STAMP_OF_HEIGHT * VISA_AREA.h))
  const spot = (i: number) => {
    const at = spotOf(i)
    return { x: Math.round(VISA_AREA.x + at.x * VISA_AREA.w - side / 2), y: Math.round(VISA_AREA.y + at.y * VISA_AREA.h - side / 2) }
  }
  // straight on the paper, each where the booklet of the screen puts it and with its own tilt
  const stamps = slots.map((slot, i) => {
    const { x, y } = spot(i)
    if (slot.kind === 'stamp') {
      const s = slot.stamp
      const seed = s.base_key ?? s.base_name ?? ''
      const stamp = piece(createElement(Stamp, { seed, name: s.base_name ?? '', round: s.round_number, time: stampTime(s.stamped_at), state: 'done', size: side, straight: true }), x, y, side, side, stampLook(seed).tilt, sealInkVar(seed))
      return `<g style="--stamp-ink:${sealInkVar(seed)}">${stamp}</g>`
    }
    const seal = slot.kind === 'entry'
      ? createElement(EntryMedal, { culture: slot.culture, theme: slot.theme, term: slot.term, size: side, tilt: 0 })
      : createElement(CultureSeal, { culture: slot.culture, theme: slot.theme, top: 'Carrera coordinada', bottom: slot.event, size: side, tilt: 0 })
    return piece(seal, x, y, side, side, i % 2 ? 4 : -5, l.ink, PAPER)
  })
  if (slots.length < PER_PAGE_PDF) {
    const { x, y } = spot(slots.length)
    stamps.push(`<circle cx="${x + side / 2}" cy="${y + side / 2}" r="${Math.round(side * 0.36)}" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-dasharray="5 6" opacity=".55"/>`)
  }
  const earned = visaSlotsOf(record, ctx.data.stamps, ctx.data.records).filter((s) => s.kind !== 'entry').length
  const word = STAMP_WORD[record.role]
  return page(ctx, l, `${text(56, 96, `VISADOS · ${record.term.name} · PÁGINA ${index + 1}`, { size: 11, mono: true, spacing: 2.4, fill: FAINT })}${text(544, 96, `${earned} ${earned === 1 ? word.one : word.many}`.toUpperCase(), { size: 10, mono: true, spacing: 1.6, fill: l.ink, anchor: 'end' })}<g style="color:${l.ink}">${stamps.join('')}</g>${index === 0 && earned === 0 ? text(300, 744, 'Las páginas en blanco se llenan con el tiempo.', { size: 12, italic: true, fill: MUTED, anchor: 'middle' }) : ''}`, no, total, l.ink)
}

/** The closing page: the arrival (the medal or the podium, and the route through the bases), the seal of the neos and the signature. */
function closingPage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const l = look(ctx, record)
  const { piece } = pieces(ctx)
  const { person } = ctx.data
  const arrival = arrivalOf(ctx.data.results, record.id, record.term.is_current)
  const result = arrival.state === 'announced' ? arrival.result : null
  const matches = result?.matches ?? []
  const place = result?.place ?? null
  const stops: RouteStop[] = matches.length ? matches : arrival.state === 'pending' ? walkedStops(ctx.data.stamps, record.id) : []
  const title = arrival.state === 'announced' ? 'Llegada a destino' : arrival.state === 'pending' ? 'Sigue la aventura' : 'Hasta la próxima'
  const service = serviceOf(record.role, arrival, ctx.data.stamps, record.id, ctx.data.context?.find((c) => c.record_id === record.id)?.base_name, record.term.name)
  const podium = result && !place ? podiumSteps(result.podium) : []
  const strip = record.role === 'base' && !!service
  const medal = (y: number, w: number) => piece(createElement(ArrivalMedal, { place, teams: result?.teams, size: w, face: service?.face }), 300 - w / 2, y, w, (w * 236) / 200)
  const METAL = { 1: FOIL, 2: SILVER, 3: BRONZE } as Record<number, string[]>
  const metalDefs = `<defs>${[1, 2, 3].map((n) => `<linearGradient id="step-${n}" x1="0" y1="0" x2="1" y2=".4">${[2, 1, 3, 1, 2].map((tone, i) => `<stop offset="${[0, 0.32, 0.56, 0.76, 1][i]}" stop-color="${METAL[n][tone]}"/>`).join('')}</linearGradient>`).join('')}</defs>`
  // the steps of the podium: tall, first in the middle; or a strip, from first to third
  const step = (floor: number, heights: number[]) => (p: { place: number; teams: string[] }) => {
    const x = p.place === 1 ? 220 : p.place === 2 ? 56 : 384
    const h = heights[p.place - 1] ?? heights[2]
    const names = p.teams.flatMap((team) => wrap(team, 18).slice(0, 2))
    return `<rect x="${x}" y="${floor - h}" width="160" height="${h}" rx="10" fill="url(#step-${p.place})"/>${text(x + 80, floor - h + 42, `${p.place}.º`, { size: 34, weight: 800, fill: '#3a2a02', anchor: 'middle', stretch: true })}${lines(x + 80, floor - h + 70, names.slice(0, 4), 18, { size: 14, weight: 800, anchor: 'middle', fill: '#3a2a02' })}`
  }
  const chip = (y: number) => (p: { place: number; teams: string[] }, i: number) => {
    const w = (488 - (podium.length - 1) * 8) / podium.length
    const x = 56 + i * (w + 8)
    const names = p.teams.flatMap((team) => wrap(team, 18).slice(0, 2)).slice(0, 3)
    return `<rect x="${x}" y="${y}" width="${w}" height="80" rx="10" fill="url(#step-${p.place})"/>${text(x + w / 2, y + 25, `${p.place}.º`, { size: 21, weight: 800, fill: '#3a2a02', anchor: 'middle', stretch: true })}${lines(x + w / 2, y + 44, names, 15, { size: 13, weight: 800, anchor: 'middle', fill: '#3a2a02' })}`
  }
  // with a long route the medal is smaller, so the three rows of bases keep their size
  const medalWidth = stops.length > 8 ? 136 : stops.length || service ? 166 : 250
  const medalTop = stops.length || service ? 162 : 190
  const under = medalTop + (medalWidth * 236) / 200
  const top = arrival.state === 'none'
    ? piece(createElement(TextSeal, { center: record.term.name, top: 'Inducción completada', bottom: 'Pontificia Universidad Javeriana', size: 220, tilt: 0 }), 190, 200, 220, 220, -4, l.ink, PAPER)
    : !service && podium.length
      ? podium.map(step(470, [230, 180, 140])).join('')
      : medal(medalTop, medalWidth)
  // what a base or the coordi did: their title, the rounds of the base and the podium once it is announced
  const served = () => {
    if (!service) return ''
    const rounds = service.rounds
    const gap = Math.min(44, 488 / Math.max(rounds.length, 1))
    const dots = rounds.map((round, i) => {
      const x = 300 + (i - (rounds.length - 1) / 2) * gap
      return `<circle cx="${x}" cy="${under + 84}" r="${Math.min(16, gap / 2 - 3)}" fill="#fdf6df" stroke="${FOIL[2]}" stroke-width="2"/>${text(x, under + 89, String(round), { size: 14, weight: 800, anchor: 'middle' })}`
    })
    const label = (y: number, words: string) => text(300, y, words, { size: 11, mono: true, spacing: 2.4, fill: FAINT, anchor: 'middle' })
    return `${text(300, under + 30, service.title.toUpperCase(), { size: 22, weight: 800, fill: l.ink, anchor: 'middle', stretch: true })}${rounds.length ? `${label(under + 56, rounds.length === 1 ? 'TU RONDA' : `TUS ${rounds.length} RONDAS`)}${dots.join('')}` : ''}${!podium.length ? '' : strip ? `${label(494, 'PODIO DE LA CARRERA')}${podium.map(chip(506)).join('')}` : podium.map(step(596, [180, 144, 116])).join('')}`
  }
  const pending = arrival.state === 'pending'
  const routeTop = under + (place ? 66 : 34)
  const route = () => {
    const natural = (420 * routeLayout(stops.length).height) / ROUTE_WIDTH
    return `${text(300, routeTop - 10, 'TU RECORRIDO', { size: 11, mono: true, spacing: 2.4, fill: FAINT, anchor: 'middle' })}${piece(createElement(ArrivalRoute, { stops, width: 420 }), 90, routeTop, 420, Math.min(natural, (pending ? 564 : 590) - routeTop))}`
  }
  const tally = matches.length ? tallyText(matches) : ''
  // the same gold plate as on the screen, while the results are a secret
  const waiting = () =>
    `<rect x="150" y="570" width="300" height="46" rx="11" fill="#031538" stroke="${FOIL[2]}" stroke-width="2"/><circle cx="178" cy="593" r="16" fill="${FOIL[1]}"/>${piece(createElement(Hourglass, { size: 18 }), 169, 584, 18, 18, 0, '#3a2a02')}${text(320, 591, 'RESULTADOS POR ANUNCIAR', { size: 14, weight: 800, fill: FOIL[1], anchor: 'middle', spacing: 0.6 })}${text(320, 607, 'Se revelan al cerrar la Carrera', { size: 10.5, fill: '#c7cbdd', anchor: 'middle' })}`
  const name = callName(person)
  const body = `
    ${text(56, 82, `CIERRE · ${record.term.name}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${text(56, 124, title, { size: 40, weight: 800, fill: l.ink, stretch: true })}
    ${rule(l, 148)}
    ${metalDefs}
    ${top}
    ${served()}
    ${place ? text(300, under + 30, (result?.team ?? '').toUpperCase(), { size: 22, weight: 800, fill: l.ink, anchor: 'middle', stretch: true }) : ''}
    ${stops.length ? route() : ''}
    ${tally ? text(300, stops.length || service ? 612 : 540, tally, { size: 15, weight: 800, anchor: 'middle' }) : ''}
    ${pending ? waiting() : ''}
    ${piece(createElement(NeosSeal, { size: 130 }), 100, 624, 130)}
    ${text(390, 700, name, { size: Math.min(36, Math.round(340 / Math.max(name.length, 1))), weight: 400, anchor: 'middle', script: true })}
    <path d="M290 712H490" stroke="${LINE}"/>
    ${text(390, 728, `TU FIRMA · ${record.term.name}`, { size: 9, mono: true, spacing: 2, fill: FAINT, anchor: 'middle' })}`
  return page(ctx, l, body, no, total, l.ink)
}

// the airmail of the letter to oneself, the same colours as on the screen
const AIR = { paper: '#f7f0de', paper2: '#eee1be', line: '#c9ac68', ink: '#1c2a4a', blue: '#2c4f8f', gold: '#c79a3a', faint: '#645222' }
const airDefs = `<pattern id="air" patternUnits="userSpaceOnUse" width="34" height="34" patternTransform="rotate(45)"><rect width="34" height="34" fill="${AIR.paper}"/><rect width="11" height="34" fill="${AIR.gold}"/><rect x="17" width="11" height="34" fill="${AIR.blue}"/></pattern><radialGradient id="wax" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#fdf1c8"/><stop offset=".8" stop-color="#bc9238"/></radialGradient>`

/** The airmail envelope seen from behind: closed with the wax of their initial, or open and waiting for the letter. */
function envelope(x: number, y: number, w: number, h: number, initial: string | null, note = ''): string {
  const pad = 8
  const mid = x + w / 2
  const line = `stroke="${AIR.line}" stroke-width="1.4"`
  if (initial !== null) {
    const [left, top, right, bottom] = [x + pad, y + pad, x + w - pad, y + h - pad]
    const apex = top + (bottom - top) * 0.62
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#air)"/><rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="${AIR.paper}"/>
    <path d="M${left} ${bottom}L${left + (right - left) * 0.42} ${top + (bottom - top) * 0.48}M${right} ${bottom}L${left + (right - left) * 0.58} ${top + (bottom - top) * 0.48}" fill="none" ${line} opacity=".7"/>
    <path d="M${left} ${top}L${mid} ${apex}L${right} ${top}Z" fill="${AIR.paper2}" ${line}/>
    <circle cx="${mid}" cy="${y + h * 0.6}" r="27" fill="url(#wax)"/><circle cx="${mid}" cy="${y + h * 0.6}" r="20" fill="none" stroke="#7a5b18" stroke-opacity=".4" stroke-width="2.5"/>
    ${text(mid, y + h * 0.6 + 11, initial, { size: 32, weight: 400, anchor: 'middle', script: true, fill: '#52390a' })}
    ${text(mid, bottom - 7, note.toUpperCase(), { size: 10, mono: true, spacing: 1, fill: AIR.faint, anchor: 'middle' })}`
  }
  const mouth = y + h * 0.35
  const notch = mouth + (y + h - mouth) * 0.52
  const sheet = y + h * 0.16
  return `<path d="M${mid} ${y}L${x + w} ${mouth}H${x}Z" fill="url(#air)"/><path d="M${mid} ${y + h * 0.07}L${x + w * 0.88} ${mouth}H${x + w * 0.12}Z" fill="${AIR.paper2}"/>
  <rect x="${x + w * 0.09}" y="${sheet}" width="${w * 0.82}" height="${h * 0.6}" rx="3" fill="#fffdf6"/>
  ${[1, 2, 3, 4].map((n) => `<path d="M${x + w * 0.13} ${sheet + n * 13}H${x + w * 0.87}" stroke="${AIR.blue}" stroke-opacity=".28"/>`).join('')}
  <path d="M${x} ${mouth}L${mid} ${notch}L${x + w} ${mouth}V${y + h}H${x}Z" fill="url(#air)"/>
  <path d="M${x + pad} ${mouth + 5}L${mid} ${notch}L${x + w - pad} ${mouth + 5}V${y + h - pad}H${x + pad}Z" fill="${AIR.paper}"/>
  <path d="M${x + pad} ${y + h - pad}L${x + w * 0.42} ${notch - 6}M${x + w - pad} ${y + h - pad}L${x + w * 0.58} ${notch - 6}M${x} ${mouth}L${mid} ${notch}L${x + w} ${mouth}" fill="none" ${line}/>`
}

/** A letter to their future self that has opened: printed whole on airmail paper, with its stamp, the broken wax and their own signature. */
function pastLetterPages(ctx: PageContext, letter: FutureLetter, no: number, total: number): string[] {
  const { piece } = pieces(ctx)
  const to = callName(ctx.data.person)
  const sheets = sheetsOf(ctx, letter.message ?? '')
  const small = { size: 11, mono: true, spacing: 2, fill: AIR.faint }
  return sheets.map((rows, i) => {
    const count = sheets.length > 1 ? ` · HOJA ${i + 1} DE ${sheets.length}` : ''
    const last = i === sheets.length - 1
    const top = i === 0 ? 256 : 128
    const head = i === 0
      ? `${text(56, 78, 'JAVERIANA, BOGOTÁ', small)}${text(56, 98, writtenOn(letter.written_at).toUpperCase(), small)}
    ${text(56, 130, `CARTA · ${letter.opens_in} · DE TU YO DEL PASADO${count}`, small)}
    ${piece(createElement(PostageStamp, { code: letter.opens_in, crest: ctx.assets.crest }), 448, 50, 96, 120, 3)}
    ${text(56, 214, `${to} del futuro,`, { size: 38, weight: 400, fill: AIR.blue, script: true })}`
      : text(56, 84, `CARTA · ${letter.opens_in}${count}`, small)
    const ruled = Array.from({ length: Math.floor(((last ? 632 : 772) - top) / 21) + 1 }, (_, n) => `<path d="M56 ${top + 6 + n * 21}H544" stroke="${AIR.blue}" stroke-opacity=".16"/>`).join('')
    const signed = last
      ? `${piece(createElement(BrokenWax, { code: letter.opens_in, initial: to.charAt(0) }), 54, 648, 148, 126)}
    ${text(462, 742, to, { size: Math.min(46, Math.round(420 / Math.max(to.length, 1))), weight: 400, fill: AIR.blue, anchor: 'middle', script: true })}`
      : ''
    return frame(
      `<rect x="20" y="20" width="560" height="800" rx="8" fill="url(#air)"/><rect x="34" y="34" width="532" height="772" rx="3" fill="${AIR.paper}"/>
    ${head}${ruled}${letterText(ctx, rows, top, AIR.ink)}${signed}
    ${text(300, 794, `${no + i} / ${total}`, { size: 10, mono: true, spacing: 3, fill: AIR.faint, anchor: 'middle' })}`,
      airDefs,
    )
  })
}

/** The secret boarding pass of the next induction, as on the screen, with the airmail envelope of the letter on board. */
function ticketPage(ctx: PageContext, no: number, total: number): string {
  const { data } = ctx
  const code = nextInduction(data.future, data.records.map((r) => r.term.name))
  const sealed = data.future?.letters.find((l) => l.opens_in === code && !l.opened)
  const light = '#ffffff'
  const gold = '#f2cf7a'
  const field = (x: number, y: number, label: string, value?: string, width = 130) =>
    `${text(x, y, label, { size: 11, weight: 800, fill: gold, spacing: 2 })}${value ? text(x, y + 24, value, { size: 17, weight: 800, fill: light }) : `<rect x="${x}" y="${y + 11}" width="${width}" height="15" rx="2" fill="${light}" opacity=".28"/>`}`
  const body = `
    ${text(56, 82, 'PRÓXIMA PARADA', { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${text(56, 124, `INDUCCIÓN ${code}`, { size: 34, weight: 800, fill: INKS[1], stretch: true })}
    <rect x="56" y="152" width="488" height="640" rx="20" fill="#031d44"/>
    <rect x="56" y="152" width="488" height="46" rx="20" fill="url(#foil)"/><rect x="56" y="178" width="488" height="20" fill="url(#foil)"/>
    ${text(80, 181, 'PASE SECRETO', { size: 13, weight: 800, fill: PASS_INK, spacing: 3 })}${text(520, 181, `JV ${code}`, { size: 13, weight: 800, fill: PASS_INK, spacing: 3, anchor: 'end' })}
    ${text(154, 278, 'PUJ', { size: 52, weight: 800, fill: light, anchor: 'middle', stretch: true })}${text(154, 304, 'JAVERIANA', { size: 11, mono: true, fill: gold, spacing: 2, anchor: 'middle' })}
    ${pieces(ctx).piece(createElement(Plane, { size: 34 }), 283, 244, 34, 34, 45, gold)}
    ${text(446, 278, '???', { size: 52, weight: 800, fill: gold, anchor: 'middle', stretch: true })}${text(446, 304, 'DESTINO SECRETO', { size: 11, mono: true, fill: gold, spacing: 2, anchor: 'middle' })}
    ${field(88, 360, 'PASAJERO', callName(data.person))}${field(316, 360, 'TEMÁTICA', undefined, 150)}
    ${field(88, 420, 'GRUPO O BASE', undefined, 110)}${field(316, 420, 'COMITÉ', undefined, 130)}
    <g transform="rotate(-8 430 500)"><rect x="352" y="480" width="156" height="36" rx="6" fill="none" stroke="${gold}" stroke-width="2.5"/>${text(430, 504, 'CLASIFICADO', { size: 14, weight: 800, fill: gold, spacing: 4, anchor: 'middle' })}</g>
    <path d="M76 556H524" stroke="${gold}" stroke-width="2" stroke-dasharray="7 7" opacity=".65"/><circle cx="56" cy="556" r="14" fill="${PAPER}"/><circle cx="544" cy="556" r="14" fill="${PAPER}"/>
    ${sealed ? envelope(190, 574, 220, 124, callName(data.person).charAt(0), `No abrir hasta la ${sealed.opens_in}`) : envelope(190, 570, 220, 132, null)}
    ${text(300, 736, sealed ? 'Tu carta va a bordo' : 'Embarque por abrir', { size: 38, weight: 400, fill: GOLD, anchor: 'middle', script: true })}
    ${lines(300, 762, sealed ? [`Sellada el ${writtenOn(sealed.written_at)}.`] : [`Tu pase se activa cuando empiece`, `la inducción ${code}.`], 19, { size: 14, fill: light, anchor: 'middle' })}
    ${text(300, 812, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' })}`
  return frame(`<rect x="20" y="20" width="560" height="800" fill="none" stroke="${LINE}" stroke-width="1.6" rx="6"/>${body}`, foilDefs + airDefs)
}

function blankPage(ctx: PageContext, n: number, no: number, total: number): string {
  const { person } = ctx.data
  const body = n === 1 ? text(300, 420, 'PÁGINAS PARA TUS PRÓXIMAS INDUCCIONES', { size: 12, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' }) : ''
  return frame(`<rect x="20" y="20" width="560" height="800" fill="none" stroke="${LINE}" stroke-width="1.6" rx="6" opacity=".7"/>${body}${text(300, 812, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' })}<title>${esc(person.full_name)}</title>`)
}

/** Every page of the passport as an SVG document (before it becomes a picture). */
export function passportPageSvgs(ctx: PageContext): string[] {
  pieceNo = 0
  const { records, stamps } = ctx.data
  const visaCount = (r: MemberRecord) => Math.max(MIN_VISA_PAGES_PDF, Math.ceil(visaSlotsOf(r, stamps, records).length / PER_PAGE_PDF))
  const intro = committeeIntroPages()
  const sheets = stampSheetsOf(records)
  const lettersFor = (r: MemberRecord) => lettersOf(r, ctx.data.words ?? [], readerOf(ctx.data, r))
  const letterCount = (r: MemberRecord) => [...lettersFor(r).general, ...Object.values(lettersFor(r).byCommittee).flat()].reduce((n, letter) => n + letterSheetsOf(ctx, letter).length, 0)
  // the cover, the identity page, the sheet of the insignias, the one of the Cruz and the generation; then per induction: the cover, the subtheme, the team page and the closing page, plus the letters, the committee pages and the visas
  const medals = medalSheetsOf(ctx.data)
  const past = (ctx.data.future?.letters ?? []).filter((l) => l.opened && l.message)
  const pastSheets = past.reduce((n, l) => n + sheetsOf(ctx, l.message ?? '').length, 0)
  const cases = suitcasesOf(milestonesOf(ctx.data)).length
  const total = 3 + cases + (medals.length ? 2 : 0) + sheets.length + intro.length + records.reduce((n, r) => n + 4 + letterCount(r) + committeesOfRecord(r).length + visaCount(r), 0) + pastSheets + BLANK_PAGES_PDF
  const svgs = [cover(ctx), identity(ctx, 2, total)]
  let no = 3
  if (medals.length) svgs.push(insigniasPage(ctx, medals, no++, total), cruzPage(ctx, no++, total)) // every medal on one sheet, then where they come from
  svgs.push(generationPage(ctx, no++, total))
  sheets.forEach((sheet, i) => svgs.push(stampsPage(ctx, sheet, i, sheets.length, no++, total))) // the collection of stamps, as on the screen
  for (let i = 0; i < cases; i++) svgs.push(suitcasePage(ctx, i, cases, no++, total)) // the suitcases of the milestones
  intro.forEach((items, i) => svgs.push(committeesIntro(ctx, items, i, intro.length, no++, total))) // and who each committee is: a page cannot be tapped
  // the same order as the booklet of the screen: the cover of the induction, the words of all the coordis, the subtheme with the group of the career,
  // the words of the coordi of that group, each committee with its words, the group or base they run with or staff, the visas and the closing page
  for (const r of records) {
    svgs.push(induction(ctx, r, no++, total))
    const letters = lettersFor(r)
    const write = (list: Letter[]) => list.forEach((letter) => {
      const written = letterPages(ctx, r, letter, no, total)
      svgs.push(...written)
      no += written.length
    })
    write(letters.general.filter((x) => x.kind === 'coordis' || x.kind === 'from_inductors'))
    svgs.push(subthemePage(ctx, r, no++, total))
    write(letters.general.filter((x) => x.kind === 'to_group' || x.kind === 'from_group'))
    for (const w of committeesOfRecord(r)) {
      svgs.push(committeePage(ctx, r, w, no++, total))
      write(letters.byCommittee[w.key] ?? [])
    }
    svgs.push(teamPage(ctx, r, no++, total))
    const slots = visaSlotsOf(r, stamps, records)
    for (let i = 0; i < visaCount(r); i++) svgs.push(visaPageSvg(ctx, r, i, slots.slice(i * PER_PAGE_PDF, (i + 1) * PER_PAGE_PDF), no++, total))
    svgs.push(closingPage(ctx, r, no++, total))
  }
  for (const letter of past) {
    const written = pastLetterPages(ctx, letter, no, total)
    svgs.push(...written)
    no += written.length
  }
  for (let n = 0; n < BLANK_PAGES_PDF; n++) svgs.push(n === 0 ? ticketPage(ctx, no++, total) : blankPage(ctx, n, no++, total))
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

/** The widths of the words with the font of the app, which is the one the pages embed. */
async function letterMeasure(): Promise<Measure | undefined> {
  const font = (bold: boolean, italic: boolean) => `${italic ? 'italic ' : ''}${bold ? 800 : 500} 15px 'Archivo Variable'`
  await Promise.all([document.fonts?.load(font(false, false)), document.fonts?.load(font(true, false))]).catch(() => undefined)
  const g = document.createElement('canvas').getContext('2d')
  if (!g) return undefined
  return (words, bold, italic) => {
    g.font = font(bold, italic)
    return g.measureText(words).width
  }
}

/** The photos the pages need (the person, their groups and bases) as data URLs: an SVG drawn as a picture cannot load them itself. */
async function loadPhotos(data: MemberPassportData): Promise<{ photo: string | null; campus: string | null; photos: Record<string, string>; ratios: Record<string, number> }> {
  const url = photoUrl(data.person.photo_path)
  const photo = url ? await dataUrl(url) : null
  const campus = photo ? null : await dataUrl('/campus-800.jpg')
  const photos: Record<string, string> = {}
  const ratios: Record<string, number> = {}
  for (const r of data.records) {
    const seal = photoSealOf(r, contextOf(data, r))
    const href = seal?.path ? photoUrl(seal.path) : null
    if (seal?.path && href && !photos[seal.path]) {
      const d = await dataUrl(href)
      if (d) {
        photos[seal.path] = d
        ratios[seal.path] = await ratioOf(d)
      }
    }
  }
  const wanted = new Set<string>()
  for (const p of data.people ?? []) if (p.photo_path) wanted.add(p.photo_path)
  if (data.person.photo_path) wanted.add(data.person.photo_path) // the person among their generation mates
  await Promise.all(
    [...wanted].map(async (path) => {
      const href = photoUrl(path, true) // the small copy is plenty for a round picture of 44 px
      const d = href ? await dataUrl(href) : null
      if (d) photos[path] = d
    }),
  )
  return { photo, campus, photos, ratios }
}

/** The shape of a picture, width over height (square when it cannot be read). */
const ratioOf = (src: string) => new Promise<number>((resolve) => {
  const img = new Image()
  img.onload = () => resolve(img.naturalWidth / img.naturalHeight || 1)
  img.onerror = () => resolve(1)
  img.src = src
})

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

/** The drawing of every committee offered or lived, for the stamps of the collection (an SVG used as a picture cannot fetch it itself). */
export async function loadStampArt(data: MemberPassportData): Promise<Record<string, string>> {
  const wanted = new Set([...COMMITTEES.map((c) => c.key), ...data.records.flatMap((r) => committeesOfRecord(r).map((m) => m.key))])
  const out: Record<string, string> = {}
  await Promise.all([...wanted].map(async (key) => {
    const c = committeeOf(key)
    const art = c ? stampArtOf(c) : null
    const d = art ? await dataUrl(art.href) : null
    if (d) out[key] = d
  }))
  return out
}

/** The picture files of the seals this passport shows: the base stamps and the generation. */
function sealFilesOf(data: MemberPassportData): string[] {
  const files = data.stamps.filter((s) => s.kind !== 'coordinated').map((s) => sealForSeed(s.base_key ?? s.base_name ?? '').file)
  for (const g of generationsOf(data.person.generation)) {
    if (g.source) files.push(g.source.file)
    const own = generationPicture(g)
    if (own) files.push(own) // the picture the coordi gave to the generation's seal, or the logo it brings
  }
  if (data.records.some((r) => isMythology(themeOf(r.term.theme)))) files.push(MYTHOLOGY_SEAL_FILE) // the seal of the theme on the cover of its induction
  for (const r of data.records) { // and the medal of the subtheme each one got
    const culture = cultureOf(r.term.theme, r.culture).key
    const medal = subthemeMedalFile(r.term.theme, culture)
    if (medal) files.push(medal)
    const symbol = subthemeSymbolFile(r.term.theme, culture)
    if (symbol) files.push(symbol)
  }
  files.push(...eventSealFilesOf(data.records.map((r) => r.term_id))) // the seals this carrera gave to its subthemes
  return files
}

/** The passport as a PDF (A5, one page per page of the booklet). */
export async function buildPassportPdf(data: MemberPassportData, scale = 2.2): Promise<Blob> {
  const [{ renderToStaticMarkup }, fontModule, scriptModule, photos, logos, stampArt, crest, measure] = await Promise.all([
    import('react-dom/server'),
    import('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?inline'),
    import('@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?inline'),
    loadPhotos(data),
    loadLogos(data),
    loadStampArt(data),
    dataUrl('/crest-simple.svg'),
    letterMeasure(),
    embedBadgePictures(), // the pictures inside the medals of the insignias, for the same reason
    embedSealAssets(sealFilesOf(data)), // the seals are pictures turned into ink: an SVG drawn as a picture cannot fetch them itself
  ])
  const svgs = passportPageSvgs({ data, assets: { ...photos, logos, stampArt, crest: crest ?? undefined, measure, font: fontModule.default, script: scriptModule.default }, render: (el) => renderToStaticMarkup(el) })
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
