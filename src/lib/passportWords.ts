// The words printed in the passports of one induction (migrations 0064 to 0066), each signed in cursive with the nickname of whoever wrote it. Pure
// functions: who writes each text, who reads it, how it is called and how it ends, the same for the screen of the coordinator, the passport and its PDF.
import { committeeOf, committeesOfRecord } from './committees'
import { GENERATIONS } from './seals'

export type WordKind = 'coordis' | 'from_inductors' | 'committee' | 'to_lead' | 'from_neos' | 'to_group' | 'from_group'

export interface PassportWord {
  term_id: string
  kind: WordKind
  committee: string | null // null for the coordis and for the letters of a group of careers
  coordi_id?: string | null // whose letter it is: who writes it or who receives it (0065; in `from_neos`, the member who receives it, 0078)
  message: string
  author_id?: string | null
  author_name?: string | null // the nickname of whoever signs; for the letter of all the coordis, all of theirs (the database writes them)
}

/** The committee that inducts the new inductors (the user may rename it: the key stays). */
export const NEO_COMMITTEE = 'bienvenida'
export const WORDS_MAX = 3000 // what the database accepts since migration 0075 (700 before it)

export const committeeName = (key: string) => committeeOf(key)?.name ?? key
/** One text of an induction; `coordi` narrows it to the letter of one coordi (null: the one that names none). */
export const wordOf = (words: PassportWord[], termId: string, kind: WordKind, committee: string | null = null, coordi?: string | null) =>
  words.find((w) => w.term_id === termId && w.kind === kind && (w.committee ?? null) === committee && (coordi === undefined || (w.coordi_id ?? null) === coordi)) ?? null

/**
 * Whoever writes to their group of careers: they study there and coordinate a committee OTHER than the one of the new inductors (Chalecómite),
 * whose coordi writes only to that committee.
 */
export const isCareerCoordi = (record: Parameters<typeof committeesOfRecord>[0]) => committeesOfRecord(record).some((c) => c.lead && c.key !== NEO_COMMITTEE)

/**
 * The generation of the new inductors of an induction (the one that entered in its semester). What they write to each member of the Chalecómite is
 * always signed by all of it, never by one of them (0082).
 */
export const neoGeneration = (termName: string | null | undefined): string | null =>
  GENERATIONS.filter((g) => g.term && g.term === termName?.trim()).map((g) => g.name).join(' · ') || null

/** Who the names of a letter are: the coordi whose letter it is, whoever signs it and the group of careers (by what each one is called). */
export interface LetterNames { coordi?: string | null; author?: string | null; group?: string | null }

// «de el comité» is said «del comité»
const wordsFrom = (who: string) => (who.startsWith('el ') ? `del ${who.slice(3)}` : `de ${who}`)

/** Who sends a letter and who receives it. */
function letterEnds(kind: WordKind, committee: string | null, who: LetterNames): [string, string] {
  const team = committeeName(committee ?? '')
  const [from, to] =
    kind === 'coordis' ? ['los coordis', 'sus inductores']
      : kind === 'from_inductors' ? [who.author || 'los inductores', 'los coordis']
      : kind === 'committee' ? [who.author || who.coordi || 'su coordi', team]
        : kind === 'to_group' ? [who.author || who.coordi || 'su coordi', who.group || 'su carrera']
            : kind === 'to_lead' ? [who.author || `el comité ${team}`, who.coordi || 'su coordi']
              : kind === 'from_group' ? [who.author || who.group || 'su carrera', who.coordi || 'su coordi']
                : [who.author || 'los neoinductores', who.coordi || team]
  return [from, to]
}

/** «Palabras de Fulano para tal»: how a letter is called. The one of the coordi of a career goes by who writes it: «Carta de Fulano». */
export function letterTitle(kind: WordKind, committee: string | null, who: LetterNames = {}): string {
  const [from, to] = letterEnds(kind, committee, who)
  return kind === 'to_group' ? `Carta ${wordsFrom(from)}` : `Palabras ${wordsFrom(from)} para ${to}`
}

/** The line a letter ends with, over the name: in whose name it is written, or what the coordi who writes it is. */
export function signOff(kind: WordKind, committee: string | null, group?: string | null): string {
  if (kind === 'coordis') return 'Coordis de la inducción'
  if (kind === 'from_inductors') return 'En representación de los inductores'
  if (kind === 'to_lead') return `En representación del comité ${committeeName(committee ?? '')}`
  if (kind === 'from_group') return `En representación de la carrera ${group || ''}`.trim()
  if (kind === 'from_neos') return 'De toda la generación'
  if (kind === 'to_group') return group ? `Coordi de ${group}` : 'Coordi'
  return `Coordi de ${committeeName(committee ?? '')}`
}

export interface Letter {
  kind: WordKind
  committee: string | null
  title: string
  from: string // «de los coordis»: what a closed envelope says
  group: string | null // the group of careers of the letter, when it is one of those
  author: string | null // who writes it, when it is one person and it is known
  addressee: string | null // the committee or the group of careers it is written to; null: it is for the reader, who is greeted by their name
  word: PassportWord | null
}

interface Holder { term_id: string; passport_id?: string; committee?: string | null; committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[]; term: { name: string; is_current: boolean } }

/**
 * The letters of one induction that this person gets: the general ones (after the page of the induction) and the ones of each of their committees.
 * The coordis' and the committee's always have their page; the others appear when they are written, or while the induction is open.
 * `me` is what the reader is called, the group of their career and who coordinates it (migration 0078).
 */
export function lettersOf(record: Holder, words: PassportWord[], me: { name?: string | null; group?: string | null; coordis?: { id: string; name: string }[] } = {}): { general: Letter[]; byCommittee: Record<string, Letter[]> } {
  const id = record.passport_id
  const of = (kind: WordKind, committee: string | null) => words
    .filter((w) => w.term_id === record.term_id && w.kind === kind && (w.committee ?? null) === committee)
    .sort((a, b) => (a.author_name ?? '').localeCompare(b.author_name ?? '', 'es'))
  // the letters written TO a coordi carry the name of the reader; the ones a coordi writes are signed by them (`writer`: before they do)
  const generation = neoGeneration(record.term.name)
  const one = (kind: WordKind, committee: string | null, written: PassportWord | null, writer: string | null = null): Letter => {
    // the new inductors sign as their generation, before they write and whatever name was saved with the letter
    const signer = kind === 'from_neos' ? generation : null
    const word = written && signer ? { ...written, author_name: signer } : written
    const toMe = kind === 'to_lead' || kind === 'from_group' || kind === 'from_neos'
    const group = kind === 'to_group' || kind === 'from_group' ? (me.group ?? null) : null
    const author = kind === 'coordis' ? null : (word?.author_name ?? signer ?? writer)
    const who = { coordi: toMe ? me.name : null, author, group }
    const addressee = kind === 'committee' ? committeeName(committee ?? '') : kind === 'to_group' ? group : kind === 'from_inductors' ? 'Coordis' : null
    return { kind, committee, group, author, addressee, word, title: letterTitle(kind, committee, who), from: wordsFrom(letterEnds(kind, committee, who)[0]) }
  }
  const letters = (kind: WordKind, committee: string | null, rows: PassportWord[], waits: boolean): Letter[] =>
    (rows.length ? rows : waits ? [null] : []).map((word) => one(kind, committee, word))
  const open = record.term.is_current
  const mine = committeesOfRecord(record)

  // the coordis write to their inductors and do not get their own letter: they get the one the inductors write back to all of them
  const coordi = mine.some((c) => c.lead)
  const general = coordi
    ? letters('from_inductors', null, of('from_inductors', null).slice(0, 1), open)
    : letters('coordis', null, of('coordis', null).slice(0, 1), true)
  // the one of the coordi of their career: what is written (the database gives only their group's) and, while it is open, an envelope for who has not
  const written = of('to_group', null).filter((w) => w.coordi_id !== id)
  const waiting = open ? (me.coordis ?? []).filter((c) => c.id !== id && !written.some((w) => w.coordi_id === c.id)) : []
  general.push(...written.map((w) => one('to_group', null, w)), ...waiting.map((c) => one('to_group', null, null, c.name)))
  general.push(...letters('from_group', null, of('from_group', null).filter((w) => w.coordi_id === id), open && isCareerCoordi(record)))

  const byCommittee: Record<string, Letter[]> = {}
  for (const c of mine) {
    // who coordinates it does not get an envelope from themselves; a second coordi's letter shows when it is written
    const list = letters('committee', c.key, of('committee', c.key).filter((w) => !id || w.coordi_id !== id), !c.lead)
    if (c.lead) list.push(...letters('to_lead', c.key, of('to_lead', c.key).filter((w) => !w.coordi_id || w.coordi_id === id), open))
    if (c.key === NEO_COMMITTEE) list.push(...letters('from_neos', c.key, of('from_neos', c.key).filter((w) => w.coordi_id === id), open)) // one for each member
    byCommittee[c.key] = list
  }
  return { general, byCommittee }
}

export interface Candidate {
  passport_id: string
  career?: string | null
  committee: string | null
  committee_lead: boolean
  extra_committees: string[]
  extra_leads: string[]
  passports: { full_name: string; username: string; nickname?: string | null; joined_term?: string | null } | null
}

export interface CareerLike { name: string; group_id: string }
/** A group of careers; `badgeKey` and `badgeImage` are its insignia, whose drawing (or uploaded logo) is its seal. */
export interface CareerGroup { id: string; name: string; color?: string | null; badgeKey?: string | null; badgeImage?: string | null }
/** The groups of careers as the coordinator keeps them, and the careers inside each. */
export interface Careers { groups: CareerGroup[]; list: CareerLike[] }

const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** The group of careers of a written career: the same rule as the database (the same name, or the longest that contains it or is contained). */
export function careerGroupOf(career: string | null | undefined, careers: CareerLike[]): string | null {
  const want = plain(career ?? '')
  if (want.length < 2) return null
  const found = careers
    .map((c) => ({ group: c.group_id, name: plain(c.name) }))
    .filter((c) => c.name === want || want.includes(c.name) || c.name.includes(want))
    .sort((a, b) => Number(b.name === want) - Number(a.name === want) || b.name.length - a.name.length)
  return found[0]?.group ?? null
}

/** The groups of careers of the catalog, filled when it is loaded (changed in place, like the committees). */
export const CAREERS: Careers = { groups: [], list: [] }
export function setCareers(groups: CareerGroup[], list: CareerLike[]) {
  CAREERS.groups = groups
  CAREERS.list = list
}

/** What the group of a career is called (null: that career is in no group). */
export function careerGroupName(career: string | null | undefined, careers: Careers | undefined): string | null {
  const id = careerGroupOf(career, careers?.list ?? [])
  return careers?.groups.find((g) => g.id === id)?.name ?? null
}

/** How a person is called and how they sign: by their nickname (the full name only when they have none). */
export const nickOf = (person: Candidate) => person.passports?.nickname?.trim() || person.passports?.full_name || ''
const byName = (people: Candidate[]) => people.filter((p) => p.passports).sort((a, b) => nickOf(a).localeCompare(nickOf(b), 'es'))
const leads = (person: Candidate) => committeesOfRecord(person).some((c) => c.lead)

/** All the coordis of the induction: whoever coordinates a committee, the one of the carrera first. They sign the general letter together. */
export function coordisOf(people: Candidate[]): Candidate[] {
  const all = byName(people).filter(leads)
  const carrera = (p: Candidate) => committeesOfRecord(p).some((c) => c.key === 'carrera' && c.lead)
  return [...all.filter(carrera), ...all.filter((p) => !carrera(p))]
}

/** Who can be the author of a text, among the inductors of the induction. `coordi` is whose letter it is. */
export function authorsFor(kind: WordKind, committee: string | null, coordi: string | null, people: Candidate[], careers: CareerLike[]): Candidate[] {
  const sorted = byName(people)
  const of = (p: Candidate) => committeesOfRecord(p).find((c) => c.key === committee)
  if (kind === 'coordis' || kind === 'from_neos') return [] // all of them: nobody is chosen
  if (kind === 'from_inductors') return sorted.filter((p) => !leads(p)) // one of those who are not coordis
  if (kind === 'committee' || kind === 'to_group') return sorted.filter((p) => p.passport_id === coordi)
  if (kind === 'to_lead') {
    const members = sorted.filter((p) => of(p) && !of(p)!.lead)
    return members.length ? members : sorted.filter((p) => of(p) && p.passport_id !== coordi)
  }
  const receiver = sorted.find((p) => p.passport_id === coordi)
  const group = receiver ? careerGroupOf(receiver.career, careers) : null
  return group ? sorted.filter((p) => p.passport_id !== coordi && careerGroupOf(p.career, careers) === group) : []
}

/** What the page of a letter says while nobody has written it. */
export function emptyLetter(kind: WordKind, author: string | null = null): string {
  if (kind === 'coordis') return 'Tus coordis te dejarán aquí unas palabras.'
  if (kind === 'from_inductors') return 'Tus inductores te dejarán aquí unas palabras.'
  if (kind === 'committee') return 'Quien coordina tu comité te dejará aquí unas palabras.'
  if (kind === 'to_lead') return 'Tu comité te dejará aquí unas palabras.'
  if (kind === 'to_group') return `${author ?? 'Tu coordi'} te dejará aquí unas palabras.`
  if (kind === 'from_group') return 'Tu grupo de carrera te dejará aquí unas palabras.'
  return author ? `La generación ${author} dejará aquí sus palabras.` : 'Los neoinductores dejarán aquí sus palabras.'
}

// ---------- the signature ----------

/** What is written in cursive over the name: the nickname of whoever wrote it; the general letter, all the coordis together. */
export const COORDIS_SIGNATURE = 'Los coordis'
export const NEOS_SIGNATURE = 'Los neoinductores' // when no generation entered in that semester
export const signatureOf = (word: PassportWord): string | null =>
  word.kind === 'coordis' ? COORDIS_SIGNATURE : word.author_name?.trim() || (word.kind === 'from_neos' ? NEOS_SIGNATURE : null)
/** The name under the line: the generation is already the signature, so it is not said twice. */
export const signedName = (word: PassportWord): string | null => (word.kind === 'from_neos' ? null : (word.author_name ?? null))
