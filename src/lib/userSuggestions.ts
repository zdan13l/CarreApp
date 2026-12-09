import type { PeopleByPlace } from './assignedPeople'
import { nameKey } from './passports'

/**
 * The accounts a carrera still needs, worked out from what is already decided: who Inductores put in each group and each base. A place with nobody
 * there gets one account of its own, so every group and every base can get in on the day.
 */
export interface Suggestion {
  key: string
  full_name: string
  username: string
  role: 'runner' | 'base'
  placeId: string
  placeName: string
  gps: boolean // the group has nobody for the GPS yet: this runner takes it
  forPlace: boolean // an account for the place, because Inductores has nobody there
}

interface Account { id: string; full_name: string; username: string }
interface Team { id: string; name: string; team_runners: { user_id: string; is_gps_tracker: boolean }[] }
interface Base { id: string; name: string; base_staff: { user_id: string }[] }

const MAX = 30 // the longest @ the users API takes

/** «Dioses Griegos» → «dioses.griegos». */
const slug = (text: string) => text.toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'ñ').replace(/[^a-z0-9ñ]+/g, '.').replace(/^\.+|\.+$/g, '')

/** The @ of an account of this carrera: who it is plus the code of the carrera (each carrera has its own, and the personal passport keeps the plain @). */
export function carreraUsername(who: string, code: string, taken: Set<string>): string {
  const suffix = code ? `.${slug(code)}` : ''
  const stem = (slug(who) || 'usuario').slice(0, MAX - suffix.length - 2).replace(/\.+$/, '')
  let out = `${stem}${suffix}`
  for (let n = 2; taken.has(out) || out.length < 3; n++) out = `${stem}${n}${suffix}`
  return out
}

export function suggestUsers(accounts: Account[], teams: Team[], bases: Base[], people: PeopleByPlace, code: string): Suggestion[] {
  const out: Suggestion[] = []
  const names = new Set(accounts.map((a) => nameKey(a.full_name)))
  const taken = new Set(accounts.map((a) => a.username))
  const add = (s: Omit<Suggestion, 'username' | 'key'>, who: string, key: string) => {
    const username = carreraUsername(who, code, taken)
    taken.add(username)
    out.push({ ...s, username, key })
  }
  const places = [
    ...teams.map((t) => ({ role: 'runner' as const, id: t.id, name: t.name, there: people.teams.get(t.id) ?? [], accounts: t.team_runners.length, gps: !t.team_runners.some((r) => r.is_gps_tracker) })),
    ...bases.map((b) => ({ role: 'base' as const, id: b.id, name: b.name, there: people.bases.get(b.id) ?? [], accounts: b.base_staff.length, gps: false })),
  ]
  for (const place of places) {
    let gps = place.gps
    const common = { role: place.role, placeId: place.id, placeName: place.name }
    for (const person of place.there) {
      const full_name = person.full_name?.trim() || person.alias
      // already has an account: by name, or by the @ this suggestion would give
      if (names.has(nameKey(full_name)) || taken.has(carreraUsername(person.username, code, new Set()))) continue
      add({ ...common, full_name, gps, forPlace: false }, person.username, `${place.id}-${person.id}`)
      gps = false
    }
    if (place.there.length === 0 && place.accounts === 0) {
      const full_name = `${place.role === 'runner' ? 'Grupo' : 'Base'} ${place.name}`
      if (!names.has(nameKey(full_name))) add({ ...common, full_name, gps, forPlace: true }, place.name, place.id)
    }
  }
  return out
}
