import { nameKey } from './passports'

/**
 * The accounts a carrera still needs: an access belongs to a group or to a base, so there is one for each of them, with its own name. A place that
 * already has an account (any one assigned to it, or one created with its name) is not suggested again.
 */
export interface Suggestion {
  key: string
  full_name: string // the name of the group or the base
  username: string
  role: 'runner' | 'base'
  placeId: string
  gps: boolean // a group with nobody for the GPS: its account takes it
}

interface Account { full_name: string; username: string; role: string }
interface Team { id: string; name: string; team_runners: { user_id: string; is_gps_tracker: boolean }[] }
interface Base { id: string; name: string; base_staff: { user_id: string }[] }

const MAX = 30 // the longest @ the users API takes

/** «Dioses Griegos» → «dioses.griegos». */
const slug = (text: string) => text.toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ').replace(/[^a-z0-9ñ]+/g, '.').replace(/^\.+|\.+$/g, '')

/** The @ of an account of this carrera: the name plus the code of the carrera (an @ is unique across every carrera, and the next one has the same bases). */
export function carreraUsername(who: string, code: string, taken: Set<string>): string {
  const suffix = code ? `.${slug(code)}` : ''
  const stem = (slug(who) || 'usuario').slice(0, MAX - suffix.length - 2).replace(/\.+$/, '')
  let out = `${stem}${suffix}`
  for (let n = 2; taken.has(out) || out.length < 3; n++) out = `${stem}${n}${suffix}`
  return out
}

export function suggestUsers(accounts: Account[], teams: Team[], bases: Base[], code: string): Suggestion[] {
  const out: Suggestion[] = []
  const taken = new Set(accounts.map((a) => a.username))
  const places = [
    ...teams.map((t) => ({ role: 'runner' as const, what: 'Grupo', id: t.id, name: t.name, has: t.team_runners.length > 0, gps: !t.team_runners.some((r) => r.is_gps_tracker) })),
    ...bases.map((b) => ({ role: 'base' as const, what: 'Base', id: b.id, name: b.name, has: b.base_staff.length > 0, gps: false })),
  ]
  for (const place of places) {
    const names = new Set([nameKey(place.name), nameKey(`${place.what} ${place.name}`)])
    const usual = carreraUsername(place.name, code, new Set())
    const created = accounts.some((a) => a.role === place.role && (names.has(nameKey(a.full_name)) || a.username === usual))
    if (place.has || created) continue
    const username = carreraUsername(place.name, code, taken)
    taken.add(username)
    out.push({ key: place.id, full_name: place.name, username, role: place.role, placeId: place.id, gps: place.gps })
  }
  return out
}
