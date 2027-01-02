import { ChevronLeft, ChevronRight, Fingerprint, Hourglass, List, Plane, Star, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ageOf } from '../lib/birthday'
import { airportCode } from '../lib/flight'
import { committeeOf, committeesOfRecord, type Committee } from '../lib/committees'
import { committeeStampsOf, stampArtOf, stampSheetsOf } from '../lib/committeeStamps'
import CommitteeStamps, { type StampPalette } from './CommitteeStamps'
import { assetUrl, generationPicture, sealedGenerationsOf, initialsOf } from '../lib/seals'
import {
  callName,
  PASSPORT_COVER_ROLE,
  personNumber,
  type PassportContextRow,
  type PassportPerson,
  type PassportPersonRow,
  type PassportRecordRow,
  type PassportRole,
  type PassportStampRow,
  type TermRow,
} from '../lib/passports'
import { useCatalogVersion } from '../lib/catalogStore'
import { CAREERS, careerGroupName, emptyLetter, lettersOf, signatureOf, signedName, signOff, type Careers, type Letter, type PassportWord } from '../lib/passportWords'
import { useScrollLock } from '../lib/scrollLock'
import { indexOf, pageLabel, chapterOf } from '../lib/passportIndex'
import { mrzText, stampTime } from '../lib/stamp'
import { CRUZ_TEXT, diplomaName } from '../lib/insigniaTexts'
import { photoUrl } from '../lib/storage'
import { cultureOf, isMythology, themeOf, type CultureKey } from '../lib/themes'
import { careerKey } from './CareerEmblem'
import { careerPlate, plateFit, shortCareer, medalsOf, type PersonMedal } from '../lib/careers'
import { MEDAL_SIZE } from '../lib/medalSize'
import GroupLogo from './GroupLogo'
import { groupLogoOf } from '../lib/groupLogo'
import { isStampSeen, markStampsSeen } from '../lib/stampSeen'
import CruzClaver from './CruzMedal'
import Insignia from './Insignia'
import LetterEnvelope, { type LetterDress } from './LetterEnvelope'
import LetterReader from './LetterReader'
import NextStop from './NextStop'
import { spotOf, STAMPS_PER_PAGE } from '../lib/visaSpots'
import { ArrivalMedal, ArrivalRoute, NeosSeal } from './Arrival'
import EntryMedal from './EntryMedal'
import { arrivalOf, OUTCOME_WORD, podiumSteps, serviceOf, tallyParts, tallyText, WAITING_WHEN, walkedStops, hasMedal, roundsText, type PassportResult, type RouteStop } from '../lib/arrival'
import FutureLetterEditor from './FutureLetterEditor'
import { nextInduction, writtenOn, type FutureLetter, type FutureLetters } from '../lib/futureLetters'
import PassportWindow, { type PassportShow } from './PassportWindow'
import { committeeColour } from '../lib/committees'
import GenerationSeals from './GenerationSeal'
import WhenPicturesReady from './WhenPicturesReady'
import CommitteeLogo from './CommitteeLogo'
import CultureEmblem, { CultureOrnament } from './CultureEmblem'
import Mrz from './Mrz'
import MythologySeal, { subthemeSymbolFile } from './MythologySeal'
import PassportIndex from './PassportIndex'
import PeoplePortraits from './PeoplePortraits'
import PersonCard from './PersonCard'
import CareerInitials from './CareerInitials'
import Signature from './Signature'
import { CultureSeal, PhotoSeal, SubthemeSeal, TextSeal } from './Seals'
import SongPill from './SongPill'
import SongWindow from './SongWindow'
import { playSong, stopSong } from '../lib/songPlayer'
import Stamp from './Stamp'
import MilestoneSticker from './MilestoneSticker'
import MilestoneSuitcase from './MilestoneSuitcase'
import MilestonesWindow from './MilestonesWindow'
import { earnedCount, FAMILY_NAMES, MILESTONE_COUNT, milestonesOf, suitcasesOf, type Milestone } from '../lib/milestones'

// The passport of an inductor is the passport of THEIR LIFE IN THE INDUCTION, so it is built in two layers:
//   general   the cover and the identity page (the DNI): name, photo, nickname, career, entry and generation; then ONE sheet for the insignia of
//             the career (and one for the other career of a double program) and ONE for the seal of the generation with who is in it.
//             Nothing of any theme, committee, role or partner is there: it is the same for ever. The song is not a page: it floats over all of them.
//   by induction   for every induction they take part in, in its own theme and always in this order: the cover of the induction (its number and
//             its theme), the words of ALL the coordis, the subtheme they got with the group of their career, the words of the coordi of that
//             group, then for each committee its page and the words of its coordi, the group they run with or the base they staff (and who
//             is with them), the visa pages with the stamps and a small generic message each, and the closing page of the induction.
//   then      the letters to your future self that have opened, the secret ticket of the next induction (where a new one is written) and
//             one last sheet that waits for the inductions to come, with nothing after it.
// Everything is read from what the database already stores; nothing here is invented.
export interface MemberRecord extends PassportRecordRow {
  term: TermRow
}

export interface MemberPassportData {
  person: PassportPerson
  records: MemberRecord[] // the induction that is open first
  stamps: PassportStampRow[] // the ones kept for ever plus the ones of the Carrera that is running
  context: PassportContextRow[]
  people?: PassportPersonRow[] // the group, committee and generation mates with their photo (migration 0072; empty before it)
  words?: PassportWord[] // the ones this person may read (the database decides)
  careers?: Careers // to say the group of a career in the letters
  future?: FutureLetters | null // the letters to their future self (migration 0076; null before it)
  results?: PassportResult[] | null // the arrival of each record (migration 0077; null before it)
}

export const PER_PAGE = STAMPS_PER_PAGE
export const MIN_VISA_PAGES = 2 // the pages of an induction that wait for its stamps
export const BLANK_PAGES = 2 // what waits at the end: the secret ticket of the next induction and the last sheet, for the ones to come

export const STAMP_WORD: Record<PassportRole, { one: string; many: string; verb: string }> = {
  runner: { one: 'base visitada', many: 'bases visitadas', verb: 'Visitaste' },
  base: { one: 'cruce atendido', many: 'cruces atendidos', verb: 'Atendiste' },
  coordinator: { one: 'Carrera coordinada', many: 'Carreras coordinadas', verb: 'Coordinaste' },
}

export type VisaSlot =
  | { key: string; kind: 'entry'; term: string; culture: CultureKey; theme: string }
  | { key: string; kind: 'coordinated'; event: string; culture: CultureKey; theme: string; at: string }
  | { key: string; kind: 'stamp'; stamp: PassportStampRow }

/** What goes on the visa pages of one induction: its entry visa and a stamp for everything they did in it. */
export function visaSlotsOf(record: MemberRecord, stamps: PassportStampRow[], records: MemberRecord[]): VisaSlot[] {
  const culture = cultureOf(record.term.theme, record.culture).key
  const mine = stamps
    .filter((s) => (record.role === 'coordinator' ? s.kind === 'coordinated' && s.record_id === record.id : s.record_id === record.id))
    .sort((a, b) => a.stamped_at.localeCompare(b.stamped_at) || a.round_number - b.round_number)
  return [
    { key: `entry-${record.id}`, kind: 'entry', term: record.term.name, culture, theme: record.term.theme },
    ...mine.map<VisaSlot>((s) => {
      const of = records.find((r) => r.id === s.record_id) ?? record
      return s.kind === 'coordinated'
        ? { key: `${s.record_id}-${s.event_id ?? s.event_name}`, kind: 'coordinated', event: s.event_name, culture: cultureOf(of.term.theme, of.culture).key, theme: of.term.theme, at: s.stamped_at }
        : { key: `${record.id}-${s.event_id ?? s.event_name}-${s.kind}-${s.round_number}`, kind: 'stamp', stamp: s }
    }),
  ]
}

/** How many visa pages an induction has: the ones its stamps need, and never fewer than the empty ones that wait. */
export const visaPagesFor = (slots: number, per = PER_PAGE, min = MIN_VISA_PAGES) => Math.max(min, Math.ceil(slots / per))

/** A small generic message under each visa: the same for everybody, so it says nothing about the person, only what the stamp means. */
const RUN_NOTES = ['Primera base: ya rompiste el hielo', 'Tu grupo le va cogiendo el ritmo', 'Cada base suma a la historia', 'Ya vas por buen camino', 'La meta se siente cerca', 'Una más para la colección']
const BASE_NOTES = ['Tu primer cruce: bienvenida al juego', 'Los grupos ya te conocen', 'Cada cruce deja una historia', 'Atendiendo como los grandes', 'Una más para la colección']
export function visaNote(slot: VisaSlot, position: number, role: PassportRole): string {
  if (slot.kind === 'entry') return 'Atrio · tu primera llegada'
  if (slot.kind === 'coordinated') return 'Una Carrera más a tu nombre'
  const list = role === 'base' ? BASE_NOTES : RUN_NOTES
  return list[Math.min(Math.max(position - 1, 0), list.length - 1)]
}

export type PageSpec =
  | { kind: 'dni' }
  | { kind: 'insignias'; medals: PersonMedal[] } // one sheet with every medal of the person
  | { kind: 'generation' }
  | { kind: 'committees'; index: number; count: number }
  | { kind: 'suitcase'; index: number; count: number } // the stickers of the milestones earned
  | { kind: 'induction'; record: MemberRecord }
  | { kind: 'subtheme'; record: MemberRecord }
  | { kind: 'committee'; record: MemberRecord; committee: string; lead: boolean }
  | { kind: 'team'; record: MemberRecord }
  | { kind: 'letter'; record: MemberRecord; letter: Letter }
  | { kind: 'visa'; record: MemberRecord; index: number; slots: VisaSlot[] }
  | { kind: 'closing'; record: MemberRecord }
  | { kind: 'past'; letter: FutureLetter } // a letter to their future self that has opened
  | { kind: 'blank'; n: number }

/** The inks of the committee stamps on the paper of the screen: the colour of the committee, deeper; who coordinated it gets a golden medal. */
const STAMP_SCREEN: StampPalette = {
  ink: (c) => `color-mix(in srgb, ${committeeColour(c.key, c.ink, c.color)} 78%, var(--text))`,
  medal: { foil: ['var(--foil-a)', 'var(--foil-b)', 'var(--foil-c)', 'var(--foil-d)'], face: 'var(--medal-face)', ink: 'var(--medal-ink)', deep: 'var(--medal-deep)' },
  gold: 'var(--stamp-gold)',
  paper: 'var(--surface)',
  faint: 'var(--text-faint)',
  line: 'var(--border-strong)',
}

/** The career of the person is one for their whole life in the induction (0043); before it, the one of their latest induction. */
export const careerOfData = (data: MemberPassportData) => data.person.career?.trim() || data.records[0]?.career || ''

/** The medals of the sheet of the insignias: the one of the career and, in a double program, the one of the other career. */
export function medalSheetsOf(data: MemberPassportData): PersonMedal[] {
  const career = careerOfData(data)
  const medals = medalsOf(career, data.person.second_career)
  return medals.length ? medals : career ? [{ career, other: false }] : []
}

/** The people with whom this person shares their group or their base in that induction. Before migration 0072 only the names are known. */
export function matesOf(data: MemberPassportData, record: MemberRecord): PassportPersonRow[] {
  const people = (data.people ?? []).filter((p) => p.kind === 'partner' && p.record_id === record.id)
  if (people.length) return people
  return (contextOf(data, record)?.partners ?? []).map((name) => ({ kind: 'partner', record_id: record.id, committee: null, person_id: name, full_name: name, nickname: null, photo_path: null, is_lead: false }))
}
/** Who is in one committee of that induction (not the person), the ones who coordinate it first. */
export const committeeMatesOf = (data: MemberPassportData, record: MemberRecord, key: string | null) =>
  (data.people ?? []).filter((p) => p.kind === 'committee' && p.record_id === record.id && p.committee === key).sort((a, b) => Number(b.is_lead) - Number(a.is_lead) || callName(a).localeCompare(callName(b), 'es'))
/** Who belongs to the same generation as this person. */
/** «Somos 9 peluches»; with two generations their names do not fit in the sentence, so only the number. */
export const generationCount = (generation: string | undefined, count: number) =>
  `Somos ${count}${generation && !generation.includes('/') ? ` ${generation.toLocaleLowerCase('es')}` : ''}`

export const generationMatesOf = (data: MemberPassportData) => (data.people ?? []).filter((p) => p.kind === 'generation').sort((a, b) => callName(a).localeCompare(callName(b), 'es'))

/** What the reader of the letters is called and the group of their career in that induction. */
export const readerOf = (data: MemberPassportData, record: MemberRecord) => ({
  name: data.person.nickname?.trim() || data.person.full_name.split(' ')[0],
  group: careerGroupName(record.career, data.careers ?? CAREERS),
  coordis: (data.people ?? []).filter((p) => p.kind === 'career' && p.record_id === record.id).map((p) => ({ id: p.person_id, name: callName(p) })),
})

/** The pages of the booklet in order: the identity page, the collection of committee stamps, then three or more pages for each induction, then the blank ones. */
export function pageSpecsOf(data: MemberPassportData): PageSpec[] {
  const specs: PageSpec[] = [{ kind: 'dni' }]
  const medals = medalSheetsOf(data)
  if (medals.length) specs.push({ kind: 'insignias', medals }) // one sheet: every medal, and the story of the Cruz behind its card
  specs.push({ kind: 'generation' }) // the seal of the generation and who is in it
  stampSheetsOf(data.records).forEach((_, index, all) => specs.push({ kind: 'committees', index, count: all.length })) // their collection of committee stamps
  suitcasesOf(milestonesOf(data)).forEach((_, index, all) => specs.push({ kind: 'suitcase', index, count: all.length })) // the milestones earned with time; all of them are in a window
  for (const record of data.records) {
    const slots = visaSlotsOf(record, data.stamps, data.records)
    specs.push({ kind: 'induction', record })
    const letters = lettersOf(record, data.words ?? [], readerOf(data, record))
    const write = (list: Letter[]) => list.forEach((letter) => specs.push({ kind: 'letter', record, letter }))
    write(letters.general.filter((l) => l.kind === 'coordis' || l.kind === 'from_inductors')) // the words of all the coordis; for a coordi, the ones of the inductors to them
    specs.push({ kind: 'subtheme', record })
    write(letters.general.filter((l) => l.kind === 'to_group' || l.kind === 'from_group')) // the words of the coordi of their group of careers
    committeesOfRecord(record).forEach((m) => { // who was in no committee has no sheet: the collection already shows them all
      specs.push({ kind: 'committee', record, committee: m.key, lead: m.lead })
      write(letters.byCommittee[m.key] ?? [])
    })
    specs.push({ kind: 'team', record })
    for (let i = 0; i < visaPagesFor(slots.length); i++) specs.push({ kind: 'visa', record, index: i, slots: slots.slice(i * PER_PAGE, (i + 1) * PER_PAGE) })
    specs.push({ kind: 'closing', record }) // the last page of the induction
  }
  for (const letter of data.future?.letters ?? []) if (letter.opened && letter.message) specs.push({ kind: 'past', letter })
  for (let n = 0; n < BLANK_PAGES; n++) specs.push({ kind: 'blank', n })
  return specs
}

export const contextOf = (data: MemberPassportData, record: MemberRecord) => data.context.find((c) => c.record_id === record.id)
/** The golden stamp with a photo: the group a runner runs with, or the base an inductor staffs (null for the rest). */
export function photoSealOf(record: MemberRecord, ctx: PassportContextRow | undefined): { path: string | null; top: string; bottom: string } | null {
  if (record.role === 'runner' && ctx?.team_name) return { path: ctx.team_photo_path, top: 'Tu grupo', bottom: ctx.team_name }
  if (record.role === 'base' && ctx?.base_name) return { path: ctx.base_photo_path ?? null, top: 'Tu base', bottom: ctx.base_name }
  return null
}

const NEUTRAL = { '--culture-ink': 'var(--ink-1)' } as CSSProperties
/** The cover of an induction belongs to the theme as a whole: gold on navy, whatever subtheme the person got. */
const WHOLE_THEME = { '--culture-ink': 'var(--on-hero-gold)' } as CSSProperties
/** The identity page is printed in the colour of the group of careers: the raw colour for the drawings and a deeper one for the letters, so a light group (yellow) still reads on the paper. */
const groupStyle = (colour: string) => ({ '--group-ink': colour, '--culture-ink': `color-mix(in srgb, ${colour} 52%, var(--text))` }) as CSSProperties
const inkOf = (culture: { ink: number }) => ({ '--culture-ink': `var(--ink-${culture.ink})` }) as CSSProperties

export default function MemberPassport({ data, startOpen = false, startPage = 0, onSeal }: { data: MemberPassportData; startOpen?: boolean; startPage?: number; onSeal?: (message: string) => Promise<void> }) {
  useCatalogVersion() // the names of the committees and of the groups of careers arrive with the catalog
  const { person } = data
  // closed: the cover waits in the page · opening: the cover turns · open: the passport takes the WHOLE screen until it is closed again
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>(startOpen ? 'open' : 'closed')
  const [page, setPage] = useState(startPage)
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const [shown, setShown] = useState<PassportShow | null>(null) // whatever was tapped, big in its window
  const [indexOpen, setIndexOpen] = useState(false)
  const [albumOpen, setAlbumOpen] = useState(false) // the window with all the milestones
  const [songOpen, setSongOpen] = useState(false) // the window of the song
  const [reading, setReading] = useState(false) // the letter of this page, out of its envelope
  const [writing, setWriting] = useState(false) // the letter to their future self
  useEffect(() => () => stopSong(), []) // the song stops when the passport is closed
  const swipe = useRef<number | null>(null)
  useScrollLock(shown !== null || phase === 'open')

  useEffect(() => {
    if (phase === 'opening') {
      const t = window.setTimeout(() => setPhase('open'), 720)
      return () => window.clearTimeout(t)
    }
  }, [phase])

  const specs = pageSpecsOf(data)
  const pages = specs.length
  const spec = specs[Math.min(page, pages - 1)]
  // the career of the person is one for their whole life in the induction (0043); before it, the one of their latest induction
  const career = careerOfData(data)
  const secondCareer = person.second_career?.trim() || ''
  const inductions = person.inductions ?? null // migration 0044: how many inductions they have taken part in

  const go = (to: number) => {
    const next = Math.min(Math.max(to, 0), pages - 1)
    if (next === page) return
    setDir(next > page ? 'next' : 'prev')
    setPage(next)
    setShown(null)
    setAlbumOpen(false)
    setSongOpen(false)
    setReading(false)
    setWriting(false)
  }
  const close = useCallback(() => {
    setAlbumOpen(false)
    setSongOpen(false)
    setReading(false)
    setWriting(false)
    stopSong()
    setShown(null)
    setIndexOpen(false)
    setPhase('closed')
  }, [])
  const sections = indexOf(specs)
  const current = Math.min(page, pages - 1)
  const chapter = chapterOf(spec)

  // Esc: closes what is on top (a window closes itself, then the index, then the passport); the arrows turn the page. It listens before the
  // windows do, so one Escape never closes a window and what is under it
  useEffect(() => {
    if (phase !== 'open') return
    const onKey = (e: KeyboardEvent) => {
      if (reading || writing) {
        // the arrows do not turn the page under a letter
        if (e.key !== 'Escape') return
        setReading(false)
        setWriting(false)
      } else if (shown !== null || albumOpen || songOpen) return
      else if (e.key === 'Escape') {
        if (indexOpen) setIndexOpen(false)
        else close()
      } else if (!indexOpen && e.key === 'ArrowRight') go(page + 1)
      else if (!indexOpen && e.key === 'ArrowLeft') go(page - 1)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })
  const openPerson = (eyebrow: string, blank?: (person: PassportPersonRow) => ReactNode) => (m: PassportPersonRow) =>
    setShown({ eyebrow, title: callName(m), subtitle: callName(m) === m.full_name ? undefined : m.full_name, kind: 'person', piece: <PersonCard person={m} blank={blank?.(m)} /> })

  const openMilestone = (m: Milestone) =>
    setShown({
      eyebrow: `Hito · ${FAMILY_NAMES[m.family]}`,
      title: m.name,
      subtitle: m.times.length > 1 ? `Lo ganaste ${m.times.length} veces: ${m.times.filter(Boolean).join(', ')}` : m.earned ? (m.term ? `Lo ganaste en ${m.term}` : 'Ya es tuyo') : `Por ganar${m.need > 1 ? ` · ${m.have} de ${m.need}` : ''}`,
      kind: 'seal',
      piece: <MilestoneSticker milestone={m} named size={230} />,
      note: <p className="slot-note">{m.earned ? m.what : m.how}</p>,
    })

  const openCommittee = (c: Committee, lead: boolean) => {
    const history = committeeStampsOf(data.records).filter((x) => x.committee === c.key).map((x) => (x.lead ? `${x.term} (coordi)` : x.term))
    setShown({
      eyebrow: 'Comité',
      title: c.name,
      subtitle: history.length ? `Tu historia: ${history.join(' · ')}` : 'Todavía no has estado en él',
      kind: 'seal',
      piece: <CommitteeLogo committee={c.key} gold={lead} size={220} />,
      accent: committeeColour(c.key, c.ink, c.color),
      note: (
        <>
          {c.phrase && <em>{c.phrase}</em>}
          {c.description}
        </>
      ),
    })
  }

  // ---- the pages ----
  let content: ReactNode
  let articleStyle: CSSProperties = NEUTRAL
  let articleClass = ''
  let ornament: CultureKey = 'general'
  let symbol: string | null = null // the watermark of a subtheme with a medal of its own
  let letter: ReactNode = null // the letter that was taken out of its envelope
  // The lines of the passport itself, for the cover and every general page: it is the passport of their whole life in the induction, so they
  // name no induction. Only the pages of one induction write its number and theme.
  const passportLines: [string, string] = [`P<PUJ<<${mrzText(person.full_name, 23)}`, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`.padEnd(30, '<').slice(0, 30)]
  let footer = passportLines

  if (spec.kind === 'dni') {
    const generation = person.generation?.trim()
    const joined = person.joined_term?.trim()
    const age = ageOf(person.birth_date)
    const logo = groupLogoOf(career, CAREERS)
    const nickname = person.nickname?.trim()
    const url = photoUrl(person.photo_path)
    articleStyle = groupStyle(logo.colour)
    articleClass = ' dni-leaf'
    ornament = 'general'
    content = (
      <>
        {/* the photo is the protagonist, whole (a short phone narrows it over its own blur), with the names on it */}
        <div className="dni-hero">
          {url ? (
            <img src={url} alt={`Foto de ${person.full_name}`} />
          ) : (
            <>
              {/* without a photo: the campus printed in the colour of the group, and the initials in relief inside two rings */}
              <img className="dni-hero-campus" src="/campus-800.jpg" alt="" />
              <span className="dni-hero-monogram" aria-hidden="true"><i><b>{initialsOf(person.full_name)}</b></i></span>
            </>
          )}
          <p className="dni-hero-uni mono">Pontificia Universidad Javeriana</p>
          <div className="dni-hero-name">
            <p className={`dni-hero-nick${nickname ? '' : ' empty'}`}>{nickname || 'Sin apodo'}</p>
            <h2>{person.full_name}</h2>
          </div>
        </div>
        {/* the group they belong to rides the edge of the photo: it costs the sheet no room; the careers are told by the insignias */}
        {career && (
          <p className="dni-group">
            <i aria-hidden="true" />
            {logo.name ?? shortCareer(career)}
          </p>
        )}
        <div className="leaf-body dni-page">
          <div className="dni-data">
            {/* the logo of the group, faint, exactly behind the four figures */}
            <span className="dni-mark" aria-hidden="true"><GroupLogo career={career} size={300} /></span>
            <dl className="dni-stats">
            <div><dt>Ingresó</dt><dd>{joined || 'Por definir'}</dd></div>
            <div><dt>Generación</dt><dd>{generation || 'Por definir'}</dd></div>
            {inductions !== null && <div><dt>Inducciones</dt><dd className="inductions-count">{inductions}</dd></div>}
            <div><dt>Edad</dt><dd>{age === null ? 'Por definir' : `${age} años`}</dd></div>
            </dl>
          </div>
          <div className="dni-code">
            <span className="dni-bars" aria-hidden="true" />
            <span className="dni-line">
              <span className="dni-user mono">@{person.username}</span>
              <span className="dni-number mono">{personNumber(person.id, person.birth_date)}</span>
            </span>
          </div>
        </div>
      </>
    )
  } else if (spec.kind === 'insignias') {
    // every medal of the person on one sheet, hung from a golden rail; where they come from is a card that opens the story of the Cruz
    const several = spec.medals.length > 1
    articleClass = ' insignias-leaf'
    content = (
      <>
        <span className="insignia-frame" aria-hidden="true" />
        <header className="leaf-head insignias-head">
          <div className="grow">
            <h2 className="leaf-title">{several ? 'Tus insignias' : 'Tu insignia'}</h2>
            <p className="insignias-of">de {diplomaName(person.full_name)}</p>
          </div>
        </header>
        <div className="leaf-body insignias-body">
          <ul className={`medal-rail${several ? '' : ' solo'}`}>
            {spec.medals.map((m) => {
              const plate = careerPlate(m.career || 'Ingeniería')
              return (
                <li key={m.career}>
                  <button type="button" className="seal-btn insignia-big" aria-haspopup="dialog" aria-label={m.other ? 'Ver tu otra insignia en grande' : 'Ver tu insignia de la carrera en grande'} onClick={() => setShown({ eyebrow: m.other ? 'Tu otra insignia' : 'Tu insignia', title: m.career || 'Ingeniería', subtitle: 'Insignia de la carrera', kind: 'medal', piece: <Insignia career={m.career} size={MEDAL_SIZE.zoom} /> })}>
                    <Insignia career={m.career} size={MEDAL_SIZE.sheet} />
                  </button>
                  <p className="medal-plate">
                    <small>{plate.kind}</small>
                    <strong className={plateFit(plate.name).narrow ? 'narrow' : undefined} style={{ '--word': plateFit(plate.name).word, '--cap': plateFit(plate.name).long ? '.9rem' : '1.2rem' } as CSSProperties}>{plate.name}</strong>
                  </p>
                </li>
              )
            })}
          </ul>
          <button type="button" className="cruz-card" aria-haspopup="dialog" onClick={() => setShown({ eyebrow: several ? 'De dónde vienen' : 'De dónde viene', title: 'Cruz San Pedro Claver', subtitle: 'Pontificia Universidad Javeriana', kind: 'medal', piece: <CruzClaver size={MEDAL_SIZE.zoom} />, story: CRUZ_TEXT.map((p, i) => <p key={i}>{p}</p>) })}>
            <CruzClaver size={MEDAL_SIZE.thumb} />
            <span className="cruz-card-text">
              <small>{several ? 'De dónde vienen' : 'De dónde viene'}</small>
              <strong>Cruz San Pedro Claver</strong>
              <em>Conocer su historia</em>
            </span>
          </button>
        </div>
      </>
    )
  } else if (spec.kind === 'generation') {
    // the seal of the generation and who else is in it
    const generation = person.generation?.trim()
    const sealed = sealedGenerationsOf(generation)
    const folk: (PassportPersonRow & { me?: boolean })[] = [{ kind: 'generation', record_id: null, committee: null, person_id: person.id, full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, is_lead: false, career, second_career: secondCareer, me: true }, ...generationMatesOf(data)]
    const seal = (size: number) =>
      sealed.length > 0 ? <GenerationSeals generation={generation} size={size} wide /> : generation ? <TextSeal center={generation} top="Generación" bottom="Inducción Javeriana" size={size} tilt={-3} /> : <span className="slot-ghost big" aria-hidden="true"><b>GENERACIÓN</b></span>
    // the page of a yearbook, in the colour of the generation's seal: a band with its name, the seal riding on its edge and everybody's photo
    const first = sealed[0]
    const tint = first?.color ?? first?.logo?.tone ?? `var(--ink-${first?.ink ?? 1})`
    const own = first && !first.shape ? first.logo : undefined // one generation with its own logo: the disc is made for it
    articleStyle = { '--gen': tint, '--culture-ink': tint } as CSSProperties
    articleClass = ' yearbook'
    const blank = (m: PassportPersonRow) => <CareerInitials name={m.full_name} career={m.career} fallback={tint} /> // who has no photo: their career colour
    const size = sealed.length > 1 ? 104 : 120 // the seal is what tells the generation: the page gives it room
    content = (
      <>
        <header className="leaf-head year-band">
          <div className="grow">
            <p className="doc-kicker">Tu generación</p>
            <h2 className="leaf-title">{generation || 'Por definir'}</h2>
          </div>
        </header>
        <div className={`year-disc${sealed.length > 1 ? ' two' : own ? (own.round ? ' round' : `${own.pill ? ' pill' : ''} own`) : ''}`} style={own?.round ? ({ '--fit': own.round.fit, '--lift': own.round.lift ?? 0 } as CSSProperties) : undefined}>
          {generation ? (
            <WhenPicturesReady urls={sealed.flatMap((g) => { const file = generationPicture(g); return file ? [assetUrl(file)] : [] })} height={size}>
              <button type="button" className="seal-btn" aria-haspopup="dialog" aria-label="Ver el sello de tu generación" onClick={() => setShown({ eyebrow: 'Sello de tu generación', title: generation, subtitle: 'Quienes entraron contigo a la inducción', kind: 'seal', piece: seal(sealed.length > 1 ? 132 : 250) })}>
                {seal(size)}
              </button>
            </WhenPicturesReady>
          ) : (
            seal(size)
          )}
        </div>
        <div className="leaf-body generation-page">
          {generation ? (
            <>
              <PeoplePortraits people={folk} size="s" blank={blank} onOpen={openPerson('Tu generación', blank)} />
              {folk.length === 1
                ? <p className="muted team-note">Eres la primera persona de tu generación en la app.</p>
                : <p className="year-count">{generationCount(generation, folk.length)}</p>}
            </>
          ) : (
            <p className="muted team-note">Cuando el coordi te ponga en una generación, aquí estará su sello y quienes son de ella.</p>
          )}
        </div>
      </>
    )
  } else if (spec.kind === 'committees') {
    articleClass = ' stamps-leaf'
    content = (
      <>
        <header className="leaf-head stamps-head">
          <div className="grow">
            <p className="doc-kicker">Tu colección{spec.count > 1 ? ` · ${spec.index + 1} de ${spec.count}` : ''}</p>
            <h2 className="leaf-title">Tus comités</h2>
          </div>
        </header>
        <div className="leaf-body committee-stamps">
          <CommitteeStamps sheet={stampSheetsOf(data.records)[spec.index]} palette={STAMP_SCREEN} art={stampArtOf} onOpen={openCommittee} />
        </div>
      </>
    )
  } else if (spec.kind === 'suitcase') {
    articleClass = ' stamps-leaf'
    const milestones = milestonesOf(data)
    content = (
      <>
        <header className="leaf-head milestones-head">
          <div className="grow">
            <p className="doc-kicker">Tu equipaje{spec.count > 1 ? ` · ${spec.index + 1} de ${spec.count}` : ''}</p>
            <h2 className="leaf-title">Tus hitos</h2>
          </div>
          <p className="milestones-count">
            <strong>{earnedCount(milestones)}</strong> de {MILESTONE_COUNT}
          </p>
        </header>
        <div className="leaf-body suitcase-body">
          <MilestoneSuitcase stickers={suitcasesOf(milestones)[spec.index]} initials={initialsOf(diplomaName(person.full_name))} onOpen={openMilestone} />
          <button type="button" className="all-milestones" aria-haspopup="dialog" onClick={() => setAlbumOpen(true)}>
            Ver los {MILESTONE_COUNT} hitos
          </button>
        </div>
      </>
    )
  } else if (spec.kind === 'induction' || spec.kind === 'subtheme' || spec.kind === 'committee' || spec.kind === 'team' || spec.kind === 'letter' || spec.kind === 'visa' || spec.kind === 'closing') {
    const record = spec.record
    const theme = themeOf(record.term.theme)
    const culture = cultureOf(record.term.theme, record.culture)
    const committee = committeeOf(spec.kind === 'committee' ? spec.committee : record.committee)
    const lead = spec.kind === 'committee' ? spec.lead : Boolean(record.committee_lead)
    const ctx = contextOf(data, record)
    const role = record.role
    articleStyle = inkOf(culture)
    articleClass = ` culture-${culture.key}`
    ornament = culture.key
    symbol = subthemeSymbolFile(record.term.theme, culture.key)
    if (symbol) articleClass += ' mythic'
    footer = [`P<PUJ<<${mrzText(person.full_name, 23)}`, `${mrzText(record.term.name, 8).replace(/<+$/, '')}<<${mrzText(theme.name, 10).replace(/<+$/, '')}`.padEnd(30, '<').slice(0, 30)]
    if (spec.kind === 'induction') {
      // the cover of the induction: its number and its theme, the same for everybody who took part. It stands for the whole theme, so it wears
      // none of the person's subtheme: always the navy and the gold of its seal
      articleStyle = WHOLE_THEME
      articleClass = ' theme-page'
      ornament = 'general'
      symbol = null
      content = (
        <div className="leaf-body theme-cover">
          <p className="theme-kicker mono">Inducción</p>
          <p className="theme-number">{record.term.name}</p>
          <span className="theme-rule" aria-hidden="true">
            <i />
            <Star size={12} fill="currentColor" />
            <i />
          </span>
          <div className="theme-medallion">
            <button type="button" className="seal-btn" aria-haspopup="dialog" aria-label="Ver el sello de la temática" onClick={() => setShown({ eyebrow: 'Sello de la temática', title: theme.name, subtitle: `Carrera ${record.term.name}`, kind: 'seal', piece: isMythology(theme) ? <MythologySeal size={270} /> : <CultureEmblem culture="general" size={220} />, accent: 'var(--pass-navy)' })}>
              {isMythology(theme) ? <MythologySeal size={220} /> : <CultureEmblem culture="general" size={150} />}
            </button>
          </div>
          <p className="theme-label mono">Temática</p>
          <h2 className="theme-name">{theme.name}</h2>
          <p className="theme-role mono">{PASSPORT_COVER_ROLE[role]}</p>
        </div>
      )
    } else if (spec.kind === 'subtheme') {
      const group = readerOf(data, record).group
      if (symbol) articleClass += ' subtheme-leaf' // the medal's own sheet: navy and gold, with a banner in the colour of the subtheme
      const seal = (size: number, tilt: number) => <SubthemeSeal culture={culture.key} theme={record.term.theme} top={`Cultura ${culture.name}`} bottom={`Te tocó · ${record.term.name}`} size={size} tilt={tilt} />
      const sheet = (
        <>
          <header className="leaf-head member-head">
            <CultureEmblem culture={culture.key} size={62} className="head-emblem" />
            <div className="grow">
              <p className="doc-kicker">Tu subtemática · {record.term.name}</p>
              <h2 className="leaf-title">{culture.name}</h2>
            </div>
          </header>
          <div className="leaf-body subtheme-page">
            <div className="subtheme-seal">
              <button type="button" className="seal-btn" aria-haspopup="dialog" aria-label="Ver el sello de tu cultura" onClick={() => setShown({ eyebrow: 'La cultura que te tocó', title: culture.name, subtitle: `Inducción ${record.term.name}`, kind: 'seal', piece: seal(250, 0), accent: `var(--ink-${culture.ink})`, note: culture.myth })}>
                {seal(symbol ? 244 : 224, -3) /* the medal of Mitologías stands straight; only the ring stamp leans */}
              </button>
            </div>
            <div className="pp-career">
              <GroupLogo career={record.career} size={104} gold={Boolean(symbol)} />
              <p className="alias-name">{group ?? record.career}</p>
            </div>
          </div>
        </>
      )
      content = symbol ? <div className="pp-banner">{sheet}</div> : sheet
    } else if (spec.kind === 'committee') {
      // the sheet that reveals the committee of the induction: all of it in the colour of the committee (black and gold for who coordinated it),
      // its logo, its name and the team as instant photos, with the person among them. Its story opens by tapping the logo
      const crew = committeeMatesOf(data, record, committee?.key ?? null)
      const me: PassportPersonRow & { me: boolean } = { kind: 'committee', record_id: record.id, committee: committee?.key ?? null, person_id: person.id, full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, is_lead: lead, career, second_career: secondCareer, me: true }
      const leads = crew.filter((m) => m.is_lead)
      const others = crew.filter((m) => !m.is_lead)
      const team = lead ? [me, ...leads, ...others] : [...leads, me, ...others] // who coordinates first
      const current = record.term.is_current
      const kicker = lead ? `${current ? 'Coordinas' : 'Coordinaste'} en ${record.term.name}` : `En ${record.term.name} ${current ? 'eres' : 'fuiste'} de`
      articleStyle = { '--committee': committee ? committeeColour(committee.key, committee.ink, committee.color) : 'var(--ink-1)' } as CSSProperties
      articleClass = ` committee-colour${lead ? ' lead' : ''}`
      ornament = 'general'
      symbol = null
      content = (
        <div className="leaf-body committee-page">
          <p className="committee-kicker-line mono">{kicker}</p>
          {committee && (
            <div className="committee-emblem">
              <button type="button" className="seal-btn" aria-haspopup="dialog" aria-label={`Conocer el comité ${committee.name}`} onClick={() => openCommittee(committee, lead)}>
                <CommitteeLogo committee={committee.key} gold={lead} tone="blanco" size={128} label={`Logo del comité ${committee.name}${lead ? ', dorado: lo coordinas' : ''}`} />
              </button>
            </div>
          )}
          <h2 className="committee-name">{committee ? committee.name : 'Tu comité'}</h2>
          {committee?.tagline && <p className="committee-tagline">{committee.tagline}</p>}
          <PeoplePortraits people={team} size="s" className={`polaroids${team.length === 4 ? ' four' : team.length > 12 ? ' many' : team.length > 6 ? ' some' : ''}`} onOpen={openPerson(`Comité ${committee?.name ?? ''}`)} />
        </div>
      )
    } else if (spec.kind === 'team') {
      const photo = photoSealOf(record, ctx)
      const photoSeal = (size: number) => photo && <PhotoSeal url={photoUrl(photo.path)} top={photo.top} bottom={photo.bottom} size={size} tilt={3} />
      const name = role === 'runner' ? ctx?.team_name : role === 'base' ? ctx?.base_name : ctx?.event_name
      if (photo && name) {
        // the golden boarding pass of the group (runner) or the base (inductor): its photo, whole, and who goes on board, the person first
        const url = photoUrl(photo.path)
        const me: PassportPersonRow & { me: boolean } = { kind: 'partner', record_id: record.id, committee: null, person_id: person.id, full_name: person.full_name, nickname: person.nickname ?? null, photo_path: person.photo_path, is_lead: false, career, second_career: secondCareer, me: true }
        const mates = matesOf(data, record)
        const passengers = [me, ...mates]
        content = (
          <div className="leaf-body team-page">
            <div className="gold-pass">
              <p className="pass-strip mono">
                <span><Star size={12} fill="currentColor" aria-hidden="true" /> Pase dorado</span>
                <span>Inducción {record.term.name}</span>
              </p>
              <PassPhoto key={url} url={url} code={airportCode(name)} label={`Ver el sello dorado: ${name}`} onOpen={() => setShown({ eyebrow: photo.top, title: photo.bottom, subtitle: role === 'runner' ? 'Es único: el grupo con el que corres' : 'Es único: tú no corres, tu sello es tu base', kind: 'seal', piece: photoSeal(250) })} />
              <div className="pass-route" aria-hidden="true">
                <b>PUJ</b>
                <span>
                  <i />
                  <Plane size={22} fill="currentColor" />
                  <i />
                </span>
                <b>{airportCode(name)}</b>
              </div>
              <h2 className="pass-name">{name}</h2>
              <div className="pass-cut" aria-hidden="true" />
              <p className="pass-label mono">{role === 'base' ? 'Tripulación' : 'Pasajeros'}</p>
              <PeoplePortraits
                people={passengers}
                size="s"
                className={`pass-cards${passengers.length > 3 ? ' many' : ''}`}
                detail={(m) => passengers.length <= 3 && m.career && <small>{shortCareer(m.career)}</small>}
                onOpen={openPerson(role === 'base' ? 'En tu base' : 'En tu grupo')}
              />
              <span className="pass-bars" aria-hidden="true" />
            </div>
          </div>
        )
      } else {
        const coordinated = role === 'coordinator' && ctx?.event_name
        content = (
          <>
            <header className="leaf-head">
              <div className="grow">
                <p className="doc-kicker">{role === 'runner' ? 'Tu grupo' : role === 'base' ? 'Tu base' : 'Tu Carrera'} · {record.term.name}</p>
                <h2 className="leaf-title">{name ?? (role === 'runner' ? 'Sin grupo todavía' : role === 'base' ? 'Sin base todavía' : 'Sin Carrera todavía')}</h2>
              </div>
            </header>
            <div className="leaf-body team-page">
              {coordinated ? (
                <span className="team-seal">
                  <CultureSeal culture={culture.key} theme={record.term.theme} top="Carrera coordinada" bottom={coordinated} size={206} tilt={-3} />
                </span>
              ) : (
                <span className="slot-ghost big" aria-hidden="true"><b>{role === 'base' ? 'BASE' : 'GRUPO'}</b></span>
              )}
              <p className="muted team-note">
                {role === 'coordinator' ? 'Tú coordinas: esta Carrera queda en tu historia de la inducción.' : `Cuando el coordi te asigne ${role === 'base' ? 'una base' : 'un grupo'}, aquí estará tu pase dorado con tus compañeros.`}
              </p>
            </div>
          </>
        )
      }
    } else if (spec.kind === 'letter') {
      // the sheet is the closed envelope: nothing of what it says is on it
      const { kind, committee: of, title, from, group, word: written } = spec.letter
      // a letter to a committee or to a group of careers is addressed to it; the others, to whoever reads
      const to = spec.letter.addressee ?? readerOf(data, record).name
      // the envelope says where it comes from: a committee (its colour and its logo, golden for who coordinates it) or the group of careers of the
      // person (its colour, with the symbol of the subtheme of that career in this induction)
      const host = of ? committeeOf(of) : null
      const dress: LetterDress | undefined = host
        ? { kind: 'committee', name: host.name, colour: committeeColour(host.key, host.ink, host.color) }
        : group ? { kind: 'career', name: group, colour: groupLogoOf(record.career, CAREERS).colour } : undefined
      const mark = host ? (
        <CommitteeLogo committee={host.key} gold={committeesOfRecord(record).some((m) => m.key === host.key && m.lead)} tone="blanco" nameless size={90} />
      ) : symbol ? <span className="mark-symbol" style={{ '--symbol': `url(${assetUrl(symbol)})` } as CSSProperties} /> : <CultureEmblem culture={ornament} size={64} />
      articleClass += ' envelope-leaf'
      content = <LetterEnvelope term={record.term.name} title={title} from={from} to={to} waiting={written ? null : emptyLetter(kind, spec.letter.author)} mark={mark} dress={dress} onOpen={() => setReading(true)} />
      if (reading && written) {
        letter = (
          <LetterReader term={record.term.name} title={title} from={from} to={to} message={written.message} signature={signatureOf(written)} signOff={signOff(kind, of, group)} author={signedName(written)} mark={mark} dress={dress} style={articleStyle} onClose={() => setReading(false)} />
        )
      }
    } else if (spec.kind === 'closing') {
      // the arrival: where their group finished and the route through the bases, won or lost once the Carrera is finished, and what matters more
      const arrival = arrivalOf(data.results, record.id, record.term.is_current)
      const name = callName(person)
      const result = arrival.state === 'announced' ? arrival.result : null
      const matches = result?.matches ?? []
      const place = result?.place ?? null
      // until the results are announced the route says only where the group has been, from the stamps it already has
      const stops: RouteStop[] = matches.length ? matches : arrival.state === 'pending' ? walkedStops(data.stamps, record.id) : []
      const route = stops.length > 0 && (
        <>
          <p className="arrival-label">{matches.length > 0 ? 'Tu recorrido · ver rivales' : 'Tu recorrido'}</p>
          <ArrivalRoute stops={stops} />
        </>
      )
      // a base and the coordi did not compete: their page counts the groups instead of naming a place
      const service = serviceOf(record.role, arrival, data.stamps, record.id, data.context?.find((c) => c.record_id === record.id)?.base_name, record.term.name)
      const steps = result && !place ? podiumSteps(result.podium) : []
      const medalled = hasMedal(record.role, arrival, place, service, data.context?.find((c) => c.record_id === record.id)?.team_name)
      // a tie of three or more does not fit on a step: it says how many, and the names open in the window
      const openStep = (step: { place: number; teams: string[] }) =>
        setShown({
          eyebrow: 'Podio de la Carrera',
          title: `${step.place}.º puesto`,
          subtitle: `Inducción ${record.term.name} · empate de ${step.teams.length}`,
          kind: 'seal',
          piece: <ArrivalMedal place={step.place} size={170} />,
          note: (
            <ul className="arrival-tied">
              {step.teams.map((team) => (
                <li key={team}>{team}</li>
              ))}
            </ul>
          ),
        })
      const podium = (strip: boolean) => (
        <ol className={`arrival-podium${strip ? ' strip' : ''}`} aria-label="Podio de la Carrera">
          {steps.map((p) => (
            <li key={p.place} className={`step-${p.place}`}>
              <b>{p.place}.º</b>
              {p.teams.length > 2 ? (
                <button type="button" className="step-tied" aria-haspopup="dialog" onClick={() => openStep(p)}>
                  {p.teams.length} grupos
                </button>
              ) : (
                p.teams.map((team) => (
                  <span key={team}>{team}</span>
                ))
              )}
            </li>
          ))}
        </ol>
      )
      const openMatches = () =>
        setShown({
          eyebrow: 'Tu llegada',
          title: result?.team ?? '',
          subtitle: `Inducción ${record.term.name}`,
          kind: 'seal',
          piece: <ArrivalMedal place={place} teams={result?.teams} size={190} />,
          note: (
            <ol className="arrival-list">
              {matches.map((m) => (
                <li key={m.round}>
                  <span className="mono">{m.round}</span>
                  <span>
                    <b>{m.rival}</b> · {m.base}
                  </span>
                  <em className={m.outcome}>{OUTCOME_WORD[m.outcome]}</em>
                </li>
              ))}
            </ol>
          ),
        })
      content = (
        <>
          <header className="leaf-head">
            <div className="grow">
              <p className="doc-kicker">Cierre · {record.term.name}</p>
              <h2 className="leaf-title">{arrival.state === 'announced' ? 'Llegada a destino' : arrival.state === 'pending' ? 'Sigue la aventura' : 'Hasta la próxima'}</h2>
            </div>
          </header>
          <div className="leaf-body closing-page arrival">
            {!service && steps.length > 0 ? (
              podium(false)
            ) : !medalled ? (
              <div className="closing-seal">
                <TextSeal center={record.term.name} top={arrival.state === 'pending' ? 'Inducción en curso' : 'Inducción completada'} bottom="Pontificia Universidad Javeriana" size={132} tilt={-4} />
              </div>
            ) : (
              <div className="closing-seal arrival-medal">
                <ArrivalMedal place={place} teams={result?.teams} face={service?.face} />
              </div>
            )}
            {service && <p className="arrival-team">{service.title}</p>}
            {service && service.rounds.length > 0 && (
              <div className="arrival-service">
                {/* many rounds would take two rows of circles: they are told in one line */}
                {service.rounds.length > 8 ? (
                  <p className="arrival-label">{roundsText(service.rounds)}</p>
                ) : (
                  <>
                    <p className="arrival-label">{service.rounds.length === 1 ? 'Tu ronda' : `Tus ${service.rounds.length} rondas`}</p>
                    <ol className="arrival-rounds">
                      {service.rounds.map((round) => (
                        <li key={round}>{round}</li>
                      ))}
                    </ol>
                  </>
                )}
              </div>
            )}
            {service && steps.length > 0 && (
              <div className="arrival-service">
                {record.role === 'base' && <p className="arrival-label">Podio de la Carrera</p>}
                {podium(record.role === 'base')}
              </div>
            )}
            {place !== null && <p className="arrival-team">{result?.team}</p>}
            {matches.length > 0 ? (
              <button type="button" className="arrival-route gilded" aria-haspopup="dialog" aria-label={`Ver tus encuentros: ${tallyText(matches)}`} onClick={openMatches}>
                {route}
                <span className="arrival-tally">
                  {tallyParts(matches).map((p) => (
                    <em key={p.outcome} className={p.outcome}>{p.text}</em>
                  ))}
                </span>
              </button>
            ) : (
              route && (
                <div className="arrival-route" role="img" aria-label={`Tu recorrido: ${stops.map((s) => s.base).join(', ')}`}>
                  {route}
                </div>
              )
            )}
            {arrival.state === 'pending' && (
              <p className="arrival-waiting">
                <i aria-hidden="true">
                  <Hourglass size={17} />
                </i>
                <span>
                  <b>Resultados por anunciar</b>
                  <small>{WAITING_WHEN}</small>
                </span>
              </p>
            )}
            <div className="arrival-foot">
              <div className="arrival-neos">
                <NeosSeal />
              </div>
              <div className="closing-sign">
                <Signature name={name} />
                <small>Tu firma · {record.term.name}</small>
              </div>
            </div>
          </div>
        </>
      )
    } else {
      const earned = visaSlotsOf(record, data.stamps, data.records).filter((s) => s.kind !== 'entry').length
      const word = STAMP_WORD[role]
      content = (
        <>
          <header className="leaf-head">
            <div className="grow">
              <p className="doc-kicker">Sellos · {record.term.name}</p>
              <h2 className="leaf-title">Página {spec.index + 1}</h2>
            </div>
            <p className="stamp-total" aria-label={`${earned} ${earned === 1 ? word.one : word.many}`}>
              <b className="num">{earned}</b>
              <span>{earned === 1 ? word.one : word.many}</span>
            </p>
          </header>
          <div className="leaf-body visa-body">
            <VisaSlots key={`${record.id}-${spec.index}`} spec={spec} role={role} onOpen={setShown} />
            {earned === 0 && spec.index === 0 && (
              <p className="muted member-hint">
                {role === 'runner' ? 'Cada base que tu grupo termine deja un sello aquí.' : role === 'base' ? 'Cada cruce que se termine en tu base deja un sello aquí.' : 'Cada Carrera que cierres deja un sello aquí.'} Las páginas en blanco se llenan con el tiempo.
              </p>
            )}
          </div>
        </>
      )
    }
  } else if (spec.kind === 'past') {
    // a letter they wrote to themself, now that its induction has started: it comes in its envelope like any other
    const { letter: past } = spec
    const to = callName(person)
    const mark = <span className="env-initial">{to.charAt(0)}</span>
    const title = 'Carta de tu yo del pasado'
    articleClass = ' envelope-leaf'
    content = <LetterEnvelope term={past.opens_in} title={title} from="de tu yo del pasado" to={to} waiting={null} mark={mark} onOpen={() => setReading(true)} />
    if (reading) {
      letter = (
        <LetterReader term={past.opens_in} title={title} from="de tu yo del pasado" to={`${to} del futuro`} message={past.message ?? ''} signature={to} signOff={`Escrita el ${writtenOn(past.written_at)}`} author={null} mark={mark} air={{ date: writtenOn(past.written_at), code: past.opens_in }} style={articleStyle} onClose={() => setReading(false)} />
      )
    }
  } else if (spec.n === 0) {
    // the secret ticket of the next induction, with the letter to their future self
    const code = nextInduction(data.future, data.records.map((r) => r.term.name))
    const to = callName(person)
    const sealed = data.future?.letters.find((l) => l.opens_in === code && !l.opened) ?? null
    articleClass = ' next-leaf'
    content = <NextStop code={code} passenger={to} sealed={sealed} canWrite={Boolean(data.future && onSeal)} onWrite={() => setWriting(true)} />
    if (writing && onSeal) {
      letter = <FutureLetterEditor code={code} to={to} draftKey={`carreapp.futureDraft.${person.id}`} replaces={Boolean(sealed)} style={articleStyle} onSeal={onSeal} onClose={() => setWriting(false)} />
    }
  } else {
    articleClass = ' blank-page'
    content = (
      <div className="leaf-body blank-body">
        {spec.n === 1 && <p className="blank-note">Páginas para tus próximas inducciones</p>}
      </div>
    )
  }

  const progress = pages > 1 ? (current / (pages - 1)) * 100 : 100
  const printed = spec.kind !== 'blank' && spec.kind !== 'letter' && spec.kind !== 'past' // envelopes, the ticket and the blank ones carry no watermark, ornament nor reading zone

  return (
    <section className="pp" aria-label={`Pasaporte de ${person.full_name}`}>
      {phase !== 'open' && (
        <button type="button" className={`pp-cover ghost${phase === 'opening' ? ' opening' : ''}`} onClick={() => { if (person.song) void playSong(person.song.preview); setPhase('opening') }} aria-label="Abrir el pasaporte">
          <span className="pp-cover-frame" aria-hidden="true" />
          <span className="pp-cover-sheen" aria-hidden="true" />
          <span className="pp-cover-top">Pontificia Universidad Javeriana</span>
          <span className="pp-cover-medal">
            <span className="pp-plate">
              <GroupLogo career={career} size={132} gold />
            </span>
          </span>
          <span className="pp-cover-title">Pasaporte</span>
          <span className="pp-cover-rule" aria-hidden="true">
            <i />
            <Star size={12} fill="currentColor" />
            <i />
          </span>
          <span className="pp-cover-sub">Inducción</span>
          <span className="pp-cover-name">{person.full_name}</span>
          <span className="pp-cover-career mono">
            <i aria-hidden="true" />
            {career}
          </span>
          <span className="pp-cover-bottom">
            <Mrz lines={passportLines} />
            <span className="pp-cover-hint"><Fingerprint size={20} strokeWidth={1.9} aria-hidden="true" />Toca para abrir</span>
          </span>
        </button>
      )}

      {phase === 'open' && createPortal(
        <div className="pp-screen member" role="dialog" aria-modal="true" aria-label={`Pasaporte de ${person.full_name}`} style={articleStyle}>
          <header className="pp-bar">
            <button type="button" className="pp-icon-btn ghost" onClick={close} aria-label="Cerrar el pasaporte">
              <X size={22} aria-hidden="true" />
            </button>
            <p className="pp-bar-title">
              <small className="mono">{chapter.title}</small>
              <strong>{pageLabel(spec)}</strong>
            </p>
            <div className="pp-bar-actions">
              <SongPill song={person.song} onOpen={() => setSongOpen(true)} />
              <button type="button" className="pp-icon-btn ghost" onClick={() => setIndexOpen(true)} aria-label="Abrir el índice del pasaporte" aria-haspopup="dialog">
                <List size={22} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            className="pp-stage"
            onPointerDown={(e) => {
              swipe.current = e.clientX
            }}
            onPointerCancel={() => {
              swipe.current = null
            }}
            onPointerUp={(e) => {
              if (swipe.current === null) return
              const dx = e.clientX - swipe.current
              swipe.current = null
              if (Math.abs(dx) > 60) go(page + (dx < 0 ? 1 : -1))
            }}
          >
            <article key={page} className={`leaf ${dir === 'next' ? 'turn-next' : 'turn-prev'}${articleClass}`} style={articleStyle}>
              {printed && spec.kind !== 'dni' && (
                <span className="leaf-mark" aria-hidden="true">
                  {symbol ? <span className="mark-symbol" style={{ '--symbol': `url(${assetUrl(symbol)})` } as CSSProperties} /> : <CultureEmblem culture={ornament} size={300} />}
                </span>
              )}
              {printed && <CultureOrnament culture={ornament} />}
              {content}
              {printed && <Mrz lines={footer} />}
              {printed && <CultureOrnament culture={ornament} />}
            </article>
          </div>

          <nav className="pp-foot" aria-label="Páginas del pasaporte">
            <button type="button" className="pp-icon-btn ghost" onClick={() => go(page - 1)} disabled={current === 0} aria-label="Página anterior">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <div className="pp-progress" aria-hidden="true">
              <i style={{ width: `${progress}%` }} />
            </div>
            <span className="pp-count mono">{current + 1} / {pages}</span>
            <button type="button" className="pp-icon-btn ghost" onClick={() => go(page + 1)} disabled={current === pages - 1} aria-label="Página siguiente">
              <ChevronRight size={22} aria-hidden="true" />
            </button>
            <span className="sr-only">Página {current + 1} de {pages}. Desliza a los lados para cambiar de página.</span>
          </nav>

          {indexOpen && (
            <PassportIndex
              sections={sections}
              page={current}
              onGo={(to) => {
                go(to)
                setIndexOpen(false)
              }}
              onClose={() => setIndexOpen(false)}
            />
          )}
        </div>,
        document.body,
      )}

      {songOpen && person.song && <SongWindow song={person.song} onClose={() => setSongOpen(false)} />}
      {albumOpen && <MilestonesWindow milestones={milestonesOf(data)} onOpen={openMilestone} onClose={() => setAlbumOpen(false)} />}
      {shown && <PassportWindow shown={shown} style={articleStyle} onClose={() => setShown(null)} />}
      {letter && createPortal(letter, document.body)}
    </section>
  )
}

/** The photo of a group or a base, whole: its frame takes the shape of the picture, so nothing is cut and no band is left around it. */
function PassPhoto({ url, code, label, onOpen }: { url: string | null; code: string; label: string; onOpen: () => void }) {
  const [ratio, setRatio] = useState(1) // width over height; square until the picture arrives
  return (
    <div className="pass-window" style={{ '--ratio': ratio } as CSSProperties}>
      <button type="button" className="pass-photo" aria-haspopup="dialog" aria-label={label} onClick={onOpen}>
        {url ? (
          <img src={url} alt="" onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setRatio(w / h) }} />
        ) : (
          <span aria-hidden="true">{code}</span>
        )}
      </button>
    </div>
  )
}

/**
 * The stamps of a visa page, straight on the paper in three rows of two. The ones this phone has not shown yet are struck one after the other
 * the first time the page is opened; where the next one will land there is a faint ring.
 */
function VisaSlots({ spec, role, onOpen }: { spec: Extract<PageSpec, { kind: 'visa' }>; role: PassportRole; onOpen: (shown: PassportShow) => void }) {
  const [fresh] = useState(() => spec.slots.map((s) => !isStampSeen(s.key)))
  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: number[] = []
    if (!quiet && typeof navigator.vibrate === 'function' && navigator.userActivation?.hasBeenActive !== false) {
      let n = 0
      spec.slots.forEach((_, i) => {
        if (!fresh[i]) return
        timers.push(window.setTimeout(() => navigator.vibrate?.(14), 420 + n * 320)) // the thud of every stamp, where the phone can
        n++
      })
    }
    markStampsSeen(spec.slots.filter((_, i) => fresh[i]).map((s) => s.key))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [spec.slots, fresh])
  let order = 0
  const at = (i: number): CSSProperties => {
    const spot = spotOf(i)
    return { left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }
  }
  return (
    <ul className="slots bare">
      {spec.slots.map((s, i) => {
        const striking = fresh[i]
        const turn = striking ? order++ : 0
        return (
          <li key={s.key} className={`slot done${striking ? ' striking' : ''}`} style={{ ...at(i), ...(striking ? ({ ['--n' as string]: turn } as CSSProperties) : {}) }}>
            <SlotView slot={s} note={visaNote(s, spec.index * PER_PAGE + i, role)} onOpen={onOpen} />
          </li>
        )
      })}
      {spec.slots.length < PER_PAGE && (
        <li className="slot blank" aria-hidden="true" style={at(spec.slots.length)}>
          <span className="slot-ghost" />
        </li>
      )}
    </ul>
  )
}

function SlotView({ slot, note, onOpen }: { slot: VisaSlot; note: string; onOpen: (shown: PassportShow) => void }) {
  // the page carries only the stamp; what it means is said in the window that opens
  const open = (label: string, children: ReactNode, detail: PassportShow) => (
    <button type="button" className="slot-btn" aria-haspopup="dialog" aria-label={label} onClick={() => onOpen({ ...detail, note: <p className="slot-note">{note}</p> })}>
      {children}
    </button>
  )
  if (slot.kind === 'entry') {
    const seal = (size: number, tilt: number) => <EntryMedal culture={slot.culture} theme={slot.theme} term={slot.term} size={size} tilt={tilt} />
    return open('Ver el sello de bienvenida', seal(92, -5), { eyebrow: 'Sello de bienvenida', title: slot.term, subtitle: 'Tu pasaporte se abrió en esta inducción', kind: 'seal', piece: seal(250, 0), accent: `var(--ink-${cultureOf(slot.theme, slot.culture).ink})` })
  }
  if (slot.kind === 'coordinated') {
    const seal = (size: number, tilt: number) => <CultureSeal culture={slot.culture} theme={slot.theme} top="Carrera coordinada" bottom={slot.event} size={size} tilt={tilt} />
    return open(`Ver el sello de ${slot.event}`, seal(92, 4), { eyebrow: 'Carrera coordinada', title: slot.event, subtitle: `Cerrada el ${new Date(slot.at).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}`, kind: 'seal', piece: seal(250, 0) })
  }
  const s = slot.stamp
  const stamp = (size: number, straight = false) => <Stamp seed={s.base_key ?? s.base_name ?? ''} name={s.base_name ?? ''} round={s.round_number} time={stampTime(s.stamped_at)} state="done" size={size} straight={straight} />
  return open(`Ver el sello de ${s.base_name}`, stamp(92), {
    eyebrow: `${STAMP_WORD[s.kind === 'hosted' ? 'base' : 'runner'].verb} · ronda ${s.round_number}`, title: s.base_name ?? 'Base', subtitle: `${s.event_name} · ${airportCode(s.base_name ?? '')}`, kind: 'seal', piece: stamp(250, true),
  })
}
