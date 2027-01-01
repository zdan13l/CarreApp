// The collection of committees of a person: one stamp for every induction they spent in a committee, six to a sheet of the passport.
import { bakedLogoUrl, COMMITTEES, committeeOf, committeesOfRecord, hasFileLogo, type Committee } from './committees'
import { photoUrl } from './storage'

export interface CommitteeStamp {
  committee: string
  term: string // the induction
  lead: boolean // coordinated it then: the stamp is gold
}
export interface StampSheet {
  stamps: CommitteeStamp[]
  /** The committees the person has not been in, drawn faint under the stamps of the LAST sheet; null on the sheets before it. */
  others: Committee[] | null
}
export const STAMPS_PER_SHEET = 6

type Held = { committee?: string | null; committee_lead?: boolean; extra_committees?: string[]; extra_leads?: string[]; term: { name: string } }

/** Every stamp of a person, the oldest first (the records come the newest first). */
export function committeeStampsOf(records: Held[]): CommitteeStamp[] {
  return [...records].reverse().flatMap((r) => committeesOfRecord(r).filter((m) => committeeOf(m.key)).map((m) => ({ committee: m.key, term: r.term.name, lead: m.lead })))
}

/** The stamps cut into sheets. A person who was never in a committee still has one sheet, with every committee waiting. */
export function stampSheetsOf(records: Held[]): StampSheet[] {
  const stamps = committeeStampsOf(records)
  const others = COMMITTEES.filter((c) => !stamps.some((s) => s.committee === c.key))
  const count = Math.max(1, Math.ceil(stamps.length / STAMPS_PER_SHEET))
  return Array.from({ length: count }, (_, i) => ({ stamps: stamps.slice(i * STAMPS_PER_SHEET, (i + 1) * STAMPS_PER_SHEET), others: i === count - 1 ? others : null }))
}

/** The picture printed in the middle of a stamp: the drawing of the logo without its name (`logo`, dark on white), or the picture uploaded in
 * the seal workshop (`picture`, white ink on transparent). Null: a committee without a logo prints its initial. */
export interface StampArt {
  href: string
  kind: 'logo' | 'picture'
}
export function stampArtOf(c: Committee): StampArt | null {
  if (c.logoPath) {
    const href = photoUrl(c.logoPath)
    return href ? { href, kind: 'picture' } : null
  }
  return hasFileLogo(c.key) ? { href: bakedLogoUrl(c.key, false, 'blanco'), kind: 'logo' } : null
}
