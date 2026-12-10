// The words printed in the passports of one induction (migration 0064), each signed by whoever wrote it. Pure functions: who writes each text,
// who reads it and how it is called, the same for the screen of the coordinator, the passport and its PDF.
import { committeeOf, committeesOfRecord } from './committees'

export type WordKind = 'coordis' | 'committee' | 'to_lead' | 'to_neos' | 'from_neos'

export interface PassportWord {
  term_id: string
  kind: WordKind
  committee: string | null // null only for the coordis
  message: string
  author_id?: string | null
  author_name?: string | null
  signature?: string | null // an SVG path drawn on the screen, or a data:image/png picture
}

/** The committee that inducts the new inductors (the user may rename it: the key stays). */
export const NEO_COMMITTEE = 'bienvenida'
export const WORDS_MAX = 700

export const committeeName = (key: string) => committeeOf(key)?.name ?? key
export const wordOf = (words: PassportWord[], termId: string, kind: WordKind, committee: string | null = null) =>
  words.find((w) => w.term_id === termId && w.kind === kind && (w.committee ?? null) === committee) ?? null

/** A new inductor of an induction: they entered the induction in its same semester. */
export const isNeo = (joinedTerm: string | null | undefined, termName: string) => Boolean(joinedTerm?.trim()) && joinedTerm!.trim() === termName.trim()

/** What is printed under the signature: who they are when they write that text. */
export function signerRole(kind: WordKind, committee: string | null, termName: string): string {
  if (kind === 'coordis') return 'Coordi de la inducción'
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

interface Holder { term_id: string; committee?: string | null; committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[]; term: { name: string; is_current: boolean } }

const titleOf = (kind: WordKind, committee: string | null) =>
  kind === 'coordis' ? 'De tus coordis'
    : kind === 'to_neos' ? 'Para ti, neoinductor'
      : kind === 'from_neos' ? 'De los neoinductores'
        : kind === 'to_lead' ? `De tu comité ${committeeName(committee ?? '')}`
          : `De quien coordina ${committeeName(committee ?? '')}`

/**
 * The letters of one induction that this person gets: the general ones (on the page of the induction) and the ones of each of their committees.
 * The coordis' and the committee's always have their page; the others appear when they are written, or while the induction is open.
 */
export function lettersOf(record: Holder, joinedTerm: string | null | undefined, words: PassportWord[]): { general: Letter[]; byCommittee: Record<string, Letter[]> } {
  const letter = (kind: WordKind, committee: string | null): Letter => ({ kind, committee, title: titleOf(kind, committee), word: wordOf(words, record.term_id, kind, committee) })
  const waits = (l: Letter) => Boolean(l.word) || record.term.is_current
  const general = [letter('coordis', null)]
  if (isNeo(joinedTerm, record.term.name)) general.push(...[letter('to_neos', NEO_COMMITTEE)].filter(waits))
  const byCommittee: Record<string, Letter[]> = {}
  for (const c of committeesOfRecord(record)) {
    const mine = [letter('committee', c.key)]
    if (c.lead) mine.push(...[letter('to_lead', c.key)].filter(waits))
    if (c.key === NEO_COMMITTEE) mine.push(...[letter('from_neos', c.key)].filter(waits))
    byCommittee[c.key] = mine
  }
  return { general, byCommittee }
}

export interface Candidate {
  passport_id: string
  committee: string | null
  committee_lead: boolean
  extra_committees: string[]
  extra_leads: string[]
  passports: { full_name: string; username: string; nickname?: string | null; joined_term?: string | null } | null
}

/** Who can be the author of a text, among the inductors of the induction. */
export function authorsFor(kind: WordKind, committee: string | null, people: Candidate[], termName: string): Candidate[] {
  const name = (c: Candidate) => c.passports?.full_name ?? ''
  const sorted = [...people].filter((p) => p.passports).sort((a, b) => name(a).localeCompare(name(b), 'es'))
  const of = (p: Candidate) => committeesOfRecord(p).find((c) => c.key === committee)
  if (kind === 'coordis') {
    const leads = sorted.filter((p) => committeesOfRecord(p).some((c) => c.lead))
    const carrera = (p: Candidate) => committeesOfRecord(p).some((c) => c.key === 'carrera' && c.lead)
    return [...leads.filter(carrera), ...leads.filter((p) => !carrera(p))]
  }
  if (kind === 'from_neos') return sorted.filter((p) => isNeo(p.passports?.joined_term, termName))
  if (kind === 'to_lead') {
    const members = sorted.filter((p) => of(p) && !of(p)!.lead)
    return members.length ? members : sorted.filter((p) => of(p))
  }
  return sorted.filter((p) => of(p)?.lead)
}

/** What the page of a letter says while nobody has written it. */
export function emptyLetter(kind: WordKind, committee: string | null): string {
  if (kind === 'coordis') return 'Tus coordis te dejarán aquí unas palabras.'
  if (kind === 'committee') return 'Quien coordina tu comité te dejará aquí unas palabras.'
  if (kind === 'to_lead') return 'Tu comité te dejará aquí unas palabras.'
  if (kind === 'to_neos') return `Aquí te escribirá quien coordina ${committeeName(committee ?? '')}.`
  return 'Los neoinductores dejarán aquí sus palabras.'
}

// ---------- the signature ----------

export const SIGNATURE_WIDTH = 600
export const SIGNATURE_HEIGHT = 200

export type Stroke = [number, number][]

/** The strokes drawn on the pad as one SVG path with whole numbers (a dot is a line to itself, so it shows). */
export function signaturePath(strokes: Stroke[]): string {
  const at = ([x, y]: [number, number]) => `${Math.round(Math.min(SIGNATURE_WIDTH, Math.max(0, x)))} ${Math.round(Math.min(SIGNATURE_HEIGHT, Math.max(0, y)))}`
  return strokes
    .filter((s) => s.length > 0)
    .map((s) => `M${at(s[0])} ${(s.length > 1 ? s.slice(1) : s).map((p) => `L${at(p)}`).join(' ')}`)
    .join(' ')
}

export const isPictureSignature = (signature: string) => signature.startsWith('data:image/png;base64,')
