import type { CSSProperties } from 'react'
import { GROUP_MEDAL_CAREER } from '../lib/careers'
import { groupLogoOf } from '../lib/groupLogo'
import { initialsOf } from '../lib/seals'
import { CAREERS } from '../lib/passportWords'
import GroupSeal from './GroupSeal'

// Who has no photo in the page of their generation: a tile in the colour of their group of careers, its drawing faint in a corner and their
// initials in relief. A career that is in no group takes the colour of the generation (`fallback`).
export default function CareerInitials({ name, career, fallback }: { name: string; career: string | null | undefined; fallback: string }) {
  const logo = groupLogoOf(career, CAREERS)
  const grouped = Boolean(logo.name || logo.key)
  const drawn = grouped && Boolean(logo.image || (logo.key && GROUP_MEDAL_CAREER[logo.key]))
  return (
    <span className="career-initials" style={{ '--tile': grouped ? logo.colour : fallback } as CSSProperties}>
      {drawn && (
        <i aria-hidden="true">
          <GroupSeal groupKey={logo.key} imageUrl={logo.image} initial={logo.initial} color="var(--on-hero)" size={100} />
        </i>
      )}
      <b>{initialsOf(name)}</b>
    </span>
  )
}
