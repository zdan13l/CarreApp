import { nameKey } from './passports'

/**
 * The accounts a carrera still needs: an access belongs to a group or to a base, so there is one for each of them, with its own name. A place that
 * already has an account (any one assigned to it, or one of this carrera created with its name) is not suggested again.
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
const slug = (text: string) => text.toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'ñ').replace(/[^a-z0-9ñ]+/g, '.').replace(/^\.+|\.+$/g, '')

/** The @ of a place: its name, with a number only when somebody already has it (an @ is unique across every carrera and every passport). */
export function placeUsername(name: string, taken: Set<string>): string {
  const stem = (slug(name) || 'usuario').slice(0, MAX - 3).replace(/\.+$/, '')
  let out = stem
  for (let n = 2; taken.has(out) || out.length < 3; n++) out = `${stem}${n}`
  return out
}

/** `accounts` are the ones of this carrera; `used` every @ already taken, of any carrera. */
export function suggestUsers(accounts: Account[], teams: Team[], bases: Base[], used: string[] = []): Suggestion[] {
  const out: Suggestion[] = []
  const taken = new Set([...used, ...accounts.map((a) => a.username)])
  const places = [
    ...teams.map((t) => ({ role: 'runner' as const, what: 'Grupo', id: t.id, name: t.name, has: t.team_runners.length > 0, gps: !t.team_runners.some((r) => r.is_gps_tracker) })),
    ...bases.map((b) => ({ role: 'base' as const, what: 'Base', id: b.id, name: b.name, has: b.base_staff.length > 0, gps: false })),
  ]
  for (const place of places) {
    const names = new Set([nameKey(place.name), nameKey(`${place.what} ${place.name}`)])
    const usual = placeUsername(place.name, new Set())
    const created = accounts.some((a) => a.role === place.role && (names.has(nameKey(a.full_name)) || a.username === usual))
    if (place.has || created) continue
    const username = placeUsername(place.name, taken)
    taken.add(username)
    out.push({ key: place.id, full_name: place.name, username, role: place.role, placeId: place.id, gps: place.gps })
  }
  return out
}
