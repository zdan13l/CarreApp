// The words printed in the passports of one induction (migrations 0064 and 0065), each signed by whoever wrote it. Pure functions: who writes each
// text, who reads it and how it is called, the same for the screen of the coordinator, the passport and its PDF.
import { committeeOf, committeesOfRecord } from './committees'

export type WordKind = 'coordis' | 'committee' | 'to_lead' | 'to_neos' | 'from_neos' | 'to_group' | 'from_group'

export interface PassportWord {
  term_id: string
  kind: WordKind
  committee: string | null // null for the coordis and for the letters of a group of careers
  coordi_id?: string | null // whose letter it is: the coordi who writes it or who receives it (migration 0065)
  message: string
  author_id?: string | null
  author_name?: string | null // for the letter of all the coordis, their names (the database writes them)
  signature?: string | null // a data:image/png picture (or a stroke drawn before only pictures were taken)
}

/** The committee that inducts the new inductors (the user may rename it: the key stays). */
export const NEO_COMMITTEE = 'bienvenida'
export const WORDS_MAX = 700

export const committeeName = (key: string) => committeeOf(key)?.name ?? key
/** One text of an induction; `coordi` narrows it to the letter of one coordi (null: the one that names none). */
export const wordOf = (words: PassportWord[], termId: string, kind: WordKind, committee: string | null = null, coordi?: string | null) =>
  words.find((w) => w.term_id === termId && w.kind === kind && (w.committee ?? null) === committee && (coordi === undefined || (w.coordi_id ?? null) === coordi)) ?? null

/** A new inductor of an induction: they entered the induction in its same semester. */
export const isNeo = (joinedTerm: string | null | undefined, termName: string) => Boolean(joinedTerm?.trim()) && joinedTerm!.trim() === termName.trim()

/** What is printed under the signature: who they are when they write that text. */
export function signerRole(kind: WordKind, committee: string | null, termName: string): string {
  if (kind === 'coordis') return 'Coordis de la inducción'
  if (kind === 'to_group') return 'Coordi de la inducción'
  if (kind === 'from_group') return 'De tu grupo de carrera'
  if (kind === 'from_neos') return `Neoinductor · ${termName}`
  const name = committeeName(committee ?? '')
  return kind === 'to_lead' ? `Comité ${name}` : `Coordi de ${name}`
}

export interface Letter {
  kind: WordKind
  committee: string | null
  title: string
  word: PassportWord | null
}

interface Holder { term_id: string; passport_id?: string; committee?: string | null; committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[]; term: { name: string; is_current: boolean } }

const titleOf = (kind: WordKind, committee: string | null) =>
  kind === 'coordis' ? 'De tus coordis'
    : kind === 'to_neos' ? 'Para ti, neoinductor'
      : kind === 'from_neos' ? 'De los neoinductores'
        : kind === 'to_group' ? 'De tu coordi'
          : kind === 'from_group' ? 'De tu grupo de carrera'
            : kind === 'to_lead' ? `De tu comité ${committeeName(committee ?? '')}`
              : `De quien coordina ${committeeName(committee ?? '')}`

/**
 * The letters of one induction that this person gets: the general ones (after the page of the induction) and the ones of each of their committees.
 * The coordis' and the committee's always have their page; the others appear when they are written, or while the induction is open.
 */
export function lettersOf(record: Holder, joinedTerm: string | null | undefined, words: PassportWord[]): { general: Letter[]; byCommittee: Record<string, Letter[]> } {
  const me = record.passport_id
  const of = (kind: WordKind, committee: string | null) => words
    .filter((w) => w.term_id === record.term_id && w.kind === kind && (w.committee ?? null) === committee)
    .sort((a, b) => (a.author_name ?? '').localeCompare(b.author_name ?? '', 'es'))
  const letters = (kind: WordKind, committee: string | null, rows: PassportWord[], waits: boolean): Letter[] =>
    (rows.length ? rows : waits ? [null] : []).map((word) => ({ kind, committee, title: titleOf(kind, committee), word }))
  const open = record.term.is_current
  const mine = committeesOfRecord(record)

  const general = letters('coordis', null, of('coordis', null).slice(0, 1), true)
  if (isNeo(joinedTerm, record.term.name)) general.push(...letters('to_neos', NEO_COMMITTEE, of('to_neos', NEO_COMMITTEE), open))
  general.push(...letters('to_group', null, of('to_group', null).filter((w) => w.coordi_id !== me), false)) // the database gives only the ones of their group
  general.push(...letters('from_group', null, of('from_group', null).filter((w) => w.coordi_id === me), open && mine.some((c) => c.lead)))

  const byCommittee: Record<string, Letter[]> = {}
  for (const c of mine) {
    const list = letters('committee', c.key, of('committee', c.key), true)
    if (c.lead) list.push(...letters('to_lead', c.key, of('to_lead', c.key).filter((w) => !w.coordi_id || w.coordi_id === me), open))
    if (c.key === NEO_COMMITTEE) list.push(...letters('from_neos', c.key, of('from_neos', c.key), open))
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
  passports: { full_name: string; username: string; nickname?: string | null; joined_term?: string | null; second_career?: string | null } | null
}

export interface CareerLike { name: string; group_id: string }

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

/** The groups of careers of a person: the one of their career and, in a double program, the other one. */
export const careerGroupsOf = (person: Candidate, careers: CareerLike[]): string[] =>
  [...new Set([careerGroupOf(person.career, careers), careerGroupOf(person.passports?.second_career, careers)].filter((g): g is string => g !== null))]

const byName = (people: Candidate[]) => people.filter((p) => p.passports).sort((a, b) => a.passports!.full_name.localeCompare(b.passports!.full_name, 'es'))
const leads = (person: Candidate) => committeesOfRecord(person).some((c) => c.lead)

/** All the coordis of the induction: whoever coordinates a committee, the one of the carrera first. They sign the general letter together. */
export function coordisOf(people: Candidate[]): Candidate[] {
  const all = byName(people).filter(leads)
  const carrera = (p: Candidate) => committeesOfRecord(p).some((c) => c.key === 'carrera' && c.lead)
  return [...all.filter(carrera), ...all.filter((p) => !carrera(p))]
}

/** Who can be the author of a text, among the inductors of the induction. `coordi` is whose letter it is. */
export function authorsFor(kind: WordKind, committee: string | null, coordi: string | null, people: Candidate[], termName: string, careers: CareerLike[]): Candidate[] {
  const sorted = byName(people)
  const of = (p: Candidate) => committeesOfRecord(p).find((c) => c.key === committee)
  if (kind === 'coordis') return [] // all of them: nobody is chosen
  if (kind === 'committee' || kind === 'to_neos' || kind === 'to_group') return sorted.filter((p) => p.passport_id === coordi)
  if (kind === 'from_neos') return sorted.filter((p) => isNeo(p.passports?.joined_term, termName))
  if (kind === 'to_lead') {
    const members = sorted.filter((p) => of(p) && !of(p)!.lead)
    return members.length ? members : sorted.filter((p) => of(p) && p.passport_id !== coordi)
  }
  const receiver = sorted.find((p) => p.passport_id === coordi)
  const groups = receiver ? careerGroupsOf(receiver, careers) : []
  return sorted.filter((p) => p.passport_id !== coordi && careerGroupsOf(p, careers).some((g) => groups.includes(g)))
}

/** What the page of a letter says while nobody has written it. */
export function emptyLetter(kind: WordKind, committee: string | null): string {
  if (kind === 'coordis') return 'Tus coordis te dejarán aquí unas palabras.'
  if (kind === 'committee') return 'Quien coordina tu comité te dejará aquí unas palabras.'
  if (kind === 'to_lead') return 'Tu comité te dejará aquí unas palabras.'
  if (kind === 'to_neos') return `Aquí te escribirá quien coordina ${committeeName(committee ?? '')}.`
  if (kind === 'to_group') return 'Tu coordi te dejará aquí unas palabras.'
  if (kind === 'from_group') return 'Tu grupo de carrera te dejará aquí unas palabras.'
  return 'Los neoinductores dejarán aquí sus palabras.'
}

// ---------- the signature ----------

export const SIGNATURE_WIDTH = 600
export const SIGNATURE_HEIGHT = 200

export const isPictureSignature = (signature: string) => signature.startsWith('data:image/png;base64,')

/** The signature of all the coordis together: a flourish the app draws, over their names. */
export const COORDIS_FLOURISH = 'M196 66 C150 34 92 72 96 112 C100 152 160 148 200 112 C214 100 226 92 232 100 C240 110 214 138 232 140 C252 142 262 100 282 100 C296 100 270 140 292 138 C312 136 322 98 336 98 L326 138 C340 104 358 94 368 102 C378 112 358 140 376 140 C398 140 420 74 432 48 C440 32 452 40 442 62 L408 138 C420 108 446 94 456 108 C464 122 446 142 470 136 C486 132 496 120 510 112 M82 172 C190 150 350 160 520 138'

/** What is drawn as the signature of a text: the flourish for all the coordis, the picture of its author for the rest. */
export const signatureOf = (word: PassportWord): string | null => (word.kind === 'coordis' ? COORDIS_FLOURISH : (word.signature ?? null))

/** The signature this person already uploaded in another text of the induction (nobody uploads it twice). */
export const uploadedSignature = (words: PassportWord[], authorId: string): string | null => words.find((w) => w.author_id === authorId && w.signature)?.signature ?? null
