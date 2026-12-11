// The notice centre of the coordinator: a notice goes to ALL the bases, ALL the groups, ONE base or ONE group (migration 0069), and every phone can
// answer «Entendido» so the coordinator sees how many people read it. Everything but `sendNotice` is pure: the panel only draws what is decided here.
import { supabase } from './supabase'

export type NoticeTarget = { kind: 'all_bases' } | { kind: 'all_teams' } | { kind: 'base'; id: string } | { kind: 'team'; id: string }
export type NoticeKind = NoticeTarget['kind']

export interface NoticeRow {
  id: string
  match_id: string | null
  message: string
  created_at: string
  created_by: string | null
  target?: 'groups' | 'base'
  team_id?: string | null
  base_id?: string | null
  audience?: 'match' | 'all_teams' | 'all_bases' | 'team' | 'base' // before 0069 every notice is the one of a match
  recipients?: number
}

export interface NoticeNames {
  bases: Map<string, string>
  teams: Map<string, string>
  matchBase: Map<string, string> // match id -> its base id
}

export const MAX_NOTICE_LENGTH = 200
/** How long a notice counts as «recent»: the badge of the bell waits for confirmations only this long. */
export const NOTICE_RECENT_MS = 20 * 60 * 1000

/** The messages the coordinator needs again and again, per audience: one tap instead of typing in the middle of the race. */
export const QUICK_MESSAGES: Record<NoticeKind, string[]> = {
  all_bases: ['Ya pueden dejar rotar a los grupos.', 'Receso de 5 minutos: no empiecen cruces nuevos.', 'Reanudamos: reciban a los grupos.', 'Vamos con retraso: apuren los cruces.'],
  base: ['Ya pueden dejar rotar a los grupos.', 'Vamos con retraso: apuren el cruce.', 'Necesitamos que confirmen la llegada de los grupos.', 'Llámenme cuando puedan.'],
  all_teams: ['Apúrense hacia su siguiente base.', 'Receso de 5 minutos.', 'Revisen que el GPS esté activo.', 'Reúnanse en la base ya.'],
  team: ['Apúrense hacia su siguiente base.', 'No vemos su ubicación: abran la app y activen el GPS.', 'Llámenme cuando puedan.', 'Reúnanse en la base ya.'],
}

export function targetLabel(t: NoticeTarget, names: NoticeNames): string {
  if (t.kind === 'all_bases') return 'todas las bases'
  if (t.kind === 'all_teams') return 'todos los grupos'
  return t.kind === 'base' ? `la base ${names.bases.get(t.id) ?? ''}`.trim() : `el grupo ${names.teams.get(t.id) ?? ''}`.trim()
}

/** Who a sent notice went to, in words. */
export function audienceLabel(n: NoticeRow, names: NoticeNames): string {
  const audience = n.audience ?? 'match'
  if (audience === 'all_bases') return 'Todas las bases'
  if (audience === 'all_teams') return 'Todos los grupos'
  if (audience === 'base') return `Base ${names.bases.get(n.base_id ?? '') ?? ''}`.trim()
  if (audience === 'team') return `Grupo ${names.teams.get(n.team_id ?? '') ?? ''}`.trim()
  const base = names.bases.get(names.matchBase.get(n.match_id ?? '') ?? '') ?? ''
  if (n.target === 'base') return `Base ${base}`.trim()
  return n.team_id ? `Grupo ${names.teams.get(n.team_id) ?? ''}`.trim() : `Grupos de ${base}`.trim()
}

export interface NoticeStatus {
  recipients: number
  read: number
  /** every person who had to read it did */
  done: boolean
}

export function noticeStatus(n: NoticeRow, acks: Map<string, number>): NoticeStatus {
  const recipients = n.recipients ?? 0
  const read = acks.get(n.id) ?? 0
  return { recipients, read, done: recipients > 0 && read >= recipients }
}

/** «3 de 4 entendieron» (the right words for one, for everyone and for a notice nobody got). */
export function statusText(s: NoticeStatus): string {
  if (s.recipients === 0) return 'No llegó a nadie: no hay personas en ese destino'
  if (s.done) return s.recipients === 1 ? 'Entendió' : 'Todos entendieron'
  if (s.read === 0) return s.recipients === 1 ? 'Sin confirmar' : `Nadie ha confirmado (${s.recipients})`
  return `${s.read} de ${s.recipients} entendieron`
}

/** The notices of `me` that are recent and still wait for somebody's «Entendido»: the number on the bell. */
export function pendingNotices(rows: NoticeRow[], acks: Map<string, number>, me: string | null, now: number): NoticeRow[] {
  return rows.filter((n) => {
    if (n.created_by !== me || now - new Date(n.created_at).getTime() > NOTICE_RECENT_MS) return false
    const s = noticeStatus(n, acks)
    return s.recipients > 0 && !s.done
  })
}

export const MIGRATION_MISSING = 'Falta aplicar la migración 0069 en Supabase para enviar este aviso.'

/** Sends a notice from the coordinator. Returns the error to show, or null when it went. */
export async function sendNotice(eventId: string, target: NoticeTarget, message: string): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  const text = message.trim().slice(0, MAX_NOTICE_LENGTH)
  if (!text) return 'Escribe el aviso.'
  const row =
    target.kind === 'all_bases' ? { audience: 'all_bases', target: 'base' }
    : target.kind === 'all_teams' ? { audience: 'all_teams', target: 'groups' }
    : target.kind === 'base' ? { audience: 'base', target: 'base', base_id: target.id }
    : { audience: 'team', target: 'groups', team_id: target.id }
  const { error } = await supabase.from('alerts').insert({ event_id: eventId, message: text, ...row })
  if (!error) return null
  return /audience|base_id|null value|alerts_audience_shape/i.test(error.message) ? MIGRATION_MISSING : 'No se pudo enviar el aviso.'
}

/** A phone confirms the notices it has read («Entendido»). A repeated confirmation is fine: the database keeps one per person. */
export async function ackNotices(ids: string[]): Promise<void> {
  if (!supabase || ids.length === 0) return
  await supabase.from('alert_acks').insert(ids.map((alert_id) => ({ alert_id })))
}
