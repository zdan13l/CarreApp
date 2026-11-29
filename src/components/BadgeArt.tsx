import { photoUrl } from '../lib/storage'
import type { BadgeItem } from '../lib/badges'
import { INSIGNIA_KEYS, MedallaBadge } from './Insignia'

/**
 * The medal of one insignia (the Cruz San Pedro Claver of the Javeriana): the general one, or the one of a group of careers, with the name of the group
 * engraved in its ring. The centre of the enamel is the picture the coordinator uploaded, as its logo; until there is one, it is the drawing the app has
 * for the five groups it was made with, or the initial of a group that is new.
 */
export default function BadgeArt({ item, size = 150, ribbon = true }: { item: BadgeItem; size?: number; ribbon?: boolean }) {
  const picture = photoUrl(item.badge?.image_path ?? null)
  if (item.general) return <MedallaBadge career="general" size={size} ribbon={ribbon} picture={picture} />
  const known = item.badge && (INSIGNIA_KEYS as string[]).includes(item.badge.key) ? (item.badge.key as (typeof INSIGNIA_KEYS)[number]) : null
  return <MedallaBadge career={known ?? 'sistemas'} label={item.name} size={size} ribbon={ribbon} picture={picture} initial={known || picture ? undefined : item.name} />
}
