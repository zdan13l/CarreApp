import MythologySeal from './MythologySeal'
import EventSealView from './EventSealView'
import { SubthemeSeal } from './Seals'
import Stamp from './Stamp'
import { imageUrl, type EventSeal } from '../lib/eventSeals'
import type { SealElement } from '../lib/sealElements'

// The seal of an element of a carrera as it is shown in the panel: the one made for this carrera in the workshop, or, while none was made, the
// seal the app has always had (subtheme and base) or the first letter (theme). A subtheme of Mitologías has its medal; in another theme it is a
// stamp that carries, on its lower band, the induction it is used in (`induction`: «2710»).
export default function ElementSeal({ element, seal, size = 64, induction }: { element: SealElement; seal?: EventSeal; size?: number; induction?: string | null }) {
  const e = element
  if (!seal && e.kind === 'theme' && e.template === 'mitologias') return <MythologySeal size={size} label={`Sello de ${e.name}`} />
  if (seal || e.kind === 'theme' || e.kind === 'coordinator') {
    return <EventSealView shape={seal?.shape ?? 'circle'} color={seal?.color ?? 'currentColor'} imageUrl={imageUrl(seal?.image_path ?? null)} initial={e.name} gold={e.kind === 'coordinator'} size={size} label={`Sello de ${e.name}`} />
  }
  if (e.kind === 'subtheme' && e.theme) return <SubthemeSeal culture={e.ref} theme={e.theme} top={e.name.toUpperCase()} bottom={induction || 'INDUCCIÓN'} size={size} tilt={0} />
  return <Stamp seed={e.ref} name={e.name} round={0} state="stamped" size={size} straight />
}

/** One line under the name, only when it says something the seal itself does not show ('' otherwise: a seal of its own, or the one of Mitologías). */
export function sealNote(element: SealElement, seal?: EventSeal, mythology = true): string {
  if (element.kind === 'coordinator') return 'Dorado: se pone solo al elegir al coordi'
  if (seal) return ''
  if (element.kind === 'theme') return element.template === 'mitologias' ? '' : 'sin sello todavía'
  if (element.kind === 'subtheme' || element.kind === 'base') return mythology ? '' : 'todavía no tiene sello propio en esta carrera'
  return 'sin sello todavía'
}
