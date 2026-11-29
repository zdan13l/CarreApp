import { GROUP_MEDAL_CAREER } from '../lib/careers'
import { photoUrl } from '../lib/storage'
import type { BadgeItem } from '../lib/badges'
import Insignia, { MedallaBadge } from './Insignia'

/**
 * The drawing of one insignia: the picture the coordinator uploaded, or the medal the app has for it (the general one, or the one of the five groups
 * it was made with), or the initial of the group when it has neither.
 */
export default function BadgeArt({ item, size = 150, ribbon = true }: { item: BadgeItem; size?: number; ribbon?: boolean }) {
  const url = photoUrl(item.badge?.image_path ?? null)
  if (url) return <img src={url} alt={`Insignia ${item.name}`} width={size} height={size} style={{ objectFit: 'contain' }} />
  if (item.general) return <MedallaBadge career="general" size={size} ribbon={ribbon} />
  const career = item.badge ? GROUP_MEDAL_CAREER[item.badge.key] : undefined
  if (career) return <Insignia career={career} size={size} ribbon={ribbon} />
  return <span className="ink-seal" role="img" aria-label={`Insignia ${item.name}`}>{item.name.trim().charAt(0).toUpperCase()}</span>
}
