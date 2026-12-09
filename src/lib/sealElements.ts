import { loadEventSeals, type EventSeal, type SealKind } from './eventSeals'
import { supabase } from './supabase'

// Every element of a carrera that can carry a seal: its theme, each subtheme, each base and its coordi (the committees have ONE logo for ever, made in the workshop from a picture: they are not sealed per carrera).
// The seals are CREATED in one place (Administración global → Sellos); the sections only show the ones that belong to them.
export interface SealElement {
  kind: SealKind
  ref: string
  name: string
  theme?: string // subtheme: the key of the theme it belongs to
  template?: string | null // theme: the template the theme of the carrera was copied from (mitologias…)
  sealKey?: string | null // base: the seal it prints (0060; undefined before the migration)
}

export interface SealEvent {
  id: string
  code?: string | null // the induction: 2710
  term_id?: string | null
  coordinator_id?: string | null
}

/** The sections a seal can be made for, with the words the screens use. `kind` 'generation', 'group' and 'committee' are global (no carrera); the rest belong to ONE carrera. */
export type SealSection = SealKind | 'generation' | 'group' | 'committee'
export const SECTIONS: { kind: SealSection; title: string; one: string; rule: string; perCarrera: boolean }[] = [
  { kind: 'generation', title: 'Generaciones', one: 'generación', rule: 'Las generaciones son permanentes: su sello vale para todas las inducciones.', perCarrera: false },
  { kind: 'group', title: 'Grupos de carreras', one: 'grupo de carreras', rule: 'El sello de cada grupo de carreras es el icono central de su insignia, en el color del grupo, y vale para todas las inducciones.', perCarrera: false },
  { kind: 'committee', title: 'Comités', one: 'comité', rule: 'El logo de cada comité es permanente: solo se sube la imagen y el círculo y el nombre ya están definidos. De ella se crean solos el logo dorado sobre negro (de quien coordina) y el de color del comité sobre negro y sobre blanco.', perCarrera: false },
  { kind: 'theme', title: 'Temática', one: 'temática', rule: 'Cada carrera tiene su temática y su sello único.', perCarrera: true },
  { kind: 'subtheme', title: 'Subtemáticas', one: 'subtemática', rule: 'Cada subtemática de la carrera tiene su sello, distinto al de las demás.', perCarrera: true },
  { kind: 'base', title: 'Bases', one: 'base', rule: 'Cada carrera tiene hasta 15 sellos de bases: aquí se cargan y se editan; qué base imprime cada uno se elige en las Bases de la carrera.', perCarrera: true },
]
export const sectionOf = (kind: string) => SECTIONS.find((s) => s.kind === kind)

export async function loadSealElements(event: SealEvent): Promise<SealElement[]> {
  if (!supabase) return []
  const eventId = event.id
  const [th, ppl, bs] = await Promise.all([
    event.term_id ? supabase.from('themes').select('key, name, template_of').eq('term_id', event.term_id).maybeSingle() : Promise.resolve({ data: null }),
    event.coordinator_id ? supabase.from('passports').select('id, full_name').eq('id', event.coordinator_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('bases').select('id, name, seal_key').eq('event_id', eventId).order('sort_order'),
  ])
  const bases = bs.error ? await supabase.from('bases').select('id, name').eq('event_id', eventId).order('sort_order') : bs // before migration 0060
  const out: SealElement[] = []
  const theme = th.data as { key: string; name: string; template_of: string | null } | null
  if (theme) {
    out.push({ kind: 'theme', ref: theme.key, name: theme.name, template: theme.template_of })
    const cu = await supabase.from('theme_cultures').select('key, name').eq('theme_key', theme.key).order('sort_order')
    for (const c of cu.data ?? []) out.push({ kind: 'subtheme', ref: c.key as string, name: c.name as string, theme: theme.key })
  }
  for (const b of (bases.data ?? []) as { id: string; name: string; seal_key?: string | null }[]) out.push({ kind: 'base', ref: b.id, name: b.name, sealKey: b.seal_key })
  const coordi = ppl.data as { id: string; full_name: string } | null
  if (coordi) out.push({ kind: 'coordinator', ref: coordi.id, name: `Coordi: ${coordi.full_name}` })
  return out
}

export async function loadElementsAndSeals(event: SealEvent): Promise<{ elements: SealElement[]; seals: EventSeal[] }> {
  const [elements, seals] = await Promise.all([loadSealElements(event), loadEventSeals(event.id)])
  return { elements, seals }
}

/** The link to the workshop that opens the editor of one element. */
export const workshopLink = (kind: SealSection, eventId: string | null, ref?: string) => {
  const q = new URLSearchParams({ kind })
  if (eventId) q.set('event', eventId)
  if (ref) q.set('ref', ref)
  return `/admin/sellos?${q.toString()}`
}
