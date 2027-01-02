import { Crown } from 'lucide-react'
import type { ReactNode } from 'react'
import { callName, type PassportPersonRow } from '../lib/passports'
import PhotoImg, { hasPhoto } from './PhotoImg'

const initialsOfName = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'

// The people of a page of the passport (who is in the generation, the committee, the group or the base), as the photos of a document: square
// portraits of one size in centred rows, the name under each. The person reading and whoever coordinates get a golden frame.
export default function PeoplePortraits({ people, size, className = '', fullName = false, detail, blank, onOpen }: {
  people: (PassportPersonRow & { me?: boolean })[]
  /** `m`: the coordis; `s`: a whole committee, generation, group or base. */
  size: 'm' | 's'
  className?: string
  fullName?: boolean
  /** What goes under the name: the boarding pass writes the career and the seat. */
  detail?: (person: PassportPersonRow, index: number) => ReactNode
  /** What stands for who has no photo, instead of the plain initials. */
  blank?: (person: PassportPersonRow) => ReactNode
  /** Tapping a person opens them big. */
  onOpen?: (person: PassportPersonRow) => void
}) {
  return (
    <ul className={`portraits ${size}${className ? ` ${className}` : ''}`}>
      {people.map((m, i) => {
        const name = m.me ? 'Tú' : callName(m)
        return (
          <li key={m.person_id} className={m.me ? 'me' : m.is_lead ? 'lead' : undefined}>
            <button type="button" className="ghost portrait-btn" aria-haspopup="dialog" aria-label={`Ver la foto y la carrera de ${m.full_name}${m.is_lead ? ', coordi' : ''}`} onClick={() => onOpen?.(m)}>
              <span className="portrait" aria-hidden="true">
                <span className="portrait-photo">
                  {blank && !hasPhoto(m.photo_path) ? blank(m) : <span>{initialsOfName(m.full_name)}</span>}
                  {hasPhoto(m.photo_path) && <PhotoImg path={m.photo_path} eager />}
                </span>
                {m.is_lead && <span className="portrait-crown"><Crown size={12} fill="currentColor" /></span>}
              </span>
              <strong className={name.split(/\s+/).some((w) => w.length >= 10) ? 'long' : undefined}>{name}</strong>
              {fullName && callName(m) !== m.full_name && <small>{m.full_name}</small>}
              {detail?.(m, i)}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
