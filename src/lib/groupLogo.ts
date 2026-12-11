import { careerKey } from '../components/CareerEmblem'
import { fixedToneOf, toneColourOf } from './groupTone'
import { careerGroupOf, type CareerGroup, type Careers } from './passportWords'

// The LOGO of a group of careers as the coordinator sees it in «Carreras y temáticas»: the seal of its insignia printed in the colour of the group (Sistemas
// orange, Biomec green, Tronicas red, Industrial yellow, Civil blue, the colour the coordi chose, or one of the next tones). The passport shows the logo of
// the group of the career of the person on its cover and on its identity page, never the generic mark of the career.
export interface GroupLogo {
  name: string | null // the group of careers, when the career belongs to one
  key: string | undefined // the key of its insignia (sistemas, tronicas…), for the drawing the app already has
  image: string | null // the picture the coordinator uploaded to its insignia
  colour: string // a CSS colour (a `--tone-*` token or the one the coordi picked)
  initial: string // for a career without drawing or picture
}

const FALLBACK_VAR: Record<string, string> = { sistemas: 'orange', biomec: 'green', tronicas: 'red', industrial: 'yellow', civil: 'blue' }

/** The logo of the group of a career. Without the catalog (or for a career that is in no group) the drawing comes from the career itself. */
export function groupLogoOf(career: string | null | undefined, careers: Careers | undefined): GroupLogo {
  const text = career?.trim() ?? ''
  const groups = careers?.groups ?? []
  const id = careerGroupOf(text, careers?.list ?? [])
  const group: CareerGroup | undefined = groups.find((g) => g.id === id)
  if (group) {
    const keyOf = (gid: string) => groups.find((x) => x.id === gid)?.badgeKey
    const tone = fixedToneOf(group, group.badgeKey)
    return { name: group.name, key: group.badgeKey ?? tone, image: group.badgeImage ?? null, colour: toneColourOf(groups, group, keyOf), initial: group.name }
  }
  const key = careerKey(text)
  const own = key === 'general' ? undefined : key === 'tronicas' || key === 'biomec' || key === 'sistemas' || key === 'industrial' || key === 'civil' ? key : undefined
  return { name: null, key: own, image: null, colour: own ? `var(--tone-${FALLBACK_VAR[own]})` : 'var(--pass-gold)', initial: text }
}
