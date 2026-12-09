import { bumpCatalog } from './catalogStore'
import type { EventSeal, SealKind } from './eventSeals'
import { imageUrl } from './eventSeals'
import { setBaseOverrides, setSealEdits, type FrameKind } from './seals'
import { supabase } from './supabase'
import { themeOf } from './themes'

// The seals of every carrera (migration 0037/0038), kept in memory so the passports and the screens can use the ones of THEIR carrera: the
// subtheme of the culture, the committee seals, the base stamps. An element without an edited seal keeps the app's own drawing.
let seals: EventSeal[] = []
let events: { id: string; term_id: string | null; is_test: boolean }[] = []
let templates = new Map<string, string | null>() // term -> the template its theme was copied from (mitologias…)

export async function loadAllEventSeals(): Promise<void> {
  if (!supabase) return
  const [s, e, t] = await Promise.all([
    supabase.from('event_seals').select('id, event_id, kind, ref, shape, color, image_path'),
    supabase.from('events').select('id, term_id, is_test'),
    supabase.from('themes').select('term_id, template_of').not('term_id', 'is', null),
  ])
  if (s.error || e.error) return
  templates = new Map(((t.error ? [] : (t.data ?? [])) as { term_id: string; template_of: string | null }[]).map((x) => [x.term_id, x.template_of]))
  seals = (s.data ?? []) as EventSeal[]
  events = (e.data ?? []) as typeof events
  setBaseOverrides(new Map(seals.filter((x) => x.kind === 'base').map((x) => [x.ref, { shape: x.shape, color: x.color, file: imageUrl(x.image_path) }])))
  // the 15 of the app edited for one carrera (0060)
  setSealEdits(new Map(seals.filter((x) => x.kind === 'seal').map((x) => [`${x.event_id}:${x.ref}`, { shape: x.shape as FrameKind, color: x.color, file: imageUrl(x.image_path) }])))
  bumpCatalog()
}

/** The carrera of a semester (the real one before the test one, if they share it). */
export const eventOfTerm = (termId: string | null | undefined): string | null =>
  termId ? ([...events].filter((e) => e.term_id === termId).sort((a, b) => Number(a.is_test) - Number(b.is_test))[0]?.id ?? null) : null

/**
 * Do the drawings the app has always had (the 15 stamps of the bases, the cultures, the committee seals, the seal of the theme) belong to this
 * carrera? They are the ones of the theme MITOLOGÍAS (the induction 2710; the test carrera has its own made-up theme since 0058). A carrera whose
 * theme comes from another template does not use them: it makes its own seals in the workshop and, until then, shows the general symbols. Without a carrera, or before its theme is
 * known, they are used as they always were.
 */
export const usesMythology = (eventId: string | null | undefined): boolean => {
  const e = eventId ? events.find((x) => x.id === eventId) : null
  if (!e?.term_id || !templates.has(e.term_id)) return true
  return templates.get(e.term_id) === 'mitologias'
}

export const eventOfTheme = (themeKey: string): string | null => eventOfTerm(themeOf(themeKey).termId)

export const sealOverride = (eventId: string | null | undefined, kind: SealKind, ref: string): EventSeal | undefined =>
  eventId ? seals.find((s) => s.event_id === eventId && s.kind === kind && s.ref === ref) : undefined

/** The picture files of the seals a passport of these semesters can show (for the PDF, which cannot fetch them by itself). */
export const eventSealFilesOf = (termIds: string[]): string[] => {
  const ids = new Set(termIds.map((t) => eventOfTerm(t)).filter((x): x is string => Boolean(x)))
  return seals.filter((s) => ids.has(s.event_id) && s.image_path).map((s) => imageUrl(s.image_path) ?? '').filter(Boolean)
}
