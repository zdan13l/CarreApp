import { deletePhoto } from './storage'
import { supabase } from './supabase'

// The INSIGNIAS: one for each group of careers (its logo: the little plant of Biomec, the circuit of Tronicas…) and the general one, for the careers
// that are not engineerings. They are not created by hand: a group brings its own when it is created, renames it with the group and takes it away
// when it goes (migration 0055). What the coordinator does with an insignia is give it a picture, in the seal workshop (Sellos → Insignias).
export const GENERAL_BADGE = 'general'

export interface BadgeRow {
  id: string
  key: string
  name: string
  group_id: string | null
  image_path: string | null
  sort_order: number
  passport_text?: string | null // the text the passport shows under the medal (0073); null = the one of the app
}
export interface BadgeGroup {
  id: string
  name: string
  sort_order?: number
  color?: string | null // the colour the coordi chose for the group (0056)
}

/** One insignia of the list: the general one, or the one of a group (with the careers that group has). `badge` is null when the row is not in the database yet. */
export interface BadgeItem {
  key: string
  name: string
  general: boolean
  group: BadgeGroup | null
  badge: BadgeRow | null
  careers: string[]
}

/** The insignias in their order: the general one first, then one per group of careers, in the order of the groups. */
export function badgeItems(groups: BadgeGroup[], careers: { name: string; group_id: string }[], badges: BadgeRow[]): BadgeItem[] {
  const general = badges.find((b) => b.key === GENERAL_BADGE) ?? null
  const ordered = [...groups].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name, 'es'))
  return [
    { key: GENERAL_BADGE, name: general?.name ?? 'General', general: true, group: null, badge: general, careers: [] },
    ...ordered.map((g) => {
      const badge = badges.find((b) => b.group_id === g.id) ?? null
      return { key: badge?.key ?? g.id, name: g.name, general: false, group: g, badge, careers: careers.filter((c) => c.group_id === g.id).map((c) => c.name).sort((a, b) => a.localeCompare(b, 'es')) }
    }),
  ]
}

export const BADGE_COLUMNS = 'id, key, name, group_id, image_path, sort_order'
const BADGE_COLUMNS_TEXT = `${BADGE_COLUMNS}, passport_text`

/** Everything the lists of insignias need; null when the database cannot be read. */
export async function loadBadgeItems(): Promise<BadgeItem[] | null> {
  if (!supabase) return null
  const [b0, g0, c] = await Promise.all([
    supabase.from('badges').select(BADGE_COLUMNS_TEXT),
    supabase.from('career_groups').select('id, name, sort_order, color').order('sort_order'),
    supabase.from('careers').select('name, group_id'),
  ])
  const b = b0.error ? await supabase.from('badges').select(BADGE_COLUMNS) : b0 // before migration 0073 there is no text
  const g = g0.error ? await supabase.from('career_groups').select('id, name, sort_order').order('sort_order') : g0 // before migration 0056
  if (b.error || g.error) return null
  return badgeItems((g.data ?? []) as BadgeGroup[], (c.error ? [] : (c.data ?? [])) as { name: string; group_id: string }[], (b.data ?? []) as BadgeRow[])
}

/** Why a picture is not accepted (null when it is). */
export function badgeImageProblem(file: { type: string; size: number }): string | null {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return 'La imagen debe ser PNG, JPG o WebP.'
  if (file.size > 2 * 1024 * 1024) return 'La imagen pesa más de 2 MB.'
  return null
}

/** Gives an insignia its picture (the old one goes away). Returns an error text or null. */
export async function saveBadgeImage(badge: BadgeRow, file: File): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  const problem = badgeImageProblem(file)
  if (problem) return problem
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `badges/${crypto.randomUUID()}.${ext}`
  const up = await supabase.storage.from('photos').upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (up.error) return 'No se pudo subir la imagen.'
  const { error } = await supabase.from('badges').update({ image_path: path }).eq('id', badge.id)
  if (error) {
    await deletePhoto(path)
    return 'No se pudo guardar la imagen.'
  }
  await deletePhoto(badge.image_path)
  return null
}

/** Takes the picture away: the insignia goes back to the drawing the app has for it. */
export async function clearBadgeImage(badge: BadgeRow): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  const { error } = await supabase.from('badges').update({ image_path: null }).eq('id', badge.id)
  if (error) return 'No se pudo quitar la imagen.'
  await deletePhoto(badge.image_path)
  return null
}

export const BADGE_TEXT_MAX = 1500

/** Writes the text of an insignia (empty or the same as the app's own = back to the app's text). Returns an error text or null. */
export async function saveBadgeText(badge: BadgeRow, text: string | null): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  const value = text?.trim() ? text.trim() : null
  if (value && value.length > BADGE_TEXT_MAX) return `El texto pasa de ${BADGE_TEXT_MAX} caracteres.`
  const { error } = await supabase.from('badges').update({ passport_text: value }).eq('id', badge.id)
  if (error) return /passport_text/.test(error.message) ? 'Falta aplicar la migración 0073.' : 'No se pudo guardar el texto.'
  return null
}
