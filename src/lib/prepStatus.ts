import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

export interface Counts {
  teams: number
  bases: number
  users: number
  matches: number
  warnings: string[]
  theme?: { name: string; subthemes: number } | null // the theme of THIS carrera (its own copy), null = none
  sealed?: number // bases that print a seal of their own (0060); the rest print the generic one
  coordinator?: boolean // the carrera has its coordi
  committees?: number
  inductors?: number // people of the carrera's semester who take part (passport_records not disabled)
  words?: boolean // the coordis wrote to their inductors (the passport of this induction)
}

const EMPTY: Counts = { teams: 0, bases: 0, users: 0, matches: 0, warnings: [] }

// What is still missing to enable a carrera (`event_problems` of the database) and what is worth checking, with the counts of what is already
// there. It is read in ONE place: the Resumen y control of a carrera that is being prepared.
export function usePrepStatus(eventId: string | undefined, enabled = true) {
  const [problems, setProblems] = useState<string[]>([])
  const [counts, setCounts] = useState<Counts>(EMPTY)
  const [loadedFor, setLoadedFor] = useState<string | null>(null) // the carrera the answers are about: until then nothing is claimed

  const check = useCallback(async () => {
    if (!supabase || !eventId || !enabled) return
    const sb = supabase
    const [probs, teams, bases, users, matches, ev, committees] = await Promise.all([
      sb.rpc('event_problems', { p_event: eventId }),
      sb.from('teams').select('name, team_runners(is_gps_tracker)').eq('event_id', eventId),
      sb.from('bases').select('name, lat, seal_key, base_staff(user_id)').eq('event_id', eventId),
      sb.from('profiles').select('id', { count: 'exact', head: true }).eq('event_id', eventId).neq('role', 'admin'),
      sb.from('matches').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
      sb.from('events').select('term_id, coordinator_id').eq('id', eventId).maybeSingle(),
      sb.from('event_committees').select('committee_key', { count: 'exact', head: true }).eq('event_id', eventId),
    ])
    const termId = (ev.data as { term_id: string | null } | null)?.term_id ?? null
    const [theme, inductors, leads, words] = termId
      ? await Promise.all([
          sb.from('themes').select('key, name').eq('term_id', termId).maybeSingle(),
          sb.from('passport_records').select('id', { count: 'exact', head: true }).eq('term_id', termId).eq('disabled', false),
          sb.from('passport_records').select('id', { count: 'exact', head: true }).eq('term_id', termId).eq('disabled', false).or('and(committee.eq.carrera,committee_lead.eq.true),extra_leads.cs.{carrera}'),
          sb.from('passport_words').select('id', { count: 'exact', head: true }).eq('term_id', termId).eq('kind', 'coordis'),
        ])
      : [null, null, null, null]
    const themeRow = (theme?.data as { key: string; name: string } | null) ?? null
    const subthemes = themeRow ? (await sb.from('theme_cultures').select('key', { count: 'exact', head: true }).eq('theme_key', themeRow.key)).count ?? 0 : 0

    setProblems((probs.data as string[] | null) ?? [])
    const warnings: string[] = []
    for (const t of teams.data ?? []) {
      // a group without runners is already a problem of the database; here only the GPS
      if (t.team_runners.length > 0 && !t.team_runners.some((r) => r.is_gps_tracker)) warnings.push(`El grupo "${t.name}" no tiene corredor designado para el GPS.`)
    }
    for (const b of bases.data ?? []) {
      if (b.base_staff.length === 0) warnings.push(`La base "${b.name}" no tiene inductores asignados.`)
      if (b.lat === null) warnings.push(`La base "${b.name}" no tiene ubicación en el mapa.`)
    }
    setCounts({
      teams: teams.data?.length ?? 0,
      bases: bases.data?.length ?? 0,
      users: users.count ?? 0,
      matches: matches.count ?? 0,
      warnings,
      theme: themeRow ? { name: themeRow.name, subthemes } : null,
      sealed: (bases.data ?? []).filter((b) => b.seal_key).length,
      coordinator: Boolean((ev.data as { coordinator_id: string | null } | null)?.coordinator_id) || (leads?.count ?? 0) > 0, // whoever coordinates the committee Carrera
      committees: committees.count ?? 0,
      inductors: inductors?.count ?? 0,
      words: words && !words.error ? (words.count ?? 0) > 0 : undefined,
    })
    setLoadedFor(eventId)
  }, [eventId, enabled])

  useEffect(() => {
    void check()
  }, [check])

  return { problems, counts, loaded: loadedFor !== null && loadedFor === eventId, reload: check }
}
