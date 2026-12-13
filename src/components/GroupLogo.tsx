import { CAREERS } from '../lib/passportWords'
import { groupLogoOf } from '../lib/groupLogo'
import GroupSeal from './GroupSeal'

// The logo of the group of careers of a career, the one made in «Carreras y temáticas»: the drawing of its insignia printed in the colour of the group.
// On the dark cover (`onDark`) the colour is lightened so every group reads on the navy plate; on the paper it keeps its own colour; the cover of
// the passport prints it all in gold (`gold`): the same drawing for everybody, the colour of the group stays on the paper pages.
export default function GroupLogo({ career, size = 64, onDark = false, gold = false }: { career: string | null | undefined; size?: number; onDark?: boolean; gold?: boolean }) {
  const logo = groupLogoOf(career, CAREERS)
  const colour = gold ? 'var(--on-hero-gold)' : onDark ? `color-mix(in srgb, ${logo.colour} 62%, var(--on-hero))` : logo.colour
  return <GroupSeal groupKey={logo.key} imageUrl={logo.image} initial={logo.initial} color={colour} size={size} label={logo.name ? `Logo de ${logo.name}` : 'Logo de tu grupo de carrera'} />
}
