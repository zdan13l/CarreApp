import { Check, CircleAlert, CircleCheck, Crown, MapPin, RotateCcw, Search, TicketSlash, Users, UserX } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import Avatar from '../../components/Avatar'
import CommitteeLogo from '../../components/CommitteeLogo'
import FilterBar, { type ChipGroup } from '../../components/FilterBar'
import Mrz from '../../components/Mrz'
import PlacePicker from '../../components/PlacePicker'
import VoidStamp from '../../components/VoidStamp'
import { COMMITTEES, committeeColour, committeesOfRecord } from '../../lib/committees'
import { careerId, committeePatch, hasFilters, matchesSearch, NO_FILTERS, passesFilters, shortCareer, toggledCommittee, toggledLead, type CommitteePatch, type Filters } from '../../lib/inductors'
import { PASSPORT_ROLE_LABEL, PASSPORT_ROLES, type PassportRecordRow } from '../../lib/passports'
import PageTitle from './PageTitle'
import type { PersonRow } from './Inductores'

export interface Option { id: string; name: string; photo_path?: string | null }

/** A group takes up to three people (0063); one or three are as good as two. */
export const TEAM_MAX = 3

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
/** «Atrio, Biblioteca y 3 más»: the names of what is missing, without a list that never ends. */
const namesOf = (list: string[], max = 3) => (list.length <= max ? list.join(', ') : `${list.slice(0, max).join(', ')} y ${list.length - max} más`)
const active = (people: PersonRow[]) => people.filter((x) => x.record && !x.record.disabled)
/** How a person is shown here: by their nickname (the full name only when they have none). */
const aliasOf = (x: PersonRow) => x.passport.nickname?.trim() || x.passport.full_name
/** Inside «con …», short: the nickname, or the first name. */
const shortAliasOf = (x: PersonRow) => x.passport.nickname?.trim() || x.passport.full_name.split(' ')[0]

/** The one person who does not run: the coordi of the carrera, who coordinates the committee Carrera. */
export const isCarreraCoordi = (r: PassportRecordRow) => r.role === 'coordinator' && committeesOfRecord(r).some((c) => c.key === 'carrera' && c.lead)

/** What one person still lacks to be ready for this carrera: a role, their group or base, and a committee. Nothing = ready (green). */
export function missingOf(r: PassportRecordRow): string[] {
  const out: string[] = []
  if (r.disabled) return out
  if (!isCarreraCoordi(r)) { // who coordinates the carrera does not run: no group nor base to give them
    if (r.role === 'coordinator') out.push('elige si corre o está en una base')
    if (r.role === 'runner' && !r.team_id) out.push('sin grupo')
    if (r.role === 'base' && !r.base_id) out.push('sin base')
  }
  if (committeesOfRecord(r).length === 0) out.push('sin comité')
  return out
}
export type Readiness = 'ready' | 'short' | 'off'
export const readinessOf = (r: PassportRecordRow): Readiness => (r.disabled ? 'off' : missingOf(r).length ? 'short' : 'ready')
const READINESS: { value: Readiness; label: string; tone: 'ok' | 'danger' | 'off' }[] = [
  { value: 'ready', label: 'Listos', tone: 'ok' },
  { value: 'short', label: 'Pendientes', tone: 'danger' },
  { value: 'off', label: 'Deshabilitados', tone: 'off' },
]

/** «Pérez <<» as a passport writes it at its foot. */
const mrzLine = (...parts: string[]) => parts.join('<').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9<]/g, '<').padEnd(48, '<')

/** What is worth fixing in the inductors of a carrera (none of it blocks enabling it). `leftOut`: active inductors that could not get in. */
export function inductorIssues(people: PersonRow[], teams: Option[], bases: Option[], leftOut: string[]): string[] {
  const out: string[] = []
  const on = active(people)
  if (people.length === 0) out.push('Ningún inductor participa todavía en esta carrera.')
  if (leftOut.length > 0) out.push(`${plural(leftOut.length, 'inductor activo no pudo entrar', 'inductores activos no pudieron entrar')} (${namesOf(leftOut)}): revisa que tengan su carrera y que esa carrera tenga subtemática en Temática.`)
  const running = on.filter((x) => !isCarreraCoordi(x.record!))
  const loose = running.filter((x) => x.record!.role === 'runner' && !x.record!.team_id).length
  if (loose > 0) out.push(`${plural(loose, 'corredor sin grupo', 'corredores sin grupo')}.`)
  const noBase = running.filter((x) => x.record!.role === 'base' && !x.record!.base_id).length
  if (noBase > 0) out.push(`${plural(noBase, 'inductor de base sin base', 'inductores de base sin base')}.`)
  const empty = teams.filter((t) => !on.some((x) => x.record!.team_id === t.id)).map((t) => t.name)
  if (on.length > 0 && empty.length) out.push(`${plural(empty.length, 'grupo sin corredores', 'grupos sin corredores')}: ${namesOf(empty)}.`)
  const unstaffed = bases.filter((b) => !on.some((x) => x.record!.base_id === b.id)).map((b) => b.name)
  if (on.length > 0 && unstaffed.length) out.push(`${plural(unstaffed.length, 'base sin inductor', 'bases sin inductor')}: ${namesOf(unstaffed)}.`)
  const noCommittee = on.filter((x) => committeesOfRecord(x.record!).length === 0).length
  if (noCommittee > 0) out.push(`${plural(noCommittee, 'inductor sin comité', 'inductores sin comité')}.`)
  return out
}

interface Handlers {
  onRole: (p: PersonRow, role: 'runner' | 'base') => void
  onLink: (p: PersonRow, id: string | null) => void
  onCommittees: (p: PersonRow, patch: CommitteePatch) => void
  onToggleDisabled: (p: PersonRow) => void
}

// The inductors of ONE carrera, drawn from its data: the summary on top (counts and what is missing), then one compact card per person
// (nickname and @) with what they do in this edition: whether they run or staff a base, their group or base and their committees. Every active
// inductor is here (they get in by themselves); who does not take part is disabled.
export function CarreraInductoresView({ eventName, people, teams, bases, leftOut, busy, loading = false, notices, ...handlers }: {
  eventName: string
  people: PersonRow[] // the active inductors of this carrera (they have a record of its semester)
  teams: Option[]
  bases: Option[]
  leftOut: string[] // active inductors that have no record yet
  busy: boolean
  loading?: boolean
  notices?: ReactNode // errors and missing migrations
} & Handlers) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [states, setStates] = useState<string[]>([]) // ready, short of something, disabled
  const on = active(people)
  const runners = on.filter((x) => x.record!.role === 'runner' && !isCarreraCoordi(x.record!))
  const issues = inductorIssues(people, teams, bases, leftOut)
  const careerOf = (x: PersonRow) => x.record?.career ?? null
  const shown = people
    .filter((x) => passesFilters(filters, { state: 'active', career: careerOf(x), role: x.record?.role }) && (states.length === 0 || states.includes(readinessOf(x.record!))) && matchesSearch(x.passport, careerOf(x), search))
    .sort((a, b) => Number(Boolean(a.record!.disabled)) - Number(Boolean(b.record!.disabled)) || aliasOf(a).localeCompare(aliasOf(b), 'es')) // the disabled ones last
  const careerName = new Map<string, string>()
  for (const x of people) { const c = careerOf(x); if (c && !careerName.has(careerId(c))) careerName.set(careerId(c), shortCareer(c)) }
  const count = (test: (x: PersonRow) => boolean) => people.filter(test).length
  const groups: ChipGroup[] = [
    { id: 'state', label: 'Estado', options: READINESS.map((s) => ({ ...s, count: count((x) => readinessOf(x.record!) === s.value) })).filter((o) => o.count > 0), selected: states, onChange: setStates },
    { id: 'role', label: 'Rol', options: PASSPORT_ROLES.map((r) => ({ value: r, label: PASSPORT_ROLE_LABEL[r], count: count((x) => x.record?.role === r) })).filter((o) => o.count > 0), selected: filters.roles, onChange: (roles) => setFilters({ ...filters, roles }) },
    { id: 'career', label: 'Carrera', options: [...careerName].sort((a, b) => a[1].localeCompare(b[1], 'es')).map(([id, label]) => ({ value: id, label, count: count((x) => careerId(careerOf(x)) === id) })), selected: filters.careers.map(careerId), onChange: (sel) => setFilters({ ...filters, careers: sel }) },
  ]
  return (
    <>
      <PageTitle step={6}>Inductores</PageTitle>
      {notices}
      {loading ? (
        <p className="loading">Cargando…</p>
      ) : (
        <>
          <section className={`card step-hero ${issues.length ? 'soft' : 'full'}`} aria-label="Los inductores de esta carrera">
            <div className="step-hero-name">
              <span className="step-hero-kicker">Inductores de {eventName}</span>
              <strong className="step-hero-title">{people.length === 0 ? 'Nadie participa todavía' : plural(on.length, 'inductor participa', 'inductores participan')}</strong>
            </div>
            <dl className="step-hero-stats">
              <div><dt>Corredores con grupo</dt><dd>{runners.filter((x) => x.record!.team_id).length}<small>/{runners.length}</small></dd></div>
              <div><dt>Grupos con corredores</dt><dd>{teams.filter((t) => on.some((x) => x.record!.team_id === t.id)).length}<small>/{teams.length}</small></dd></div>
              <div><dt>Bases con inductor</dt><dd>{bases.filter((b) => on.some((x) => x.record!.base_id === b.id)).length}<small>/{bases.length}</small></dd></div>
            </dl>
            <div className="step-hero-status" role="status">
              {issues.length === 0 ? (
                <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: cada corredor tiene grupo, cada base su inductor y todos están en un comité.</p>
              ) : (
                <ul className="step-issues">{issues.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}</ul>
              )}
            </div>
          </section>

          <section className="config-section" aria-labelledby="ind-grid">
            <header className="config-section-head">
              <span className="config-section-icon" aria-hidden="true"><Users size={20} /></span>
              <h2 id="ind-grid" className="grow">Participan en {eventName}</h2>
              <span className="badge">{hasFilters(filters) || states.length > 0 || search.trim() ? `${shown.length} de ${people.length}` : plural(people.length, 'inductor', 'inductores')}</span>
            </header>
            {people.length > 0 && (
              <>
                <FilterBar groups={groups} onClear={() => { setFilters(NO_FILTERS); setStates([]) }}>
                  <label className="search">
                    <Search size={16} aria-hidden="true" />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar inductor, carrera o @" aria-label="Buscar" autoComplete="off" />
                  </label>
                </FilterBar>
              </>
            )}
            {people.length > 0 && shown.length === 0 && <p className="muted empty-note">Nadie coincide con la búsqueda y los filtros.</p>}
            <ul className="inductor-grid">
              {shown.map((x) => (
                <li key={x.passport.id}><InductorCard person={x} eventName={eventName} everyone={on} teams={teams} bases={bases} busy={busy} {...handlers} /></li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  )
}

/** One person in this carrera: nickname and @, what is missing, and what they do in it. */
function InductorCard({ person, eventName, everyone, teams, bases, busy, onRole, onLink, onCommittees, onToggleDisabled }: {
  person: PersonRow
  eventName: string
  everyone: PersonRow[] // who takes part, to say who is already in each group or base
  teams: Option[]
  bases: Option[]
  busy: boolean
} & Handlers) {
  const { passport: p } = person
  const r = person.record!
  const alias = aliasOf(person)
  const coordi = isCarreraCoordi(r)
  const mine = committeesOfRecord(r)
  const runs = r.role === 'runner'
  const place = r.role === 'base' ? r.base_id : r.team_id
  const options = r.role === 'base' ? bases : teams
  const others = (id: string) => everyone.filter((x) => x.passport.id !== p.id && (r.role === 'base' ? x.record!.base_id : x.record!.team_id) === id).map(shortAliasOf)
  const missing = missingOf(r)
  const state = readinessOf(r)
  const code = eventName.replace(/^carrera\s+/i, '')
  // the card is their boarding pass: the head says in which state it is, and the stub carries the stamp (or the room still waiting for it)
  return (
    <article className={`card inductor-card ${state}`} aria-label={alias}>
      <header className="pass-head">
        <div className="pass-head-main">
          <span className="pass-kicker">{state === 'ready' ? 'Pase listo' : state === 'short' ? 'Pase pendiente' : 'Pase anulado'}</span>
          <div className="inductor-head">
            <Avatar name={alias} photoPath={p.photo_path} size={44} />
            <div className="inductor-name">
              <h3>{alias}</h3>
              <small>@{p.username}</small>
            </div>
          </div>
        </div>
        <div className="pass-stub" aria-hidden="true">
          {state === 'ready' && <><span className="pass-seal ok"><Check size={24} strokeWidth={3} /></span><small>{code}</small></>}
          {state === 'short' && <><span className="pass-seal open">{missing.length}</span><small>{missing.length === 1 ? 'Falta' : 'Faltan'}</small></>}
          {state === 'off' && <><TicketSlash size={24} /><small>{code}</small></>}
        </div>
      </header>
      {state === 'off' ? (
        <div className="pass-body off-body">
          <VoidStamp eventName={eventName} />
          <p>No corre ni atiende bases en esta carrera.</p>
        </div>
      ) : (
        <div className="pass-body">
          {missing.length > 0 && (
            <ul className="pass-missing" aria-label={`Pendiente de ${alias}`}>
              {missing.map((m) => <li key={m}><CircleAlert size={13} aria-hidden="true" /> {m.replace(/^./, (c) => c.toUpperCase())}</li>)}
            </ul>
          )}
        {coordi ? (
          <p className="coordi-badge"><Crown size={16} aria-hidden="true" /> Coordi de la carrera</p>
        ) : (
          <>
            <div className="role-switch" role="group" aria-label={`Papel de ${alias}`}>
              <button type="button" className={`chip-btn${runs ? ' active' : ''}`} aria-pressed={runs} disabled={busy} onClick={() => !runs && onRole(person, 'runner')}><Users size={15} aria-hidden="true" /> Corre</button>
              <button type="button" className={`chip-btn${r.role === 'base' ? ' active' : ''}`} aria-pressed={r.role === 'base'} disabled={busy} onClick={() => r.role !== 'base' && onRole(person, 'base')}><MapPin size={15} aria-hidden="true" /> En una base</button>
            </div>
            {r.role !== 'coordinator' && (
              <PlacePicker
                kind={r.role === 'base' ? 'base' : 'grupo'}
                who={alias}
                value={place ?? null}
                choices={options.map((o) => ({ ...o, there: others(o.id), full: r.role !== 'base' && others(o.id).length >= TEAM_MAX }))}
                busy={busy}
                onPick={(id) => onLink(person, id)}
              />
            )}
          </>
        )}
        <ul className={`committee-picks${mine.length ? '' : ' none'}`} aria-label={`Comités de ${alias}`}>
          {COMMITTEES.map((c) => {
            const m = mine.find((x) => x.key === c.key)
            return (
              <li key={c.key} className={`committee-pick${m ? ' on' : ''}${m?.lead ? ' lead' : ''}`} style={{ ['--accent' as string]: committeeColour(c.key, c.ink, c.color) }}>
                <button type="button" className="committee-pick-in" aria-pressed={Boolean(m)} disabled={busy} title={m ? `Quitar del comité ${c.name}` : `Poner en el comité ${c.name}`} onClick={() => onCommittees(person, committeePatch(r, toggledCommittee(mine, c.key)))}>
                  <CommitteeLogo committee={c.key} size={18} label="" />
                  <span>{c.name}</span>
                </button>
                {m && (
                  <button type="button" className="committee-pick-lead" aria-pressed={m.lead} disabled={busy} aria-label={`${alias} coordina ${c.name}`} title={m.lead ? 'Coordina: toca para quitarlo' : 'Marcar que lo coordina'} onClick={() => onCommittees(person, committeePatch(r, toggledLead(mine, c.key)))}>
                    <Crown size={15} aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        </div>
      )}
      <div className="pass-foot">
        <Mrz lines={[mrzLine('P', 'PUJ', alias, ''), mrzLine(state === 'ready' ? 'LISTO' : state === 'short' ? 'PENDIENTE' : 'ANULADO', code)]} />
        <footer className="inductor-foot">
          <button type="button" className="ghost" disabled={busy} onClick={() => onToggleDisabled(person)} aria-label={`${r.disabled ? 'Habilitar' : 'Deshabilitar'} a ${alias} en la carrera`} title={r.disabled ? 'Volver a contarlo en esta carrera' : 'No participa en esta carrera: no cuenta como una de sus inducciones'}>
            {r.disabled ? <RotateCcw size={16} aria-hidden="true" /> : <UserX size={16} aria-hidden="true" />} {r.disabled ? 'Habilitar' : 'Deshabilitar'}
          </button>
        </footer>
      </div>
    </article>
  )
}
