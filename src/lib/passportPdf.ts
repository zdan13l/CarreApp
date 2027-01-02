// The passport as a PDF keepsake. The pages are drawn as SVG (the same components of the screen, rendered to markup, so the stamps are the
// same ones), the browser turns each page into a picture and lib/pdf.ts puts the pictures in a PDF. It all happens on the phone: nothing is
// uploaded. The colours here are fixed and light (the paper of the passport), whatever theme the phone is in; that is why they are
// written out instead of read from the CSS variables.
// The pages are the ones of the booklet of the screen: the cover and the identity page are general (no theme, no committee, no role);
// every induction has its own pages (the induction, the committee, the visas) in its own theme; blank pages wait at the end.
import { Hourglass, Plane } from 'lucide-react'
import { ArrivalMedal, NeosSeal } from '../components/Arrival'
import { spotOf, STAMP_OF_HEIGHT, STAMP_OF_WIDTH } from './visaSpots'
import { stampLook } from './stamp'
import { arrivalOf, podiumSteps, roundsText, serviceOf, tallyParts, WAITING_WHEN, hasMedal } from './arrival'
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
import { cultureOf, isMythology, themeOf, hasBand } from './themes'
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
import Laurel from '../components/Laurel'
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
const PASS_GOLD = '#f2cf7a' // the fine line inside every sheet, as --pass-gold
const PILOT_GOLD = '#f7de8f' // the captain's pass of the coordinator: gold on black
const PILOT_SOFT = '#cda848'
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
  paper?: string // the grain of the paper, a picture the sheets repeat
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
svg{--puj-yellow:#f6cd00;--puj-blue:#2d5799;--puj-white:#ffffff;--cruz-celeste:#72c3de;--sticker-blue:#1f49b8;--case:#ecdfbd;--case-light:#f7efd9;--case-deep:#d5c190;--case-ink:#0b1a47;--case-stitch:#7d5a1e;--case-strap:#a8652f;--case-strap-deep:#633619;--ms-paper:#f6edd4;--ms-blue:#1d3f8f;--ms-green:#17603f;--ms-purple:#5a2f8f;--ms-red:#b0391f;--ms-teal:#0f6b70;--ms-wine:#93204c;--ms-amber:#8a5a00;--ms-navy:#142a63;--ms-face:#fffbf1;${inks}--seal-paper:${PAPER};--emblem-paper:${PAPER};--stamp-paper:${PAPER};--surface:${PAPER};--ok:#066543;--danger:#a71c26;--medal-ink:#3a2a02;--ruby-a:#c52b45;--ruby-b:#6b0a1f;--text:${INK};--text-muted:${MUTED};--text-faint:${FAINT};--foil-a:${FOIL[0]};--foil-b:${FOIL[1]};--foil-c:${FOIL[2]};--foil-d:${FOIL[3]};--silver-a:${SILVER[0]};--silver-b:${SILVER[1]};--silver-c:${SILVER[2]};--silver-d:${SILVER[3]};--bronze-a:${BRONZE[0]};--bronze-b:${BRONZE[1]};--bronze-c:${BRONZE[2]};--bronze-d:${BRONZE[3]};--plate-a:#0a1f4a;--pass-navy-3:#0a2a5c;--plate-b:#031538;--plate-line:rgba(242,207,122,.28);--plate-disc:rgba(2,12,36,.55);--post-paper:#fffdf6;--post-navy:#031d44;--post-navy-2:#15396f;--wax-light:#fdf1c8;--wax-deep:#bc9238;--wax-ring:#7a5b18;--wax-ink:#52390a;--wax-caption:#645222}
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
  framed?: boolean // a second gold line inside: the cover of an induction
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

/** The paper of the booklet of the screen: its grain, a warm tint falling from the top and the shade of the binding. */
function paperLayer(ctx: PageContext): string {
  const grain = ctx.assets.paper
    ? `<pattern id="grain" patternUnits="userSpaceOnUse" width="430" height="430"><image href="${ctx.assets.paper}" width="430" height="430"/></pattern><rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#grain)"/>`
    : ''
  return `${grain}<linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PASS_GOLD}" stop-opacity=".17"/><stop offset=".38" stop-color="${PASS_GOLD}" stop-opacity="0"/></linearGradient><rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#tint)"/>
  <linearGradient id="binding" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050a28" stop-opacity=".17"/><stop offset="1" stop-color="#050a28" stop-opacity="0"/></linearGradient><rect width="30" height="${PAGE_H}" fill="url(#binding)"/>`
}

/** What frames every sheet of the booklet: the foil band on top and, on paper, the fine golden line inside, rounder on the side that opens. */
function trim(paper: boolean): string {
  const line = paper ? `<path d="M19 13H561Q587 13 587 39V801Q587 827 561 827H19Q13 827 13 821V19Q13 13 19 13Z" fill="none" stroke="#c9a24a" stroke-opacity=".7" stroke-width="1.5"/>` : ''
  return `${line}<linearGradient id="trim" x1="0" y1="0" x2="1" y2="0">${FOIL.map((c, i) => `<stop offset="${[0, 0.36, 0.58, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient><rect width="${PAGE_W}" height="10" fill="url(#trim)"/>`
}

/** The drawing of the place, huge and faint behind a sheet of paper, as on the screen. */
function watermarkOf(ctx: PageContext, look: PageLook, ink: string): string {
  if (look.symbol) {
    return `<mask id="symbol" maskUnits="userSpaceOnUse" x="0" y="0" width="${PAGE_W}" height="${PAGE_H}"><image href="${assetUrl(look.symbol)}" x="48" y="230" width="504" height="470"/></mask><rect width="${PAGE_W}" height="${PAGE_H}" fill="${ink}" opacity=".1" mask="url(#symbol)"/>`
  }
  return `<g opacity=".055">${pieces(ctx).piece(createElement(CultureEmblem, { culture: look.culture as never, size: 460 }), 70, 210, 460, 460, 0, ink)}</g>`
}

function page(ctx: PageContext, look: PageLook, body: string, no: number, total: number, ink: string): string {
  const { piece } = pieces(ctx)
  const strip = (y: number) => piece(createElement(CultureOrnament, { culture: look.culture as never, height: 14 }), 36, y, 528, 14, 0, ink)
  const banded = hasBand(look.culture)
  // the cultures of Mitologías wear a band from edge to edge, painted over the golden line of the sheet
  const band = (y: number) => piece(createElement(CultureOrnament, { culture: look.culture as never, height: 17 }), 0, y, PAGE_W, 34)
  const strips = look.bare || look.plain ? '' : banded ? `${band(12)}${band(800)}` : `${strip(34)}${strip(802)}`
  const [under, over] = banded ? ['', strips] : [strips, '']
  if (!look.enamel) {
    const watermark = look.symbol || !(look.bare || look.plain) ? watermarkOf(ctx, look, ink) : ''
    const double = look.symbol ? `<rect x="21" y="21" width="558" height="798" fill="none" stroke="${FOIL[2]}" stroke-opacity=".4" rx="5"/>` : ''
    return frame(`${paperLayer(ctx)}${watermark}${double}${under}${body}${footer(look, no, total)}${trim(true)}${over}`)
  }
  const [light, deep] = look.enamel
  const enamel = `<radialGradient id="enamel" cx=".5" cy=".46" r=".75"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></radialGradient>${foilDefs}`
  const rings = Array.from({ length: 62 }, (_, i) => `<circle cx="300" cy="436" r="${8 + i * 9}"/>`).join('')
  const edge = look.plain ? '' : `<rect x="20" y="20" width="560" height="800" fill="none" stroke="${GOLD}" stroke-width="1.6" rx="6"/>`
  const double = look.framed ? `<rect x="27" y="27" width="546" height="786" fill="none" stroke="${GOLD}" stroke-opacity=".45" rx="3"/>` : ''
  return frame(`<rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#enamel)"/><g fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".12">${rings}</g>${edge}${double}${under}${body}${footer(look, no, total)}${trim(false)}${over}`, enamel, deep)
}

/** The line under the header of a sheet: gold that fades at both ends, or the dotted ring of the medal on the sheets of a subtheme that has one. */
function rule(look: { symbol?: string | null }, y: number): string {
  if (look.symbol) return `<path d="M58 ${y}H542" stroke="${FOIL[2]}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="0 9"/>`
  const id = `rule${++pieceNo}`
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${FOIL[2]}" stop-opacity="0"/><stop offset=".5" stop-color="${FOIL[2]}"/><stop offset="1" stop-color="${FOIL[2]}" stop-opacity="0"/></linearGradient><rect x="56" y="${y}" width="488" height="1.8" fill="url(#${id})"/>`
}

/** Words in capitals (the text stays as written; the drawing shouts it), as the titles of the screen. */
const caps = (x: number, y: number, value: string, size: number, fill: string, anchor: 'start' | 'middle' | 'end' = 'start') =>
  `<text x="${x}" y="${y}" class="sans" font-size="${size}" font-weight="800" fill="${fill}" text-anchor="${anchor}" style="text-transform:uppercase">${esc(value)}</text>`

/** The head of a sheet, as on the screen: the small line, the title in capitals in the ink of the page and the golden rule. */
function head(kicker: string, title: string, ink: string, look: { symbol?: string | null } = {}, room = 488): string {
  const size = Math.min(40, Math.floor(room / Math.max(title.length * 0.54, 1)))
  return `${text(56, 78, kicker.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: FAINT })}${caps(56, 122, title, size, ink)}${rule(look, 144)}`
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
    ${nickname ? caps(300, nickY, nickname, 78, '#ffffff', 'middle') : text(300, nickY, 'Sin apodo', { size: 26, fill: '#dfe5f1', anchor: 'middle' })}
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
      return `${caps(x, y, v, v.length > 16 ? 18 : 27, ink, 'middle')}${text(x, y + 18, k, { size: 9.5, mono: true, spacing: 2, fill: MUTED, anchor: 'middle' })}`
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
    ${head(`Tu equipaje${count > 1 ? ` · ${index + 1} de ${count}` : ''}`, 'Tus hitos', ink)}
    ${text(544, 122, `${earnedCount(milestones)} de ${MILESTONE_COUNT}`, { size: 22, weight: 800, fill: ink, anchor: 'end', stretch: true })}
    ${piece(createElement(MilestoneSuitcase, { stickers: suitcasesOf(milestones)[index], initials: initialsOf(diplomaName(ctx.data.person.full_name)), art: stampArtIn(ctx) }), 105, 164, 390, 560, 0)}`
  return page(ctx, { culture: 'general', mrz: mrzOf(ctx.data.person.full_name, 'PUJ<<EQUIPAJE') }, body, no, total, ink)
}

/** Every medal of the person on one sheet, hung from a golden rail, as on the screen; the story of the Cruz goes on the next one (a page cannot be tapped). */
function insigniasPage(ctx: PageContext, medals: { career: string; other: boolean }[], no: number, total: number): string {
  const several = medals.length > 1
  const centres = several ? [165, 435] : [300]
  const width = several ? 152 : 172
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
    <rect x="${centres[i] - 108}" y="504" width="216" height="${height}" rx="8" fill="${FOIL[1]}" stroke="${FOIL[2]}" stroke-width="1.5"/>
    ${text(centres[i], 524 + drop, kind.toUpperCase(), { size: 10, mono: true, spacing: 2.5, fill: '#5a3d0a', anchor: 'middle' })}
    ${lines(centres[i], (name.length > 2 ? 545 : name.length > 1 ? 546 : 558) + drop, name, name.length > 2 ? 17 : 20, { size, weight: 800, fill: '#241800', anchor: 'middle', stretch: true })}`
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

/** The Cruz San Pedro Claver the insignias come from, explained once: the medal on its navy panel and what it means in the community. */
function cruzPage(ctx: PageContext, no: number, total: number): string {
  const { rows, size, step } = paragraphRows(CRUZ_TEXT, 230)
  const rings = Array.from({ length: 30 }, (_, i) => `<circle cx="300" cy="250" r="${34 + i * 12}"/>`).join('')
  const body = `<defs>${foilDefs}<radialGradient id="night" cx=".5" cy=".45" r=".72"><stop offset="0" stop-color="${NAVY[0]}"/><stop offset="1" stop-color="${NAVY[1]}"/></radialGradient></defs>
    <clipPath id="cruzPanel"><rect x="40" y="38" width="520" height="456" rx="22"/></clipPath>
    <rect x="42" y="45" width="520" height="456" rx="22" fill="${INK}" opacity=".12"/>
    <rect x="40" y="38" width="520" height="456" rx="22" fill="url(#night)"/>
    <g clip-path="url(#cruzPanel)"><g fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".15">${rings}</g>
    <rect x="40" y="485" width="174" height="9" fill="#f6cd00"/><rect x="214" y="485" width="173" height="9" fill="#ffffff"/><rect x="387" y="485" width="173" height="9" fill="#72c3de"/></g>
    <rect x="49" y="47" width="502" height="430" rx="15" fill="none" stroke="url(#foil)" stroke-width="1.6"/>
    ${text(300, 84, 'DE DÓNDE VIENE TU INSIGNIA', { size: 12, mono: true, spacing: 3, fill: ON_NIGHT, anchor: 'middle' })}
    ${pieces(ctx).piece(createElement(CruzClaver, { size: MEDAL_SIZE.pdf }), (PAGE_W - MEDAL_SIZE.pdf) / 2, 110, MEDAL_SIZE.pdf, 292, 0)}
    ${text(300, 450, 'CRUZ SAN PEDRO CLAVER', { size: 36, weight: 800, fill: 'url(#foil)', anchor: 'middle', stretch: true })}
    ${lines(56, 534, rows, step, { size, fill: INK })}`
  return page(ctx, { culture: 'general', bare: true, mrz: mrzOf(ctx.data.person.full_name, 'PUJ<<CRUZ<<SAN<<PEDRO<<CLAVER') }, body, no, total, INKS[1])
}

/** Who has no photo in the yearbook or among a committee or a pass: a square in the colour of their group of careers (or of the generation or committee), its drawing faint and the initials in relief. */
function careerTile(ctx: PageContext, i: number, career: string | null | undefined, initials: string, at: { x: number; y: number; w: number; h: number }, fallback: string, radius = 2): string {
  const id = `year${i}`
  const logo = groupLogoOf(career, CAREERS)
  const grouped = Boolean(logo.name || logo.key)
  const tile = grouped ? groupInk(career ?? '') : fallback
  const box = `x="${at.x}" y="${at.y}" width="${at.w}" height="${at.h}" rx="${radius}"`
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

/** A nickname on a card: two rows when it is long and has two words or more. It is never cut: the letters shrink to fit. */
function cardRows(name: string): string[] {
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length < 2 || name.length <= 9) return [name]
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  return splits.reduce((best, rows) => (Math.max(rows[0].length, rows[1].length) < Math.max(best[0].length, best[1].length) ? rows : best))
}
const cardName = (person: Sitter) => (person.me ? 'Tú' : callName(person))
/** The size the letters take so that the longest row fits in `room`. */
const fittedSize = (rows: string[], room: number, size: number) => Math.min(size, Math.floor((room / (Math.max(...rows.map((row) => row.length)) * 0.56)) * 10) / 10)

/** One photo of the yearbook: a card, a little crooked, with the photo, a golden dash and the nickname; the reader's is gold. */
function yearCard(ctx: PageContext, i: number, person: Sitter, x: number, y: number, side: number, nameSize: number, tint: string, rows: number): string {
  const w = side + 10
  const h = side + nameSize * rows + 22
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
  const name = cardRows(cardName(person))
  const size = fittedSize(name, w - 4, nameSize)
  const foot = y + h - 7 - (rows - name.length) * nameSize * 0.5
  const fill = person.me ? '#1a1200' : mixHex(tint, INK, 0.4)
  const written = name.map((row, k) => text(cx, foot - (name.length - 1 - k) * nameSize, row, { size, weight: 800, fill, anchor: 'middle', stretch: true })).join('')
  return `<g transform="rotate(${tilt} ${cx} ${y + h / 2})">
    <rect x="${x + 1}" y="${y + 5}" width="${w}" height="${h}" rx="5" fill="${INK}" opacity=".13"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${person.me ? 'url(#foil)' : '#ffffff'}" stroke="${person.me ? FOIL[0] : LINE}" stroke-opacity=".6"/>
    ${picture}
    <rect x="${cx - 10}" y="${inner.y + inner.h + 5}" width="20" height="2.4" rx="1.2" fill="${person.me ? '#1a1200' : FOIL[2]}"/>
    ${written}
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
  // a nickname in two rows takes its place from the photos, so that the line that counts them stays under the cards
  const lines = shown.some((m) => cardRows(cardName(m)).length > 1) ? 2 : 1
  const two = lines > 1
  const grid = shown.length <= 9 ? { perRow: 3, side: two ? 78 : 90, gap: 34, name: 16 } : shown.length <= 12 ? { perRow: 4, side: two ? 80 : 92, gap: 18, name: 14 } : { perRow: 5, side: two ? 50 : 58, gap: 26, name: 12 }
  const card = { w: grid.side + 10, h: grid.side + grid.name * lines + 22 }
  const cards = shown
    .map((m, i) => {
      const row = Math.floor(i / grid.perRow)
      const inRow = Math.min(grid.perRow, shown.length - row * grid.perRow)
      const x = 300 - (inRow * card.w + (inRow - 1) * grid.gap) / 2 + (i % grid.perRow) * (card.w + grid.gap)
      return yearCard(ctx, i, m, x, 320 + row * (card.h + 8), grid.side, grid.name, tint, lines)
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
    ${head(`Tu colección${count > 1 ? ` · ${index + 1} de ${count}` : ''}`, 'Tus comités', INKS[1])}
    ${piece(createElement(CommitteeStamps, { sheet, palette: STAMP_PDF, art }), 82, 158, 436, 594)}`
  return page(ctx, { culture: 'general', mrz: mrzOf(person.full_name, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`) }, body, no, total, INKS[1])
}

/** A general page of the committees, two to a page: each one a card with a band of its colour (its logo, name and phrase) and what it is. */
function committeesIntro(ctx: PageContext, items: Committee[], index: number, count: number, no: number, total: number): string {
  const { person } = ctx.data
  const career = person.career?.trim() || ctx.data.records[0]?.career || ''
  const block = (c: Committee, i: number) => {
    const y = 164 + i * 298
    const deep = deepOf(committeeInk(c.key, c.ink, c.color))
    const phrase = c.phrase ? wrap(c.phrase, 36).slice(0, 2) : []
    const story = paragraphRows([c.description], 133)
    const card = `x="56" y="${y}" width="488" height="286" rx="18"`
    return `<clipPath id="who${i}"><rect ${card}/></clipPath>
    <linearGradient id="who${i}band" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${deep}"/><stop offset="1" stop-color="${mixHex(deep, '#000000', 0.42)}"/></linearGradient>
    <rect x="58" y="${y + 6}" width="488" height="286" rx="18" fill="${INK}" opacity=".11"/>
    <g clip-path="url(#who${i})"><rect ${card} fill="#fffdf7"/><rect x="56" y="${y}" width="488" height="126" fill="url(#who${i}band)"/>
    ${[46, 58, 70, 82, 94].map((r) => `<circle cx="530" cy="${y + 10}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".13"/>`).join('')}
    <rect x="56" y="${y + 126}" width="488" height="4" fill="${FOIL[3]}"/></g>
    <rect ${card} fill="none" stroke="${deep}" stroke-opacity=".3"/>
    <circle cx="126" cy="${y + 63}" r="49" fill="#ffffff"/>${logoImage(ctx, c.key, false, 80, y + 17, 92)}<circle cx="126" cy="${y + 63}" r="49" fill="none" stroke="${FOIL[3]}" stroke-width="2.6"/>
    ${caps(196, y + (phrase.length ? 62 : 78), c.name, Math.min(42, Math.floor(320 / Math.max(c.name.length * 0.54, 1))), '#ffffff')}
    ${lines(196, y + 88, phrase, 19, { size: 14, italic: true, fill: '#ffe9c2' })}
    ${lines(80, y + 162, story.rows, story.step, { size: story.size })}`
  }
  const body = `
    ${head(`Los comités · ${index + 1} de ${count}`, 'Quiénes son', INKS[1])}
    ${items.map(block).join('')}`
  return page(ctx, { culture: 'general', bare: true, mrz: mrzOf(person.full_name, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`) }, body, no, total, INKS[1])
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
  const l = { ...look(ctx, record), culture: 'general', enamel: NAVY, symbol: null, framed: true } // the theme as a whole: navy and gold, none of the person's subtheme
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
    ${wrap(culture.name, 20).slice(0, 2).map((row, i) => caps(136, 120 + i * 38, row, 36, l.ink)).join('')}
    ${rule(l, wrap(culture.name, 20).length > 1 ? 184 : 144)}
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
    : careerTile(ctx, i, person.career, initials, { x: px, y: py, w: side, h: side }, PASS_SOFT, 8)
  const nameSize = small ? 13 : 17
  const name = cardName(person).toUpperCase()
  const size = fittedSize([name], w - 8, nameSize)
  const career = person.career ? shortCareer(person.career) : ''
  const under = small
    ? text(cx, py + side + 17, name, { size, weight: 800, fill: PASS_INK, anchor: 'middle', stretch: true })
    : `${text(cx, py + side + 22, name, { size, weight: 800, fill: PASS_INK, anchor: 'middle', stretch: true })}${career ? text(cx, py + side + 40, career.slice(0, 20), { size: 11.5, fill: PASS_SOFT, anchor: 'middle' }) : ''}`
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
  const wide = Math.round(Math.min(444, side * ratio))
  const tall = Math.round(wide / ratio)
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

/** The pass of the coordinator of the Carrera, as on the screen: black and gold, their own photo cut on a slant, nobody else. */
function pilotPass(ctx: PageContext, record: MemberRecord): string {
  const { person } = ctx.data
  const term = record.term.name
  const nick = callName(person).toUpperCase()
  const initials = (person.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('') || '?').toUpperCase()
  const foil = (id: string, stops: string[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".7">${stops.map((c, i) => `<stop offset="${[0, 0.22, 0.4, 0.55, 0.74, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const rings = (cx: number, cy: number) => Array.from({ length: 34 }, (_, i) => `<circle cx="${cx}" cy="${cy}" r="${10 + i * 9}"/>`).join('')
  const dashes = (x1: number, x2: number, y: number) => `<path d="M${x1} ${y}H${x2}" stroke="${PILOT_GOLD}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="7 6"/>`
  // the photo, cut on a slant with a gold edge under it: the left corner hangs lower than the right one
  const [top, left, right] = [121, 492, 438]
  const href = ctx.assets.photo
  const picture = href
    ? `<image href="${href}" x="62" y="${top}" width="476" height="${left - top}" preserveAspectRatio="xMidYMin slice" clip-path="url(#pilotCut)"/>`
    : `<rect x="62" y="${top}" width="476" height="${left - top}" fill="#1e180c" clip-path="url(#pilotCut)"/>${text(300, 312, initials, { size: 110, weight: 800, fill: PILOT_GOLD, anchor: 'middle', stretch: true })}`
  const field = (x: number, label: string, value: string) => `${text(x, 682, label, { size: 11, mono: true, spacing: 2, fill: PILOT_SOFT })}${text(x, 703, value, { size: 17, mono: true, weight: 800, fill: '#ffffff' })}`
  return `${foil('pilotBlack', ['#0a0805', '#2b2312', '#100d08', '#342a11', '#0b0906', '#211b0d'])}${foil('pilotGold', ['#c59e3b', '#f9e39a', '#d6ac4c', '#fdf0bd', '#c9a040', '#f3d479'])}
    <rect x="56" y="66" width="488" height="684" rx="22" fill="url(#pilotBlack)" stroke="#c9a13b" stroke-width="1.5"/>
    <clipPath id="pilotShape"><rect x="56" y="66" width="488" height="684" rx="22"/></clipPath>
    <g clip-path="url(#pilotShape)" fill="none" stroke="${PILOT_GOLD}" stroke-opacity=".09">${rings(544, 66)}${rings(56, 750)}</g>
    <path d="M62 118V89Q62 72 79 72H521Q538 72 538 89V118Z" fill="url(#pilotGold)"/>
    <path transform="translate(90 95)" d="M0 -8L2.4 -2.6L8 -2L3.8 1.8L5 7.4L0 4.4L-5 7.4L-3.8 1.8L-8 -2L-2.4 -2.6Z" fill="#1c1404"/>
    ${text(106, 100, 'COMANDANTE DE VUELO', { size: 13, mono: true, weight: 800, spacing: 2, fill: '#1c1404' })}
    ${text(518, 100, term, { size: 13, mono: true, weight: 800, spacing: 2, fill: '#1c1404', anchor: 'end' })}
    <path d="M62 ${top}H538V${right + 5}L62 ${left + 5}Z" fill="url(#pilotGold)"/>
    <clipPath id="pilotCut"><path d="M62 ${top}H538V${right}L62 ${left}Z"/></clipPath>
    ${picture}
    ${[0, 1, 2, 3].map((i) => `<rect x="476" y="${484 + i * 14}" width="46" height="8" rx="2" fill="url(#pilotGold)"/>`).join('')}
    ${text(78, 522, 'COORDI DE LA CARRERA', { size: 12, mono: true, weight: 800, spacing: 2.6, fill: PILOT_SOFT })}
    ${text(78, 568, nick, { size: Math.min(52, Math.floor(390 / (nick.length * 0.56))), weight: 800, fill: 'url(#pilotGold)', stretch: true })}
    ${text(78, 592, person.full_name.slice(0, 44), { size: 15, weight: 600, fill: '#efe6cc' })}
    ${text(78, 638, 'PUJ', { size: 44, weight: 800, fill: PILOT_GOLD, stretch: true })}
    ${text(522, 638, term, { size: 44, weight: 800, fill: PILOT_GOLD, anchor: 'end', stretch: true })}
    ${dashes(180, 270, 622)}${dashes(330, 420, 622)}
    <path transform="translate(300 622) rotate(90) scale(1.35) translate(-12 -12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="${PILOT_GOLD}"/>
    ${dashes(56, 544, 658)}
    <circle cx="56" cy="658" r="13" fill="${PAPER}"/><circle cx="544" cy="658" r="13" fill="${PAPER}"/>
    ${field(78, 'VUELO', `JV ${term}`)}${field(260, 'PUESTO', 'CABINA')}${field(440, 'ASIENTO', '1A')}
    ${barcode(`${record.id}${term}`, 78, 718, 444, 20, PILOT_GOLD)}`
}

/** The group a runner runs with or the base an inductor staffs, as a golden boarding pass (a sheet of its own while there is none yet); the captain's pass for who coordinates. */
function teamPage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const l = look(ctx, record)
  const c = contextOf(ctx.data, record)
  const role = record.role
  if (role === 'coordinator') return page(ctx, l, pilotPass(ctx, record), no, total, l.ink)
  const photo = photoSealOf(record, c)
  if (photo) return page(ctx, l, boardingPass(ctx, record, photo.bottom, photo.path), no, total, l.ink)
  const kicker = role === 'runner' ? 'TU GRUPO' : 'TU BASE'
  const name = role === 'runner' ? 'Sin grupo todavía' : 'Sin base todavía'
  const seal = `<circle cx="300" cy="290" r="100" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="6 6"/>`
  const note = `Cuando el coordi te asigne ${role === 'base' ? 'una base' : 'un grupo'}, aquí estará tu pase dorado con tus compañeros.`
  const body = `
    ${text(56, 82, `${kicker} · ${record.term.name}`, { size: 12, mono: true, spacing: 3, fill: FAINT })}
    ${wrap(name, 22).slice(0, 2).map((row, i) => caps(56, 122 + i * 40, row, 38, l.ink)).join('')}
    ${rule(l, wrap(name, 22).length > 1 ? 184 : 144)}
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

/** One instant photo of a committee: the reader's and the others on cream, whoever coordinates in black and gold; no photo, the tile of their career. */
function teamCard(ctx: PageContext, i: number, person: Sitter, x: number, y: number, side: number, lead: boolean, tint: string, rows: number): string {
  const pad = Math.max(3, Math.round(side * 0.08))
  const nameSize = Math.max(10, Math.round(side * 0.15))
  const w = side + pad * 2
  const h = side + nameSize * rows + pad * 2 + 8
  const tilt = [-4, 3, -2][i % 3]
  const cx = x + w / 2
  const gold = person.is_lead || (lead && person.me)
  const href = person.me && ctx.assets.photo ? ctx.assets.photo : person.photo_path ? ctx.assets.photos?.[person.photo_path] : null
  const initials = (person.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('') || '?').toUpperCase()
  const inner = { x: x + pad, y: y + pad, w: side, h: side }
  const box = `x="${inner.x}" y="${inner.y}" width="${side}" height="${side}" rx="2"`
  const picture = href
    ? `<clipPath id="team${i}"><rect ${box}/></clipPath><image href="${href}" x="${inner.x}" y="${inner.y}" width="${side}" height="${side}" preserveAspectRatio="xMidYMid slice" clip-path="url(#team${i})"/>`
    : careerTile(ctx, i, person.career, initials, inner, tint)
  const name = cardRows(cardName(person))
  const size = fittedSize(name, w - 4, nameSize)
  const fill = gold ? PILOT_GOLD : person.me ? tint : INK
  const foot = y + h - pad - 1 - (rows - name.length) * nameSize * 0.5
  const written = name.map((row, k) => text(cx, foot - (name.length - 1 - k) * nameSize, row, { size, weight: 800, fill, anchor: 'middle', stretch: true })).join('')
  const card = gold
    ? `<linearGradient id="black${i}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#2a2313"/><stop offset="1" stop-color="#0f0c06"/></linearGradient>
       <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#black${i})" stroke="${FOIL[3]}" stroke-width="2.5"/>
       <rect x="${x + 2.4}" y="${y + 2.4}" width="${w - 4.8}" height="${h - 4.8}" rx="2.5" fill="none" stroke="${FOIL[3]}" stroke-opacity=".55" stroke-width=".8"/>`
    : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fffdf7"/>`
  const crown = person.is_lead
    ? `<g transform="translate(${cx} ${y + 2})"><circle r="9" fill="#f4d575" stroke="#0f0c06" stroke-width="2"/><path d="M-5 3.5L-6 -3.5L-2.5 -.5L0 -5L2.5 -.5L6 -3.5L5 3.5Z" fill="#1a1200"/></g>`
    : ''
  return `<g transform="rotate(${tilt} ${cx} ${y + h / 2})">
    <rect x="${x + 2}" y="${y + 6}" width="${w}" height="${h}" rx="4" fill="#000000" opacity=".3"/>
    ${card}${picture}${gold ? `<rect ${box} fill="none" stroke="${FOIL[3]}" stroke-width="1"/>` : ''}${crown}${written}
  </g>`
}

function teamPhotos(ctx: PageContext, people: Sitter[], lead: boolean, tint: string): string {
  const top = 436
  const room = 318
  const gap = 12
  const lines = people.some((person) => cardRows(cardName(person)).length > 1) ? 2 : 1
  let best = { perRow: 3, side: 0 }
  for (let perRow = 2; perRow <= 9; perRow++) {
    const rows = Math.ceil(people.length / perRow)
    const side = Math.min(112, Math.floor(488 / perRow) - 26, Math.floor((room / rows - gap) * (lines > 1 ? 0.68 : 0.76)) - 6)
    if (side > best.side) best = { perRow, side }
  }
  const side = Math.max(34, best.side)
  const pad = Math.max(3, Math.round(side * 0.08))
  const w = side + pad * 2
  const h = side + Math.max(10, Math.round(side * 0.15)) * lines + pad * 2 + 8
  const rows = Math.ceil(people.length / best.perRow)
  const y0 = top + Math.max(0, (room - rows * (h + gap)) / 2)
  return people
    .map((person, i) => {
      const row = Math.floor(i / best.perRow)
      const inRow = Math.min(best.perRow, people.length - row * best.perRow)
      const x = 300 - (inRow * w + (inRow - 1) * gap) / 2 + (i % best.perRow) * (w + gap)
      return teamCard(ctx, i, person, x, y0 + row * (h + gap), side, lead, tint, lines)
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
  const me: Sitter = { full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, is_lead: lead, career: careerOfData(ctx.data), me: true }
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
    ${text(300, 370, name, { size: Math.min(62, Math.round(900 / Math.max(name.length, 1))), weight: 800, fill: lead ? FOIL[3] : '#ffffff', anchor: 'middle', stretch: true })}
    ${teamPhotos(ctx, team, lead, deep)}`
  const l = look(ctx, record)
  const enamel: [string, string] = lead ? ['#342910', '#0b0a07'] : [deep, mixHex(deep, '#000000', 0.45)]
  return page(ctx, { culture: 'general', mrz: l.mrz, enamel, bare: true }, body, no, total, accent)
}

// how many rows fit on a sheet of a letter: the first one carries the title, and the last one the signature
const LETTER_ROWS = { first: { plain: 20, signed: 13 }, next: { plain: 30, signed: 24 } }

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
const letterText = (ctx: PageContext, rows: Row[], y: number, fill: string) =>
  rows.map((row, i) => richRowSvg(row, 56, y + i * 21, LETTER_WIDTH, measureOf(ctx), fill, false)).join('')

/** Where a letter comes from, as its envelope shows it on the screen: a committee (ribbon and logo), a group of careers (gold frame and wax
 * in its colour, with the symbol of the subtheme) or neither (gold wax). */
function letterSeal(ctx: PageContext, record: MemberRecord, letter: Letter, cx: number, cy: number, r: number): { mark: string; name: string | null; ribbon: string | null; framed: boolean } {
  const l = look(ctx, record)
  const host = letter.committee ? committeeOf(letter.committee) : null
  if (host) {
    const gold = committeesOfRecord(record).some((m) => m.key === host.key && m.lead)
    const bare = ctx.assets.logos?.[`${host.key}-bare`]
    const size = r * 1.72
    const logo = !gold && bare ? `<image href="${bare}" x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}"/>` : logoImage(ctx, host.key, gold, cx - size / 2, cy - size / 2, size)
    return { mark: `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${gold ? '#0b0a07' : '#ffffff'}"/>${logo}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${FOIL[3]}" stroke-width="3"/>`, name: host.name, ribbon: committeeInk(host.key, host.ink, host.color), framed: false }
  }
  // the letter of everybody (the coordis and the inductors) is sealed with the logo of the theme: the medal of Mitologías is the whole seal
  const ofAll = letter.kind === 'coordis' || letter.kind === 'from_inductors'
  if (ofAll && isMythology(themeOf(record.term.theme))) {
    const side = r * 2 // the footprint of the wax
    const medal = pieces(ctx).piece(createElement(MythologySeal, { size: side }), cx - side / 2, cy - side / 2, side, side, 0)
    return { mark: `<circle cx="${cx}" cy="${cy + 4}" r="${side / 2}" fill="#000000" opacity=".28"/>${medal}`, name: null, ribbon: null, framed: false }
  }
  const wax = letter.group ? groupInk(record.career) : FOIL[2]
  const id = `wax${++pieceNo}`
  const press = letter.group ? '#ffffff' : '#4a3400'
  const side = r * 1.25
  const symbol = ofAll
    ? `<g opacity=".9">${pieces(ctx).piece(createElement(CultureEmblem, { culture: 'general', size: side }), cx - side / 2, cy - side / 2, side, side, 0, press, wax)}</g>`
    : l.symbol
    ? `<mask id="${id}mark" maskUnits="userSpaceOnUse" x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}"><image href="${assetUrl(l.symbol)}" x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}"/></mask><rect x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}" fill="${press}" opacity=".88" mask="url(#${id}mark)"/>`
    : `<g opacity=".9">${pieces(ctx).piece(createElement(CultureEmblem, { culture: l.culture as never, size: side }), cx - side / 2, cy - side / 2, side, side, 0, press, wax)}</g>`
  const mark = `<radialGradient id="${id}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="${mixHex(wax, '#ffffff', 0.55)}"/><stop offset=".55" stop-color="${wax}"/><stop offset="1" stop-color="${mixHex(wax, '#000000', 0.32)}"/></radialGradient>
    <circle cx="${cx}" cy="${cy + 4}" r="${r}" fill="#000000" opacity=".28"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/><circle cx="${cx}" cy="${cy}" r="${r * 0.76}" fill="none" stroke="#000000" stroke-opacity=".22" stroke-width="3"/>${symbol}`
  return { mark, name: letter.group, ribbon: null, framed: Boolean(letter.group) }
}

/** The letter of everybody (the coordis to the inductors, and an inductor to the coordis) goes in a champagne envelope, as on the screen. */
const isGala = (letter: Letter) => letter.kind === 'coordis' || letter.kind === 'from_inductors'
const CHAMPAGNE = { ground: '#e6d19a', left: '#e8d6a2', right: '#ddc487', bottom: '#f1e4b8', flap: '#f9efcd', edge: '#fffaf0', line: '#b08428', ink: '#57400a', soft: '#7d5f17' }

/** Its folds inside a box, the flap ending at (cx, tip): the foil edge on the flap, the grain of tiny dots and the foil frame. */
function champagneFolds(box: { x: number; y: number; w: number; h: number }, tip: number): string {
  const { x, y, w, h } = box
  const cx = x + w / 2
  const [right, bottom] = [x + w, y + h]
  const id = `gala${++pieceNo}`
  const edge = `stroke="${CHAMPAGNE.edge}" stroke-opacity=".9"`
  const flap = `M${x} ${y}L${cx} ${tip}L${right} ${y}`
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="0" x2="${right}" y2="0">${FOIL.map((c, i) => `<stop offset="${[0, 0.36, 0.6, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
    <pattern id="${id}dots" width="24" height="23" patternUnits="userSpaceOnUse"><circle cx="12" cy="11" r="1.7" fill="#a8842a" opacity=".22"/></pattern>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${CHAMPAGNE.ground}"/>
    <path d="M${x} ${y}L${cx + w * 0.025} ${tip - h * 0.03}L${x} ${bottom}Z" fill="${CHAMPAGNE.left}" ${edge}/><path d="M${right} ${y}L${cx - w * 0.025} ${tip - h * 0.03}L${right} ${bottom}Z" fill="${CHAMPAGNE.right}" ${edge}/>
    <path d="M${x} ${bottom}L${cx} ${tip - h * 0.08}L${right} ${bottom}Z" fill="${CHAMPAGNE.bottom}" ${edge}/>
    <path d="M${x} ${y + 7}L${cx} ${tip + 9}L${right} ${y + 7}Z" fill="#5a3d00" opacity=".14"/><path d="${flap}Z" fill="${CHAMPAGNE.flap}" ${edge}/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}dots)"/>
    <path d="${flap}" fill="none" stroke="url(#${id})" stroke-width="9"/><path d="M${x} ${y + 14}L${cx} ${tip + 14}L${right} ${y + 14}" fill="none" stroke="url(#${id})" stroke-width="1.6"/>
    <rect x="${x + 16}" y="${y + 16}" width="${w - 32}" height="${h - 32}" rx="7" fill="none" stroke="url(#${id})" stroke-width="2.6"/>`
}

/** The laurel round the seal of that letter, of a radius of `r`. */
function laurelAt(ctx: PageContext, cx: number, cy: number, r: number): string {
  const side = (r * 2 * 200) / 112
  return pieces(ctx).piece(createElement(Laurel, { size: side }), cx - side / 2, cy - side / 2, side, side, 0)
}

/** The colour of the envelopes of an induction: the ink of its subtheme, deep. */
const envelopeInk = (ink: string) => mixHex(ink, '#000000', 0.42)

/** A letter nobody has written yet: the whole sheet is its closed envelope, as on the screen, and it says what is waiting. */
function waitingLetter(ctx: PageContext, record: MemberRecord, letter: Letter, to: string, no: number, total: number): string {
  if (isGala(letter)) return waitingGala(ctx, record, letter, to, no, total)
  const l = look(ctx, record)
  const env = envelopeInk(l.ink)
  const light = mixHex(env, '#ffffff', 0.15)
  const seal = letterSeal(ctx, record, letter, 300, 452, 58)
  const edge = `stroke="${GOLD}" stroke-opacity=".45"`
  const body = `
    <rect x="20" y="20" width="560" height="800" rx="12" fill="${env}"/>
    <path d="M20 20L312 420L20 820Z" fill="${env}" ${edge}/><path d="M580 20L288 420L580 820Z" fill="${mixHex(env, '#000000', 0.1)}" ${edge}/>
    <path d="M20 820L300 400L580 820Z" fill="${mixHex(env, '#ffffff', 0.07)}" ${edge}/>
    <path d="M20 26L300 458L580 26Z" fill="#000000" opacity=".22"/><path d="M20 20L300 452L580 20Z" fill="${light}" ${edge}/>
    ${seal.ribbon ? `<rect x="20" y="430" width="560" height="44" fill="${seal.ribbon}"/><path d="M20 435H580M20 469H580" stroke="#ffffff" stroke-opacity=".35"/>` : ''}
    ${seal.framed ? `<rect x="36" y="36" width="528" height="768" rx="6" fill="none" stroke="url(#envfoil)" stroke-width="3"/><rect x="45" y="45" width="510" height="750" rx="3" fill="none" stroke="url(#envfoil)"/>` : ''}
    ${text(300, 84, (seal.name ?? `Carta por llegar · ${record.term.name}`).toUpperCase(), { size: 13, mono: true, spacing: 3.4, fill: GOLD, anchor: 'middle' })}
    <g opacity=".62">${seal.mark}</g><circle cx="300" cy="452" r="68" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-dasharray="5 7" opacity=".7"/>
    ${text(300, 636, `Para ${to}`, { size: Math.min(54, Math.round(760 / Math.max(to.length + 5, 1))), weight: 400, fill: GOLD, anchor: 'middle', script: true })}
    ${text(300, 670, letter.from.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: '#ffffff', anchor: 'middle' })}
    ${text(300, 716, letter.title, { size: 12, weight: 600, fill: ON_NIGHT, anchor: 'middle' })}
    ${lines(300, 746, wrap(emptyLetter(letter.kind, letter.author), 52), 19, { size: 14, italic: true, fill: '#ffffff', anchor: 'middle' })}
    ${text(300, seal.framed ? 784 : 806, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: ON_NIGHT, anchor: 'middle' })}`
  return frame(`${body}${trim(false)}`, `<linearGradient id="envfoil" x1="0" y1="0" x2="1" y2="1">${FOIL.map((c, i) => `<stop offset="${[0, 0.36, 0.58, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`, env)
}

/** The same sheet for the letter of everybody: the champagne envelope, with a faded seal inside its laurel. */
function waitingGala(ctx: PageContext, record: MemberRecord, letter: Letter, to: string, no: number, total: number): string {
  const seal = letterSeal(ctx, record, letter, 300, 452, 56)
  const body = `
    ${champagneFolds({ x: 20, y: 20, w: 560, h: 800 }, 452)}
    ${text(300, 86, `Carta por llegar · ${record.term.name}`.toUpperCase(), { size: 13, mono: true, spacing: 3.4, fill: CHAMPAGNE.soft, anchor: 'middle' })}
    <g opacity=".45">${laurelAt(ctx, 300, 452, 56)}</g>
    <circle cx="300" cy="452" r="57" fill="#f6e6ac"/><g opacity=".36">${seal.mark}</g><circle cx="300" cy="452" r="61" fill="none" stroke="${CHAMPAGNE.soft}" stroke-width="1.6" stroke-dasharray="5 7" opacity=".7"/>
    ${text(300, 636, `Para ${to}`, { size: Math.min(54, Math.round(760 / Math.max(to.length + 5, 1))), weight: 400, fill: CHAMPAGNE.ink, anchor: 'middle', script: true })}
    ${text(300, 670, letter.from.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: CHAMPAGNE.soft, anchor: 'middle' })}
    ${text(300, 716, letter.title, { size: 12, weight: 600, fill: CHAMPAGNE.ink, anchor: 'middle' })}
    ${lines(300, 746, wrap(emptyLetter(letter.kind, letter.author), 52), 19, { size: 14, italic: true, fill: CHAMPAGNE.ink, anchor: 'middle' })}
    ${text(300, 786, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: CHAMPAGNE.soft, anchor: 'middle' })}`
  return frame(`${body}${trim(false)}`, '', CHAMPAGNE.ground)
}

/** One letter of the induction: what was written to this person, opened out of its envelope and signed by its author, on as many sheets as it takes. */
function letterPages(ctx: PageContext, record: MemberRecord, letter: Letter, no: number, total: number): string[] {
  const l = look(ctx, record)
  const { kind, committee, title, group, word } = letter
  const to = letter.addressee ?? readerOf(ctx.data, record).name
  if (!word) return [waitingLetter(ctx, record, letter, to, no, total)]
  const signature = signatureOf(word)
  const signer = signedName(word)
  const names = signer ? wrap(signer, kind === 'coordis' ? 40 : 34).slice(0, 3) : [] // all the coordis sign with several lines
  const env = envelopeInk(l.ink)
  const edge = `stroke="${GOLD}" stroke-opacity=".45"`
  const sheets = letterSheetsOf(ctx, letter)
  return sheets.map((rows, i) => {
    const count = sheets.length > 1 ? ` · HOJA ${i + 1} DE ${sheets.length}` : ''
    const first = i === 0
    const last = i === sheets.length - 1
    const top = first ? 338 : 122
    const bottom = last ? 592 : 736
    const ruled = Array.from({ length: Math.floor((bottom - top) / 21) + 1 }, (_, n) => `<path d="M56 ${top + 6 + n * 21}H544" stroke="${l.ink}" stroke-opacity=".13"/>`).join('')
    const gala = isGala(letter)
    const seal = letterSeal(ctx, record, letter, first ? 300 : 530, first ? (gala ? 122 : 148) : 74, first ? (gala ? 30 : 40) : 24)
    const heading = wrap(title, 44).slice(0, 2)
    const band = `<path d="M13 25Q13 13 25 13H575Q587 13 587 25V74H13Z" fill="${gala ? CHAMPAGNE.ground : env}"/>
    ${text(56, 50, `Carta · ${record.term.name}${count}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: gala ? CHAMPAGNE.soft : GOLD })}
    ${seal.mark}`
    const opening = first && gala
      ? `<clipPath id="envtop"><path d="M13 25Q13 13 25 13H575Q587 13 587 25V248H13Z"/></clipPath>
    <rect x="13" y="248" width="574" height="7" fill="#000000" opacity=".14"/>
    <g clip-path="url(#envtop)">${champagneFolds({ x: 13, y: 13, w: 574, h: 235 }, 142)}</g>
    ${text(300, 56, `Carta · ${record.term.name}${count}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: CHAMPAGNE.soft, anchor: 'middle' })}
    ${laurelAt(ctx, 300, 122, 30)}
    ${seal.mark}
    ${text(300, 204, `Para ${to}`, { size: Math.min(34, Math.round(600 / Math.max(to.length + 5, 1))), weight: 400, fill: CHAMPAGNE.ink, anchor: 'middle', script: true })}
    ${text(300, 224, letter.from.toUpperCase(), { size: 11, mono: true, spacing: 2.6, fill: CHAMPAGNE.soft, anchor: 'middle' })}
    ${heading.map((row, n) => caps(300, 284 + n * 22 + (heading.length > 1 ? -6 : 4), row, 19, l.ink, 'middle')).join('')}
    ${rule(l, 312)}`
      : first
      ? `<clipPath id="envtop"><path d="M13 25Q13 13 25 13H575Q587 13 587 25V248H13Z"/></clipPath>
    <rect x="13" y="248" width="574" height="7" fill="#000000" opacity=".14"/>
    <g clip-path="url(#envtop)"><rect x="13" y="0" width="574" height="248" fill="${env}"/>
    <path d="M13 13L300 150L13 248Z" fill="${env}" ${edge}/><path d="M587 13L300 150L587 248Z" fill="${mixHex(env, '#000000', 0.1)}" ${edge}/><path d="M13 248L300 124L587 248Z" fill="${mixHex(env, '#ffffff', 0.07)}" ${edge}/>
    <path d="M13 18L300 154L587 18Z" fill="#000000" opacity=".2"/><path d="M13 12L300 148L587 12Z" fill="${mixHex(env, '#ffffff', 0.15)}" ${edge}/>
    ${seal.ribbon ? `<rect x="13" y="132" width="574" height="32" fill="${seal.ribbon}"/>` : ''}
    ${seal.framed ? `<rect x="26" y="26" width="548" height="210" rx="5" fill="none" stroke="${FOIL[3]}" stroke-width="2.4"/><rect x="33" y="33" width="534" height="196" rx="3" fill="none" stroke="${FOIL[3]}" stroke-opacity=".6"/>` : ''}
    </g>
    ${text(300, 56, `${seal.name ?? 'Carta'} · ${record.term.name}${count}`.toUpperCase(), { size: 12, mono: true, spacing: 3, fill: GOLD, anchor: 'middle' })}
    ${seal.mark}
    ${text(300, 212, `Para ${to}`, { size: Math.min(40, Math.round(600 / Math.max(to.length + 5, 1))), weight: 400, fill: GOLD, anchor: 'middle', script: true })}
    ${text(300, 242, letter.from.toUpperCase(), { size: 11, mono: true, spacing: 2.6, fill: '#ffffff', anchor: 'middle' })}
    ${heading.map((row, n) => caps(300, 284 + n * 22 + (heading.length > 1 ? -6 : 4), row, 19, l.ink, 'middle')).join('')}
    ${rule(l, 312)}`
      : band
    const signed = last
      ? `${letterSeal(ctx, record, letter, 130, 668, 34).mark}
    ${signature ? text(420, 640, signature, { size: Math.min(44, Math.round(520 / Math.max(signature.length, 1))), weight: 400, anchor: 'middle', script: true }) : ''}
    <path d="M300 660H540" stroke="${LINE}"/>
    ${text(420, 680, signOff(kind, committee, group), { size: 11, fill: MUTED, anchor: 'middle' })}
    ${lines(420, 700, names, 17, { size: names.length > 1 ? 13 : 15, weight: 800, anchor: 'middle' })}`
      : ''
    const body = `${ruled}${opening}
    ${letterText(ctx, rows, top, INK)}
    ${signed}`
    return page(ctx, { ...l, symbol: null, bare: !first || l.bare, plain: true }, body, no + i, total, l.ink)
  })
}

// the part of the page where the stamps fall
const VISA_AREA = { x: 56, y: 158, w: 488, h: 590 }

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
      // the golden check of a stamp that was earned, on its corner
      const [bx, by, br] = [x + side * 0.855, y + side * 0.835, side * 0.12]
      const check = `<circle cx="${bx}" cy="${by}" r="${br + 2.5}" fill="${PAPER}"/><circle cx="${bx}" cy="${by}" r="${br}" fill="${FOIL[1]}" stroke="${FOIL[0]}" stroke-width="1.6"/><path d="M${bx - br * 0.48} ${by + br * 0.02}l${br * 0.32} ${br * 0.32}l${br * 0.66} ${-br * 0.68}" fill="none" stroke="#3a2a02" stroke-width="${br * 0.24}" stroke-linecap="round" stroke-linejoin="round"/>`
      return `<g style="--stamp-ink:${sealInkVar(seed)}">${stamp}</g>${check}`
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
  // the head of the screen: the page and, in a box, how many stamps there are
  const said = wrap(earned === 1 ? word.one : word.many, 10)
  const count = `<rect x="396" y="62" width="148" height="64" rx="11" fill="${l.ink}" fill-opacity=".09" stroke="${l.ink}" stroke-opacity=".35"/>${text(426, 106, String(earned), { size: 36, weight: 800, fill: l.ink, anchor: 'middle', stretch: true })}${said.map((s, n) => text(452, 99 - (said.length - 1) * 7 + n * 14, s.toUpperCase(), { size: 10, mono: true, spacing: 1, fill: INK })).join('')}`
  return page(ctx, l, `${head(`Sellos · ${record.term.name}`, `Página ${index + 1}`, l.ink, l, 320)}${count}<g style="color:${l.ink}">${stamps.join('')}</g>${index === 0 && earned === 0 ? text(300, 744, 'Las páginas en blanco se llenan con el tiempo.', { size: 12, italic: true, fill: MUTED, anchor: 'middle' }) : ''}`, no, total, l.ink)
}

/** The names of the groups of a step of the podium, ALL of them: one to a line, then run together, the letters smaller until they fit. */
export function fitNames(teams: string[], width: number, room: number): { rows: string[]; size: number; step: number } {
  const fit = (rows: string[], size: number) => ({ rows, size, step: size + 3 })
  const across = (size: number) => Math.max(6, Math.floor(width / (size * 0.56)))
  for (let size = 14; size >= 11; size--) {
    const rows = teams.flatMap((team) => wrap(team, across(size)))
    if (rows.length * (size + 3) <= room) return fit(rows, size)
  }
  for (let size = 12; size > 8; size--) {
    const rows = wrap(teams.join(' · '), across(size))
    if (rows.length * (size + 3) <= room) return fit(rows, size)
  }
  return fit(wrap(teams.join(' · '), across(8)), 8)
}

// The closing sheet is a stack of blocks between its head and its foot: the medal takes what the others leave, so no band stays empty.
interface Block {
  h: number
  draw: (y: number) => string
}
const CLOSING_TOP = 158
const CLOSING_BOTTOM = 614
const stack = (blocks: Block[]): string => {
  const room = CLOSING_BOTTOM - CLOSING_TOP
  const tall = blocks.reduce((n, b) => n + b.h, 0)
  const gap = Math.max(4, Math.min(30, (room - tall) / Math.max(blocks.length - 1, 1)))
  let y = CLOSING_TOP + Math.max(0, (room - tall - gap * (blocks.length - 1)) / 2)
  return blocks
    .map((b) => {
      const svg = b.draw(y)
      y += b.h + gap
      return svg
    })
    .join('')
}
const TALLY_INK = { won: INKS[3], lost: INKS[2], draw: FAINT }

/** The closing page: the arrival (the medal or the podium, and the matches won and lost), the seal of the neos and the signature. */
function closingPage(ctx: PageContext, record: MemberRecord, no: number, total: number): string {
  const l = look(ctx, record)
  const { piece } = pieces(ctx)
  const { person } = ctx.data
  const arrival = arrivalOf(ctx.data.results, record.id, record.term.is_current)
  const result = arrival.state === 'announced' ? arrival.result : null
  const matches = result?.matches ?? []
  const place = result?.place ?? null
  const title = arrival.state === 'announced' ? 'Llegada a destino' : arrival.state === 'pending' ? 'Sigue la aventura' : 'Hasta la próxima'
  const mine = ctx.data.context?.find((c) => c.record_id === record.id)
  const service = serviceOf(record.role, arrival, ctx.data.stamps, record.id, mine?.base_name, record.term.name)
  const podium = result && !place ? podiumSteps(result.podium) : []
  const METAL = { 1: FOIL, 2: SILVER, 3: BRONZE } as Record<number, string[]>
  const metalDefs = `<defs>${[1, 2, 3].map((n) => `<linearGradient id="step-${n}" x1="0" y1="0" x2="1" y2=".4">${[2, 1, 3, 1, 2].map((tone, i) => `<stop offset="${[0, 0.32, 0.56, 0.76, 1][i]}" stop-color="${METAL[n][tone]}"/>`).join('')}</linearGradient>`).join('')}</defs>`
  const gilt = { anchor: 'middle' as const, weight: 800, fill: '#3a2a02' }

  const label = (words: string): Block => ({ h: 14, draw: (y) => text(300, y + 11, words, { size: 12, mono: true, spacing: 2.6, fill: FAINT, anchor: 'middle' }) })
  // a long name (a base may have sixty letters) goes on two smaller lines, never off the page
  const named = (words: string): Block => {
    const short = words.length <= 28
    const rows = short ? [words] : wrap(words, 38).slice(0, 2)
    const size = short ? 28 : 20
    return { h: rows.length * (size + 4), draw: (y) => rows.map((row, n) => caps(300, y + size * 0.88 + n * (size + 4), row, size, l.ink, 'middle')).join('') }
  }
  // the steps of the podium: tall, first in the middle. A tie makes the names smaller, never shorter.
  const steps = (heights: number[]): Block => {
    const all = podium.map((p) => {
      const base = heights[p.place - 1] ?? heights[2]
      const names = fitNames(p.teams, 148, base - 70)
      return { ...p, names, h: Math.max(base, 70 + names.rows.length * names.step) }
    })
    const h = Math.max(...all.map((p) => p.h))
    return {
      h,
      draw: (y) =>
        all
          .map((p) => {
            const x = p.place === 1 ? 220 : p.place === 2 ? 56 : 384
            const top = y + h - p.h
            return `<rect x="${x}" y="${top}" width="160" height="${p.h}" rx="10" fill="url(#step-${p.place})"/>${text(x + 80, top + 44, `${p.place}.º`, { ...gilt, size: 36, stretch: true })}${lines(x + 80, top + 70, p.names.rows, p.names.step, { ...gilt, size: p.names.size })}`
          })
          .join(''),
    }
  }
  // the podium of a base, a strip from first to third under its rounds
  const strip = (): Block => {
    const w = (488 - (podium.length - 1) * 8) / podium.length
    const all = podium.map((p) => ({ ...p, names: fitNames(p.teams, w - 10, 62) }))
    const h = Math.max(94, ...all.map((p) => 52 + p.names.rows.length * p.names.step))
    return {
      h,
      draw: (y) =>
        all
          .map((p, i) => {
            const x = 56 + i * (w + 8)
            return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#step-${p.place})"/>${text(x + w / 2, y + 34, `${p.place}.º`, { ...gilt, size: 28, stretch: true })}${lines(x + w / 2, y + 58, p.names.rows, p.names.step, { ...gilt, size: p.names.size })}`
          })
          .join(''),
    }
  }
  const dots = (rounds: number[]): Block => {
    const gap = Math.min(56, 488 / rounds.length)
    const r = Math.min(20, gap / 2 - 3)
    return {
      h: r * 2,
      draw: (y) =>
        rounds
          .map((round, i) => {
            const x = 300 + (i - (rounds.length - 1) / 2) * gap
            return `<circle cx="${x}" cy="${y + r}" r="${r}" fill="#fdf6df" stroke="${FOIL[2]}" stroke-width="2.4"/>${text(x, y + r + r * 0.34, String(round), { size: Math.round(r * 0.95), weight: 800, anchor: 'middle' })}`
          })
          .join(''),
    }
  }
  // the matches won and lost, big and in their own colours, as on the screen
  const score = (): Block => {
    const parts = tallyParts(matches)
    const left = 300 - (parts.length * 164 + (parts.length - 1) * 18) / 2
    return {
      h: 112,
      draw: (y) =>
        parts
          .map((p, i) => {
            const x = left + i * 182
            const ink = TALLY_INK[p.outcome]
            return `<rect x="${x}" y="${y}" width="164" height="112" rx="20" fill="${ink}" fill-opacity=".09" stroke="${ink}" stroke-width="2.4"/>${text(x + 82, y + 68, String(p.count), { size: 62, weight: 800, fill: ink, anchor: 'middle', stretch: true })}${text(x + 82, y + 94, p.word.toUpperCase(), { size: 14, weight: 800, spacing: 3, fill: ink, anchor: 'middle' })}`
          })
          .join(''),
    }
  }
  // the same gold plate as on the screen, while the results are a secret
  const waiting: Block = {
    h: 68,
    draw: (y) =>
      `<rect x="80" y="${y}" width="440" height="68" rx="14" fill="#031538" stroke="${FOIL[2]}" stroke-width="2.4"/><rect x="86" y="${y + 6}" width="428" height="56" rx="9" fill="none" stroke="${FOIL[2]}" stroke-opacity=".45"/><circle cx="120" cy="${y + 34}" r="21" fill="${FOIL[1]}"/>${piece(createElement(Hourglass, { size: 24 }), 108, y + 22, 24, 24, 0, '#3a2a02')}${text(320, y + 31, 'RESULTADOS POR ANUNCIAR', { size: 18, weight: 800, fill: FOIL[1], anchor: 'middle', spacing: 0.6 })}${text(320, y + 51, WAITING_WHEN, { size: 13, fill: '#c7cbdd', anchor: 'middle' })}`,
  }

  // what comes under the medal, in the order of the screen
  const medalled = hasMedal(record.role, arrival, place, service, mine?.team_name)
  const group = service ? null : (result?.team ?? (arrival.state === 'pending' && medalled ? mine?.team_name : null))
  const rest: Block[] = []
  if (service) {
    rest.push(named(service.title))
    const rounds = service.rounds
    if (rounds.length > 8) rest.push(label(roundsText(rounds).toUpperCase()))
    else if (rounds.length) rest.push(label(rounds.length === 1 ? 'TU RONDA' : `TUS ${rounds.length} RONDAS`), dots(rounds))
    if (podium.length) {
      if (record.role === 'base') rest.push(label('PODIO DE LA CARRERA'), strip())
      else rest.push(steps([164, 138, 118])) // low steps: the coordi's medal is the figure of the sheet
    }
  } else if (group) rest.push(named(group))
  if (matches.length) rest.push(score())
  if (arrival.state === 'pending') rest.push(waiting)

  const winners = !service && podium.length > 0
  // the room left for the medal (or the seal), once everything else has its height
  const forMedal = CLOSING_BOTTOM - CLOSING_TOP - rest.reduce((n, b) => n + b.h, 0) - rest.length * 8
  const most = record.role === 'coordinator' ? 270 : 230

  let first: Block
  if (winners) first = steps([250, 200, 164])
  else if (!medalled) {
    const size = Math.max(180, Math.min(280, forMedal))
    first = {
      h: size,
      draw: (y) => piece(createElement(TextSeal, { center: record.term.name, top: arrival.state === 'pending' ? 'Inducción en curso' : 'Inducción completada', bottom: 'Pontificia Universidad Javeriana', size, tilt: 0 }), 300 - size / 2, y, size, size, -4, l.ink, PAPER),
    }
  } else {
    const w = Math.max(112, Math.min(most, (forMedal * 200) / 236))
    const h = (w * 236) / 200
    first = { h, draw: (y) => piece(createElement(ArrivalMedal, { place, teams: result?.teams, size: w, face: service?.face }), 300 - w / 2, y, w, h) }
  }

  const name = callName(person)
  const body = `
    ${head(`Cierre · ${record.term.name}`, title, l.ink, l)}
    ${metalDefs}
    ${stack([first, ...rest])}
    ${piece(createElement(NeosSeal, { size: 118 }), 98, 626, 118)}
    ${text(388, 694, name, { size: Math.min(44, Math.round(400 / Math.max(name.length, 1))), weight: 400, anchor: 'middle', script: true })}
    <path d="M272 708H504" stroke="${LINE}"/>
    ${text(388, 727, `TU FIRMA · ${record.term.name}`, { size: 11, mono: true, spacing: 2.4, fill: FAINT, anchor: 'middle' })}`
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
    ${head('Próxima parada', `INDUCCIÓN ${code}`, INKS[1])}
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
  return frame(`${paperLayer(ctx)}${body}${trim(true)}`, foilDefs + airDefs)
}

/** The last sheet, waiting for the inductions to come: the crest very faint and the places of the stamps to be. */
function blankPage(ctx: PageContext, n: number, no: number, total: number): string {
  const { person } = ctx.data
  const crest = ctx.assets.crest ? `<image href="${ctx.assets.crest}" x="130" y="220" width="340" height="340" opacity=".06"/>` : ''
  const rings = [[170, 200, 62], [420, 252, 62], [196, 590, 62], [418, 642, 62]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-dasharray="5 7" opacity=".55"/>`)
    .join('')
  const title = n === 1 ? `${text(300, 412, 'PÁGINAS PARA TUS PRÓXIMAS INDUCCIONES', { size: 12, mono: true, spacing: 3, fill: INKS[1], anchor: 'middle' })}${rule({}, 430)}` : ''
  return frame(`${paperLayer(ctx)}${crest}${rings}${title}${text(300, 800, `${no} / ${total}`, { size: 10, mono: true, spacing: 3, fill: FAINT, anchor: 'middle' })}<title>${esc(person.full_name)}</title>${trim(true)}`)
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
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86))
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
  // and the one without the name of the committees lived, which is what the seal of an envelope carries
  await Promise.all(data.records.flatMap((r) => committeesOfRecord(r)).filter((m) => hasFileLogo(m.key) && !committeeOf(m.key)?.logoPath).map(async ({ key }) => {
    const d = await dataUrl(bakedLogoUrl(key, false, 'blanco'))
    if (d) logos[`${key}-bare`] = d
  }))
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

/** The grain of the paper of the booklet (public/papel.svg) over the colour of the sheet, drawn once into a picture the pages repeat. */
async function paperTile(): Promise<string | undefined> {
  const grain = await dataUrl('/papel.svg')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 520
  const g = canvas.getContext('2d')
  if (!grain || !g) return undefined
  const img = new Image()
  const drawn = await new Promise<boolean>((resolve) => {
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = grain
  })
  if (!drawn) return undefined
  g.fillStyle = PAPER
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.globalCompositeOperation = 'multiply'
  g.globalAlpha = 0.7 // a soft grain: a sharp one makes the file much heavier
  g.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.9)
}

/** The passport as a PDF (A5, one page per page of the booklet). */
export async function buildPassportPdf(data: MemberPassportData, scale = 1.8): Promise<Blob> {
  const [{ renderToStaticMarkup }, fontModule, scriptModule, photos, logos, stampArt, crest, measure, paper] = await Promise.all([
    import('react-dom/server'),
    import('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?inline'),
    import('@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?inline'),
    loadPhotos(data),
    loadLogos(data),
    loadStampArt(data),
    dataUrl('/crest-simple.svg'),
    letterMeasure(),
    paperTile(),
    embedBadgePictures(), // the pictures inside the medals of the insignias, for the same reason
    embedSealAssets(sealFilesOf(data)), // the seals are pictures turned into ink: an SVG drawn as a picture cannot fetch them itself
  ])
  const svgs = passportPageSvgs({ data, assets: { ...photos, logos, stampArt, paper, crest: crest ?? undefined, measure, font: fontModule.default, script: scriptModule.default }, render: (el) => renderToStaticMarkup(el) })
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
