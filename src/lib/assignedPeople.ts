import { supabase } from './supabase'

/** A person the coordinator put in a group or a base in Inductores (their passport record), as the Grupos and Bases screens show them. */
export interface AssignedPerson {
  id: string
  alias: string // the nickname (the full name only when they have none)
  username: string
  photo_path: string | null
  full_name?: string
}
export interface PeopleByPlace {
  teams: Map<string, AssignedPerson[]>
  bases: Map<string, AssignedPerson[]>
}

interface Row {
  id: string
  team_id: string | null
  base_id: string | null
  passports: { full_name: string; username: string; nickname?: string | null; photo_path?: string | null } | null
}

export const EMPTY_PEOPLE: PeopleByPlace = { teams: new Map(), bases: new Map() }

/** Groups the records by group and by base, each list in the order of the nicknames. */
export function groupAssigned(rows: Row[]): PeopleByPlace {
  const out: PeopleByPlace = { teams: new Map(), bases: new Map() }
  for (const r of rows) {
    if (!r.passports) continue
    const person: AssignedPerson = { id: r.id, alias: r.passports.nickname?.trim() || r.passports.full_name, username: r.passports.username, photo_path: r.passports.photo_path ?? null, full_name: r.passports.full_name }
    for (const [key, map] of [[r.team_id, out.teams], [r.base_id, out.bases]] as const) {
      if (key) map.set(key, [...(map.get(key) ?? []), person])
    }
  }
  for (const map of [out.teams, out.bases]) for (const list of map.values()) list.sort((a, b) => a.alias.localeCompare(b.alias, 'es'))
  return out
}

/** Who Inductores has put in each group and each base of the carrera of this semester (the people of the passport, not the accounts of Usuarios). */
export async function loadAssignedPeople(termId: string | null | undefined): Promise<PeopleByPlace> {
  if (!supabase || !termId) return EMPTY_PEOPLE
  const { data, error } = await supabase
    .from('passport_records')
    .select('id, team_id, base_id, passports(full_name, username, nickname, photo_path)')
    .eq('term_id', termId)
    .eq('disabled', false)
    .or('team_id.not.is.null,base_id.not.is.null')
  if (error) return EMPTY_PEOPLE
  return groupAssigned((data ?? []) as unknown as Row[])
}
