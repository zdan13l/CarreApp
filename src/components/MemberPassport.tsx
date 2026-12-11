import { ChevronLeft, ChevronRight, Compass, Heart, List, Star, Users, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ageOf } from '../lib/birthday'
import { airportCode } from '../lib/flight'
import { committeeIntroPages, committeeOf, committeesOfRecord, type Committee } from '../lib/committees'
import { sealedGenerationsOf } from '../lib/seals'
import {
  PASSPORT_ROLE_LONG,
  personNumber,
  type PassportContextRow,
  type PassportPerson,
  type PassportRecordRow,
  type PassportRole,
  type PassportStampRow,
  type TermRow,
} from '../lib/passports'
import { useCatalogVersion } from '../lib/catalogStore'
import { CAREERS, careerGroupName, emptyLetter, lettersOf, signatureOf, signOff, type Careers, type Letter, type PassportWord } from '../lib/passportWords'
import { useScrollLock } from '../lib/scrollLock'
import { indexOf, pageLabel, chapterOf } from '../lib/passportIndex'
import { mrzText, stampTime } from '../lib/stamp'
import { photoUrl } from '../lib/storage'
import { cultureOf, themeOf, type CultureKey } from '../lib/themes'
import Avatar from './Avatar'
import { careerKey } from './CareerEmblem'
import { medalsOf } from '../lib/careers'
import GroupLogo from './GroupLogo'
import { groupLogoOf } from '../lib/groupLogo'
import { isStampSeen, markStampsSeen } from '../lib/stampSeen'
import Insignia from './Insignia'
import InsigniaStory from './InsigniaStory'
import GenerationSeals from './GenerationSeal'
import CommitteeLogo from './CommitteeLogo'
import CultureEmblem, { CultureOrnament } from './CultureEmblem'
import Mrz from './Mrz'
import MythologySeal from './MythologySeal'
import PassportIndex from './PassportIndex'
import Signature from './Signature'
import { CultureSeal, PhotoSeal, TextSeal } from './Seals'
import SongPlayer from './SongPlayer'
import { playSong, stopSong } from '../lib/songPlayer'
import Stamp from './Stamp'

// The passport of an inductor is the passport of THEIR LIFE IN THE INDUCTION, so it is built in two layers:
//   general   the cover and the identity page (the DNI): name, photo, nickname, song, career and its mark, entry and generation.
//             Nothing of any theme, committee, role or partner is there: it is the same for ever.
//   by induction   for every induction they take part in, in its own theme and always in this order: the cover of the induction (its number and
//             its theme), the words of ALL the coordis, the subtheme they got with the group of their career, the words of the coordi of that
//             group, then for each committee its page and the words of its coordi, the group they run with or the base they staff (and who
//             is with them), the visa pages with the stamps and a small generic message each, and the closing page of the induction.
//   then      blank pages that wait for the inductions to come.
// Everything is read from what the database already stores; nothing here is invented.
export interface MemberRecord extends PassportRecordRow {
  term: TermRow
}

export interface MemberPassportData {
  person: PassportPerson
  records: MemberRecord[] // the induction that is open first
  stamps: PassportStampRow[] // the ones kept for ever plus the ones of the Carrera that is running
  context: PassportContextRow[]
  words?: PassportWord[] // the ones this person may read (the database decides)
  careers?: Careers // to say the group of a career in the letters
}

export const PER_PAGE = 4
export const MIN_VISA_PAGES = 2 // the pages of an induction that wait for its stamps
export const BLANK_PAGES = 3 // pages that wait for the next inductions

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
  | { kind: 'committees'; items: Committee[]; index: number }
  | { kind: 'induction'; record: MemberRecord }
  | { kind: 'subtheme'; record: MemberRecord }
  | { kind: 'committee'; record: MemberRecord; committee: string | null; lead: boolean }
  | { kind: 'team'; record: MemberRecord }
  | { kind: 'letter'; record: MemberRecord; letter: Letter }
  | { kind: 'visa'; record: MemberRecord; index: number; slots: VisaSlot[] }
  | { kind: 'closing'; record: MemberRecord }
  | { kind: 'blank'; n: number }

/** What the reader of the letters is called and the group of their career in that induction. */
export const readerOf = (data: MemberPassportData, record: MemberRecord) => ({
  name: data.person.nickname?.trim() || data.person.full_name.split(' ')[0],
  group: careerGroupName(record.career, data.careers ?? CAREERS),
})

/** The pages of the booklet in order: the identity page, the general pages of the committees, then three or more pages for each induction, then the blank ones. */
export function pageSpecsOf(data: MemberPassportData): PageSpec[] {
  const specs: PageSpec[] = [{ kind: 'dni' }]
  committeeIntroPages().forEach((items, index) => specs.push({ kind: 'committees', items, index })) // who the committees are: general, the same for ever
  for (const record of data.records) {
    const slots = visaSlotsOf(record, data.stamps, data.records)
    specs.push({ kind: 'induction', record })
    const letters = lettersOf(record, data.person.joined_term, data.words ?? [], readerOf(data, record))
    const write = (list: Letter[]) => list.forEach((letter) => specs.push({ kind: 'letter', record, letter }))
    write(letters.general.filter((l) => l.kind === 'coordis' || l.kind === 'to_neos')) // the words of all the coordis (and the welcome of the neoinductores)
    specs.push({ kind: 'subtheme', record })
    write(letters.general.filter((l) => l.kind === 'to_group' || l.kind === 'from_group')) // the words of the coordi of their group of careers
    const mine = committeesOfRecord(record)
    if (mine.length === 0) specs.push({ kind: 'committee', record, committee: null, lead: false })
    mine.forEach((m) => {
      specs.push({ kind: 'committee', record, committee: m.key, lead: m.lead })
      write(letters.byCommittee[m.key] ?? [])
    })
    specs.push({ kind: 'team', record })
    for (let i = 0; i < visaPagesFor(slots.length); i++) specs.push({ kind: 'visa', record, index: i, slots: slots.slice(i * PER_PAGE, (i + 1) * PER_PAGE) })
    specs.push({ kind: 'closing', record }) // the last page of the induction
  }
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
const inkOf = (culture: { ink: number }) => ({ '--culture-ink': `var(--ink-${culture.ink})` }) as CSSProperties

export default function MemberPassport({ data, startOpen = false, startPage = 0 }: { data: MemberPassportData; startOpen?: boolean; startPage?: number }) {
  useCatalogVersion() // the names of the committees and of the groups of careers arrive with the catalog
  const { person } = data
  // closed: the cover waits in the page · opening: the cover turns · open: the passport takes the WHOLE screen until it is closed again
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>(startOpen ? 'open' : 'closed')
  const [page, setPage] = useState(startPage)
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const [zoom, setZoom] = useState<ReactNode | null>(null)
  const [indexOpen, setIndexOpen] = useState(false)
  useEffect(() => () => stopSong(), []) // the song stops when the passport is closed
  const swipe = useRef<number | null>(null)
  useScrollLock(zoom !== null || phase === 'open')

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
  const career = person.career?.trim() || data.records[0]?.career || ''
  const secondCareer = person.second_career?.trim() || ''
  const inductions = person.inductions ?? null // migration 0044: how many inductions they have taken part in

  const go = (to: number) => {
    const next = Math.min(Math.max(to, 0), pages - 1)
    if (next === page) return
    setDir(next > page ? 'next' : 'prev')
    setPage(next)
    setZoom(null)
  }
  const close = useCallback(() => {
    stopSong()
    setZoom(null)
    setIndexOpen(false)
    setPhase('closed')
  }, [])
  const sections = indexOf(specs)
  const current = Math.min(page, pages - 1)
  const chapter = chapterOf(spec)

  // Esc: closes what is on top (the stamp, the index, then the passport); the arrows turn the page
  useEffect(() => {
    if (phase !== 'open') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoom !== null) setZoom(null)
        else if (indexOpen) setIndexOpen(false)
        else close()
      } else if (!indexOpen && zoom === null && e.key === 'ArrowRight') go(page + 1)
      else if (!indexOpen && zoom === null && e.key === 'ArrowLeft') go(page - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const show = (kicker: string, seal: ReactNode, title: string, note?: string) => setZoom(<><p className="moment-kicker">{kicker}</p>{seal}<h2>{title}</h2>{note && <p className="muted">{note}</p>}</>)

  // ---- the pages ----
  let content: ReactNode
  let articleStyle: CSSProperties = NEUTRAL
  let articleClass = ''
  let ornament: CultureKey = 'general'
  let footer: [string, string] = [`P<PUJ<<${mrzText(person.full_name, 23)}`, `PUJ<<${careerKey(career).toUpperCase()}<<${personNumber(person.id, person.birth_date).slice(4)}`.padEnd(30, '<').slice(0, 30)]

  if (spec.kind === 'dni') {
    const generation = person.generation?.trim()
    const medals = medalsOf(career, secondCareer)
    const joined = person.joined_term?.trim()
    const age = ageOf(person.birth_date)
    const logo = groupLogoOf(career, CAREERS)
    content = (
      <>
        <header className="leaf-head member-head">
          <span className="head-logo"><GroupLogo career={career} size={64} /></span>
          <div className="grow">
            <p className="doc-kicker">Documento de identidad</p>
            <h2 className="leaf-title">{person.full_name}</h2>
          </div>
        </header>
        <div className="leaf-body dni-body">
          <div className="member-id">
            <figure className="member-photo">
              <Avatar name={person.full_name} photoPath={person.photo_path} size={108} />
              <figcaption className="mono">Inductor</figcaption>
            </figure>
            <div className="member-alias">
              <p className="alias-label mono">Apodo</p>
              {person.nickname?.trim() ? <p className="alias-name">«{person.nickname.trim()}»</p> : <p className="alias-name empty">Sin apodo</p>}
              <p className="alias-label mono group-label">Tu grupo de carrera</p>
              <p className="group-chip" style={{ ['--dot' as string]: logo.colour }}>
                <i aria-hidden="true" />
                {logo.name ?? career ?? 'Por definir'}
              </p>
            </div>
          </div>
          <SongPlayer song={person.song} />
          <dl className="member-grid">
            <div className="wide"><dt>Carrera</dt><dd>{career || '—'}</dd></div>
            {secondCareer && <div className="wide"><dt>Otra carrera</dt><dd>{secondCareer}</dd></div>}
            <div><dt>Ingresó a inducción</dt><dd>{joined || 'Por definir'}</dd></div>
            <div><dt>Generación</dt><dd>{generation || 'Por definir'}</dd></div>
            {inductions !== null && <div><dt>Inducciones</dt><dd className="inductions-count">{inductions}</dd></div>}
            <div><dt>Edad</dt><dd>{age === null ? 'Por definir' : `${age} años`}</dd></div>
            <div><dt>Usuario</dt><dd className="mono">@{person.username}</dd></div>
            <div className={inductions === null ? 'wide' : undefined}><dt>Número</dt><dd className="mono">{personNumber(person.id, person.birth_date)}</dd></div>
          </dl>
          <ul className="slots identity-slots dni-slots">
            {(medals.length ? medals : [{ career, other: false }]).map((m) => (
              <li key={m.career} className="slot done career-slot">
                <button type="button" className="slot-btn" aria-haspopup="dialog" aria-label={m.other ? 'Ver tu otra insignia' : 'Ver tu insignia de la carrera'} onClick={() => setZoom(<InsigniaStory career={m.career} other={m.other} />)}>
                  <Insignia career={m.career} size={92} other={m.other} />
                  <span className="slot-name">{m.other ? 'Tu otra carrera' : 'Tu carrera'}</span>
                </button>
              </li>
            ))}
            <li className={`slot ${generation ? 'done' : 'rest'}`}>
              <div className="slot-btn">
                {sealedGenerationsOf(generation).length > 0 ? <GenerationSeals generation={generation} size={86} /> : generation ? <TextSeal center={generation} top="Generación" bottom="Inducción Javeriana" size={86} tilt={-3} /> : <span className="slot-ghost" aria-hidden="true"><b>GENERACIÓN</b></span>}
                <span className="slot-name">Generación</span>
                <span className={`flap-mini${generation ? ' done' : ''}`}>{generation || 'Por definir'}</span>
              </div>
            </li>
            <li className={`slot ${joined ? 'done' : 'rest'}`}>
              <div className="slot-btn">
                {joined ? <TextSeal center={joined} top="Ingresó a inducción" bottom="Pontificia Universidad Javeriana" size={86} tilt={4} /> : <span className="slot-ghost" aria-hidden="true"><b>INGRESO</b></span>}
                <span className="slot-name">Ingresó a inducción</span>
                <span className={`flap-mini${joined ? ' done' : ''}`}>{joined || 'Por definir'}</span>
              </div>
            </li>
          </ul>
        </div>
      </>
    )
  } else if (spec.kind === 'committees') {
    content = (
      <>
        <header className="leaf-head">
          <div className="grow">
            <p className="doc-kicker">Los comités · {spec.index + 1} de {committeeIntroPages().length}</p>
            <h2 className="leaf-title">Quiénes son</h2>
          </div>
        </header>
        <div className="leaf-body">
          <ul className="committee-intro">
            {spec.items.map((c) => (
              <li key={c.key}>
                <CommitteeLogo committee={c.key} size={92} />
                <div>
                  <p className="committee-intro-name">{c.name}</p>
                  {c.phrase && <p className="committee-intro-phrase">{c.phrase}</p>}
                  <p className="committee-intro-text">{c.description}</p>
                </div>
              </li>
            ))}
          </ul>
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
    footer = [`P<PUJ<<${mrzText(person.full_name, 23)}`, `${mrzText(record.term.name, 8).replace(/<+$/, '')}<<${mrzText(theme.name, 10).replace(/<+$/, '')}`.padEnd(30, '<').slice(0, 30)]
    if (spec.kind === 'induction') {
      // the cover of the induction: its number and its theme, the same for everybody who took part
      articleClass += ' theme-page'
      content = (
        <div className="leaf-body theme-cover">
          <p className="theme-kicker mono">Inducción</p>
          <p className="theme-number">{record.term.name}</p>
          <span className="theme-rule" aria-hidden="true">
            <i />
            <Star size={12} fill="currentColor" />
            <i />
          </span>
          <div className="theme-medallion">{theme.key === 'mitologias' ? <MythologySeal size={196} color="var(--culture-ink)" /> : <CultureEmblem culture="general" size={150} />}</div>
          <p className="theme-label mono">Temática</p>
          <h2 className="theme-name">{theme.name}</h2>
          <p className="theme-role mono">{PASSPORT_ROLE_LONG[role]} · {record.career}</p>
        </div>
      )
    } else if (spec.kind === 'subtheme') {
      const group = readerOf(data, record).group
      const seal = (size: number, tilt: number) => <CultureSeal culture={culture.key} theme={record.term.theme} top={`Cultura ${culture.name}`} bottom={`Te tocó · ${record.term.name}`} size={size} tilt={tilt} />
      content = (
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
              <button type="button" className="seal-btn" aria-haspopup="dialog" aria-label="Ver el sello de tu cultura" onClick={() => show('La cultura que te tocó', seal(250, 0), culture.name, culture.myth)}>
                {seal(224, -3)}
              </button>
            </div>
            <p className="subtheme-myth">{culture.myth}.</p>
            <div className="pp-group">
              <GroupLogo career={record.career} size={74} />
              <div>
                <p className="alias-label mono">Tu grupo de carrera</p>
                <p className="alias-name">{group ?? record.career}</p>
                <p className="muted">Con tu grupo te tocó la cultura {culture.name}.</p>
              </div>
            </div>
          </div>
        </>
      )
    } else if (spec.kind === 'committee') {
      const seal = (size: number) => (committee ? <CommitteeLogo committee={committee.key} gold={lead} size={size} label={`Logo del comité ${committee.name}${lead ? ', dorado: lo coordinas' : ''}`} /> : null)
      content = (
        <>
          <header className="leaf-head">
            <div className="grow">
              <p className="doc-kicker">Tu comité · {record.term.name}</p>
              <h2 className="leaf-title">{committee ? committee.name : 'Sin comité todavía'}</h2>
            </div>
            {lead && <span className="flap-mini gold">Coordi</span>}
          </header>
          <div className="leaf-body committee-page">
            <div className="committee-seal-row">
              {committee ? (
                <button type="button" className="seal-btn" aria-haspopup="dialog" aria-label="Ver el sello de tu comité" onClick={() => show(`Comité ${committee.name}`, seal(250), lead ? 'Coordi' : 'Miembro', committee.myth)}>
                  {seal(176)}
                </button>
              ) : (
                <span className="slot-ghost big" aria-hidden="true"><b>COMITÉ</b></span>
              )}
              {committee && <p className="committee-tagline">{committee.tagline}</p>}
            </div>
            {committee && <p className="subtheme-myth">{committee.myth}</p>}
            {committee?.description && <p className="pp-about">{committee.description}</p>}
            {committee && (
              <p className={`pp-role${lead ? ' gold' : ''}`}>
                <Star size={16} fill={lead ? 'currentColor' : 'none'} aria-hidden="true" />
                <span>{lead ? 'Coordinas este comité' : 'Eres parte de este comité'}</span>
              </p>
            )}
            {!committee && <p className="muted">Cuando te asignen un comité, aquí estarán sus sellos y sus cartas.</p>}
          </div>
        </>
      )
    } else if (spec.kind === 'team') {
      const photo = photoSealOf(record, ctx)
      const photoSeal = (size: number) => photo && <PhotoSeal url={photoUrl(photo.path)} top={photo.top} bottom={photo.bottom} size={size} tilt={3} />
      const mates = ctx?.partners ?? []
      const kicker = role === 'runner' ? 'Tu grupo' : role === 'base' ? 'Tu base' : 'Tu Carrera'
      const name = role === 'runner' ? ctx?.team_name : role === 'base' ? ctx?.base_name : ctx?.event_name
      const waiting = role === 'runner' ? 'Sin grupo todavía' : role === 'base' ? 'Sin base todavía' : 'Sin Carrera todavía'
      const withWhom = role === 'base' ? 'Con quién estás en la base' : 'Con quién corres'
      const alone = role === 'base' ? 'Nadie más contigo en esta base todavía.' : 'Todavía nadie más en tu grupo.'
      content = (
        <>
          <header className="leaf-head">
            <div className="grow">
              <p className="doc-kicker">{kicker} · {record.term.name}</p>
              <h2 className="leaf-title">{name ?? waiting}</h2>
            </div>
          </header>
          <div className="leaf-body team-page">
            {photo ? (
              <button type="button" className="seal-btn team-seal" aria-haspopup="dialog" aria-label={`Ver el sello dorado: ${photo.bottom}`} onClick={() => show(photo.top, photoSeal(250), photo.bottom, role === 'runner' ? 'Es único: el grupo con el que corres.' : 'Es único: tú no corres, tu sello es tu base.')}>
                {photoSeal(206)}
              </button>
            ) : role === 'coordinator' && ctx?.event_name ? (
              <span className="team-seal">
                <CultureSeal culture={culture.key} theme={record.term.theme} top="Carrera coordinada" bottom={ctx.event_name} size={206} tilt={-3} />
              </span>
            ) : (
              <span className="slot-ghost big" aria-hidden="true"><b>{role === 'base' ? 'BASE' : 'GRUPO'}</b></span>
            )}
            {role === 'coordinator' ? (
              <p className="muted team-note">Tú coordinas: esta Carrera queda en tu historia de la inducción.</p>
            ) : name ? (
              <div className="team-mates">
                <p className="alias-label mono">{withWhom}</p>
                {mates.length ? (
                  <ul className={mates.length > 2 ? 'two' : undefined}>
                    {mates.map((m) => (
                      <li key={m}>
                        <Avatar name={m} size={44} />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">{alone}</p>
                )}
              </div>
            ) : (
              <p className="muted team-note">Cuando el coordi te asigne {role === 'base' ? 'una base' : 'un grupo'}, aquí estará con su sello y sus compañeros.</p>
            )}
          </div>
        </>
      )
    } else if (spec.kind === 'letter') {
      const { kind, committee: of, title, group, word: written } = spec.letter
      const signature = written ? signatureOf(written) : null
      content = (
        <>
          <header className="leaf-head">
            <div className="grow">
              <p className="doc-kicker">Carta · {record.term.name}</p>
              <h2 className="leaf-title">{title}</h2>
            </div>
          </header>
          <div className="leaf-body letter-page">
            {written && <p className="letter-to">{readerOf(data, record).name},</p>}
            <p className={`words-text${written ? '' : ' empty'}`}>{written ? written.message : emptyLetter(kind, of)}</p>
            {written && (
              <div className="letter-signature">
                {signature && <Signature name={signature} />}
                <p><small>{signOff(kind, of, group)}</small>{written.author_name && <strong>{written.author_name}</strong>}</p>
              </div>
            )}
          </div>
        </>
      )
    } else if (spec.kind === 'closing') {
      const earned = visaSlotsOf(record, data.stamps, data.records).filter((s) => s.kind !== 'entry').length
      const word = STAMP_WORD[role]
      const mates = (ctx?.partners ?? []).length
      const done = !record.term.is_current
      const name = person.nickname?.trim() || person.full_name.split(' ')[0]
      content = (
        <>
          <header className="leaf-head">
            <div className="grow">
              <p className="doc-kicker">Cierre · {record.term.name}</p>
              <h2 className="leaf-title">{done ? 'Hasta la próxima' : 'Sigue la aventura'}</h2>
            </div>
          </header>
          <div className="leaf-body closing-page">
            <div className="closing-seal">
              <TextSeal center={record.term.name} top={done ? 'Inducción completada' : 'Inducción en curso'} bottom="Pontificia Universidad Javeriana" size={132} tilt={-4} />
            </div>
            <ul className="closing-stats">
              <li>
                <Compass size={20} aria-hidden="true" />
                <b className="num">{earned}</b>
                <span>{earned === 1 ? word.one : word.many}</span>
              </li>
              <li>
                <Users size={20} aria-hidden="true" />
                <b className="num">{mates}</b>
                <span>{mates === 1 ? 'compañero' : 'compañeros'}</span>
              </li>
              <li>
                <Heart size={20} aria-hidden="true" />
                <b className="num">{committeesOfRecord(record).length}</b>
                <span>{committeesOfRecord(record).length === 1 ? 'comité' : 'comités'}</span>
              </li>
            </ul>
            <p className="pp-about closing-text">
              {done ? 'Gracias por darle vida a la inducción.' : 'Esta inducción todavía está en marcha.'} Cada sello de este pasaporte guarda una historia que ya es tuya: las bases, la gente, las risas del camino.{' '}
              {done ? 'Esta página queda cerrada hasta que vuelvas a empezar.' : 'Lo que falte por sellar lo irás llenando; esta página se cierra cuando termine.'}
            </p>
            <div className="closing-sign">
              <Signature name={name} />
              <small>Tu firma · {record.term.name}</small>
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
          <div className="leaf-body">
            <VisaSlots key={`${record.id}-${spec.index}`} spec={spec} role={role} theme={theme.name} onOpen={(node) => setZoom(node)} />
            {earned === 0 && spec.index === 0 && (
              <p className="muted member-hint">
                {role === 'runner' ? 'Cada base que tu grupo termine deja un sello aquí.' : role === 'base' ? 'Cada cruce que se termine en tu base deja un sello aquí.' : 'Cada Carrera que cierres deja un sello aquí.'} Las páginas en blanco se llenan con el tiempo.
              </p>
            )}
          </div>
        </>
      )
    }
  } else {
    articleClass = ' blank-page'
    content = (
      <div className="leaf-body blank-body">
        {spec.n === 0 && <p className="blank-note">Páginas para tus próximas inducciones</p>}
      </div>
    )
  }

  const group = groupLogoOf(career, CAREERS)
  const progress = pages > 1 ? (current / (pages - 1)) * 100 : 100

  return (
    <section className="pp" aria-label={`Pasaporte de ${person.full_name}`}>
      {phase !== 'open' && (
        <button type="button" className={`pp-cover ghost${phase === 'opening' ? ' opening' : ''}`} onClick={() => { if (person.song) void playSong(person.song.preview); setPhase('opening') }} aria-label="Abrir el pasaporte">
          <span className="pp-cover-frame" aria-hidden="true" />
          <span className="pp-cover-sheen" aria-hidden="true" />
          <span className="pp-cover-top">Pontificia Universidad Javeriana</span>
          <span className="pp-cover-medal">
            <span className="pp-plate">
              <GroupLogo career={career} size={132} onDark />
            </span>
          </span>
          <span className="pp-cover-title">Pasaporte</span>
          <span className="pp-cover-rule" aria-hidden="true">
            <i />
            <Star size={12} fill="currentColor" />
            <i />
          </span>
          <span className="pp-cover-sub">Inducción Javeriana</span>
          <span className="pp-cover-name">{person.full_name}</span>
          <span className="pp-cover-career mono" style={{ ['--dot' as string]: group.colour }}>
            <i aria-hidden="true" />
            {career}
          </span>
          <span className="pp-cover-bottom">
            <Mrz lines={footer} />
            <span className="pp-cover-hint">Toca para abrir</span>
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
            <button type="button" className="pp-icon-btn ghost" onClick={() => setIndexOpen(true)} aria-label="Abrir el índice del pasaporte" aria-haspopup="dialog">
              <List size={22} aria-hidden="true" />
            </button>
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
              {spec.kind !== 'blank' && (
                <span className="leaf-mark" aria-hidden="true">
                  {spec.kind === 'dni' ? <GroupLogo career={career} size={300} /> : <CultureEmblem culture={ornament} size={300} />}
                </span>
              )}
              {spec.kind !== 'blank' && <CultureOrnament culture={ornament} />}
              {content}
              {spec.kind !== 'blank' && <Mrz lines={footer} />}
              <p className="page-no mono" aria-hidden="true">{current + 1} / {pages}</p>
              {spec.kind !== 'blank' && <CultureOrnament culture={ornament} />}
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

      {zoom && createPortal(
        <div className="moment zoom member-zoom" style={articleStyle} role="dialog" aria-modal="true" aria-label="Sello" onClick={() => setZoom(null)}>
          <div className="moment-card" onClick={(e) => e.stopPropagation()}>
            {zoom}
            <button type="button" className="ghost moment-close" onClick={() => setZoom(null)}>Cerrar</button>
          </div>
        </div>,
        document.body,
      )}
    </section>
  )
}

/** The four slots of a visa page. The stamps this phone has not shown yet are struck one after the other the first time the page is opened. */
function VisaSlots({ spec, role, theme, onOpen }: { spec: Extract<PageSpec, { kind: 'visa' }>; role: PassportRole; theme: string; onOpen: (detail: ReactNode) => void }) {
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
  return (
    <ul className="slots">
      {Array.from({ length: PER_PAGE }, (_, i) => spec.slots[i] ?? null).map((s, i) => {
        const striking = s !== null && fresh[i]
        const at = striking ? order++ : 0
        return (
          <li key={s?.key ?? `blank${spec.record.id}-${spec.index}-${i}`} className={`slot ${s ? 'done' : 'blank'}${striking ? ' striking' : ''}`} style={striking ? ({ ['--n' as string]: at } as CSSProperties) : undefined}>
            {s ? (
              <SlotView slot={s} role={role} theme={theme} note={visaNote(s, spec.index * PER_PAGE + i, role)} onOpen={onOpen} />
            ) : (
              <div className="slot-btn">
                <span className="slot-ghost" aria-hidden="true" />
                <span className="slot-name">&nbsp;</span>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function SlotView({ slot, role, theme, note, onOpen }: { slot: VisaSlot; role: PassportRole; theme: string; note: string; onOpen: (detail: ReactNode) => void }) {
  const open = (label: string, children: ReactNode, name: string, flag: string, detail: ReactNode) => (
    <button type="button" className="slot-btn" aria-haspopup="dialog" aria-label={label} onClick={() => onOpen(detail)}>
      {children}
      <span className="slot-name">{name}</span>
      <span className="flap-mini done">{flag}</span>
      <span className="slot-note">{note}</span>
    </button>
  )
  if (slot.kind === 'entry') {
    const seal = (size: number, tilt: number) => <CultureSeal culture={slot.culture} theme={slot.theme} top="Visado de entrada" bottom={`${slot.term} · ${theme}`} size={size} tilt={tilt} />
    return open('Ver el visado de entrada', seal(92, -5), 'Visado de entrada', 'Bienvenida', (
      <>
        <p className="moment-kicker">Visado de entrada</p>
        {seal(250, 0)}
        <h2>{slot.term}</h2>
        <p className="muted">Tu pasaporte se abrió en esta inducción.</p>
      </>
    ))
  }
  if (slot.kind === 'coordinated') {
    const seal = (size: number, tilt: number) => <CultureSeal culture={slot.culture} theme={slot.theme} top="Carrera coordinada" bottom={slot.event} size={size} tilt={tilt} />
    return open(`Ver el sello de ${slot.event}`, seal(92, 4), slot.event, 'Coordinada', (
      <>
        <p className="moment-kicker">Carrera coordinada</p>
        {seal(250, 0)}
        <h2>{slot.event}</h2>
        <p className="muted">Cerrada el {new Date(slot.at).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      </>
    ))
  }
  const s = slot.stamp
  const stamp = (size: number, straight = false) => <Stamp seed={s.base_key ?? s.base_name ?? ''} name={s.base_name ?? ''} round={s.round_number} time={stampTime(s.stamped_at)} state="done" size={size} straight={straight} />
  return open(`Ver el sello de ${s.base_name}`, stamp(92), s.base_name ?? 'Base', role === 'base' ? `Ronda ${s.round_number}` : `${airportCode(s.base_name ?? '')} · R${s.round_number}`, (
    <>
      <p className="moment-kicker">{STAMP_WORD[s.kind === 'hosted' ? 'base' : 'runner'].verb} · ronda {s.round_number}</p>
      {stamp(250, true)}
      <h2>{s.base_name}</h2>
      <p className="muted">{s.event_name} · {airportCode(s.base_name ?? '')}</p>
    </>
  ))
}
