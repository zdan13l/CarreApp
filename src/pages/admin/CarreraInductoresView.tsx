import { CircleAlert, CircleCheck, Feather, Plus, RotateCcw, Search, UserPlus, Users, UserX } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import Avatar from '../../components/Avatar'
import CommitteeLogo from '../../components/CommitteeLogo'
import FilterBar, { type ChipGroup } from '../../components/FilterBar'
import InfoBox from '../../components/InfoBox'
import { COMMITTEES, committeeColour } from '../../lib/committees'
import { careerId, hasFilters, matchesSearch, NO_FILTERS, passesFilters, shortCareer, type Filters } from '../../lib/inductors'
import { PASSPORT_ROLE_LABEL, PASSPORT_ROLES, type PassportPerson, type PassportRole } from '../../lib/passports'
import { cultureOf, themeOf, type CultureKey } from '../../lib/themes'
import PageTitle from './PageTitle'
import type { PersonRow } from './Inductores'

export interface Option { id: string; name: string }
export interface Joinable { passport: PassportPerson; career: string | null } // somebody who is not in this carrera yet, with the career they would bring
export interface JoinInput { personId: string; career: string; role: PassportRole; committee: string | null }
export interface Words { welcome: string; committees: Record<string, string> } // the words of the passports of this induction

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
/** «Atrio, Biblioteca y 3 más»: the names of what is missing, without a list that never ends. */
const namesOf = (list: string[], max = 3) => (list.length <= max ? list.join(', ') : `${list.slice(0, max).join(', ')} y ${list.length - max} más`)
const active = (people: PersonRow[]) => people.filter((x) => x.record && !x.record.disabled)

/** What is worth fixing in the inductors of a carrera (none of it blocks enabling it). */
export function inductorIssues(people: PersonRow[], teams: Option[], bases: Option[], missingActive: number, words: Words | null): string[] {
  const out: string[] = []
  const on = active(people)
  if (people.length === 0) out.push('Ningún inductor participa todavía en esta carrera: agrégalos aquí o suma a los activos.')
  if (missingActive > 0) out.push(`${plural(missingActive, 'inductor activo todavía no está', 'inductores activos todavía no están')} en esta carrera.`)
  const loose = on.filter((x) => x.record!.role === 'runner' && !x.record!.team_id).length
  if (loose > 0) out.push(`${plural(loose, 'corredor sin grupo', 'corredores sin grupo')}.`)
  const inTeam = (id: string) => on.filter((x) => x.record!.team_id === id).length
  const empty = teams.filter((t) => inTeam(t.id) === 0).map((t) => t.name)
  if (on.length > 0 && empty.length) out.push(`${plural(empty.length, 'grupo sin corredores', 'grupos sin corredores')}: ${namesOf(empty)}.`)
  const alone = teams.filter((t) => inTeam(t.id) === 1).map((t) => t.name)
  if (alone.length) out.push(`${plural(alone.length, 'grupo con una sola persona', 'grupos con una sola persona')}: ${namesOf(alone)}.`)
  const unstaffed = bases.filter((b) => !on.some((x) => x.record!.base_id === b.id)).map((b) => b.name)
  if (on.length > 0 && unstaffed.length) out.push(`${plural(unstaffed.length, 'base sin inductor', 'bases sin inductor')}: ${namesOf(unstaffed)}.`)
  if (words && !words.welcome.trim()) out.push('Faltan las palabras de los coordis para los pasaportes de esta inducción.')
  return out
}

interface Handlers {
  onRole: (p: PersonRow, role: PassportRole) => void
  onLink: (p: PersonRow, id: string | null) => void
  onCulture: (p: PersonRow, culture: CultureKey) => void
  onCommittee: (p: PersonRow, committee: string | null) => void
  onLead: (p: PersonRow, lead: boolean) => void
  onExtra: (p: PersonRow, committee: string, to: 'off' | 'member' | 'lead') => void
  onToggleDisabled: (p: PersonRow) => void
  onRemove: (p: PersonRow) => void
}

// The inductors of ONE carrera, drawn from its data: the summary on top (counts and what is missing), the words of its passports folded, then
// one card per person with what they do in this edition (role, culture, committees, group or base), and the card to add somebody last.
export function CarreraInductoresView({ eventName, termName, themeKey, people, teams, bases, joinable, careers, missingActive, canSum, words, busy, loading = false, notices, onJoin, onSumActive, onSaveWords, ...handlers }: {
  eventName: string
  termName: string // the induction (semester) the passports of this carrera belong to
  themeKey: string
  people: PersonRow[] // the ones that take part (they have a record of this semester)
  teams: Option[]
  bases: Option[]
  joinable: Joinable[]
  careers: string[]
  missingActive: number
  canSum: boolean
  words: Words | null // null: migration 0025 is missing
  busy: boolean
  loading?: boolean
  notices?: ReactNode // errors and missing migrations, under the explanation
  onJoin: (input: JoinInput) => Promise<boolean>
  onSumActive: () => void
  onSaveWords: (words: Words) => void
} & Handlers) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [search, setSearch] = useState('')
  const on = active(people)
  const runners = on.filter((x) => x.record!.role === 'runner')
  const inTeam = (id: string) => on.filter((x) => x.record!.team_id === id).length
  const issues = inductorIssues(people, teams, bases, missingActive, words)
  const careerOf = (x: PersonRow) => x.record?.career ?? null
  const shown = people.filter((x) => passesFilters(filters, { state: 'active', career: careerOf(x), role: x.record?.role }) && matchesSearch(x.passport, careerOf(x), search))
  const careerName = new Map<string, string>()
  for (const x of people) { const c = careerOf(x); if (c && !careerName.has(careerId(c))) careerName.set(careerId(c), shortCareer(c)) }
  const count = (test: (x: PersonRow) => boolean) => people.filter(test).length
  const groups: ChipGroup[] = [
    { id: 'role', label: 'Rol', options: PASSPORT_ROLES.map((r) => ({ value: r, label: PASSPORT_ROLE_LABEL[r], count: count((x) => x.record?.role === r) })).filter((o) => o.count > 0), selected: filters.roles, onChange: (roles) => setFilters({ ...filters, roles }) },
    { id: 'career', label: 'Carrera', options: [...careerName].sort((a, b) => a[1].localeCompare(b[1], 'es')).map(([id, label]) => ({ value: id, label, count: count((x) => careerId(careerOf(x)) === id) })), selected: filters.careers.map(careerId), onChange: (sel) => setFilters({ ...filters, careers: sel }) },
  ]
  const wordsCount = words ? [words.welcome, ...COMMITTEES.map((c) => words.committees[c.key] ?? '')].filter((w) => w.trim()).length : 0
  return (
    <>
      <PageTitle step={6}>Inductores</PageTitle>
      <InfoBox icon={<Users size={24} aria-hidden="true" />} title="¿Quiénes son los inductores de una carrera?">
        <p>Son las personas que participan en ESTA edición y con qué papel: su carrera, su rol (corredor, base o coordi), su comité, y el grupo o la base que les toca.</p>
        <p>Las personas se registran una sola vez, en Administración global → Inductores. Aquí solo se suman a esta carrera o se quitan de ella, sin tocar a las demás.</p>
        <p>Los inductores activos con carrera entran solos a cada carrera nueva; el botón «Sumar a los activos que faltan» repite eso para los que llegaron tarde.</p>
      </InfoBox>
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
              <div><dt>Grupos con 2 personas</dt><dd>{teams.filter((t) => inTeam(t.id) >= 2).length}<small>/{teams.length}</small></dd></div>
              <div><dt>Bases con inductor</dt><dd>{bases.filter((b) => on.some((x) => x.record!.base_id === b.id)).length}<small>/{bases.length}</small></dd></div>
            </dl>
            <div className="step-hero-status" role="status">
              {issues.length === 0 ? (
                <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: cada grupo tiene sus dos corredores y cada base su inductor.</p>
              ) : (
                <ul className="step-issues">{issues.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}</ul>
              )}
              {missingActive > 0 && (
                <button type="button" className="ghost step-hero-action" disabled={busy || !canSum} onClick={onSumActive}>
                  <Users size={18} aria-hidden="true" /> Sumar a los {plural(missingActive, 'activo que falta', 'activos que faltan')}
                </button>
              )}
            </div>
          </section>

          <details className="card words-card">
            <summary>
              <span className="config-section-icon" aria-hidden="true"><Feather size={20} /></span>
              <span className="grow"><strong>Palabras para los pasaportes</strong><small className="muted">Salen en la página de la inducción y en la de cada comité de todos los pasaportes de «{termName}».</small></span>
              {words && <span className={`badge${wordsCount === 0 ? ' warn-tone' : ''}`}>{wordsCount} de {COMMITTEES.length + 1} escritas</span>}
            </summary>
            {words ? <WordsForm key={`${words.welcome.length}-${Object.keys(words.committees).length}`} words={words} busy={busy} onSave={onSaveWords} /> : <p className="warn">Falta aplicar la migración <span className="mono">0025_passport_pages.sql</span>.</p>}
          </details>

          <section className="config-section" aria-labelledby="ind-grid">
            <header className="config-section-head">
              <span className="config-section-icon" aria-hidden="true"><Users size={20} /></span>
              <h2 id="ind-grid" className="grow">Participan en {eventName}</h2>
              <span className="badge">{hasFilters(filters) || search.trim() ? `${shown.length} de ${people.length}` : plural(people.length, 'inductor', 'inductores')}</span>
            </header>
            {people.length > 0 && (
              <FilterBar groups={groups} onClear={() => setFilters(NO_FILTERS)}>
                <label className="search">
                  <Search size={16} aria-hidden="true" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar inductor, carrera o @" aria-label="Buscar" autoComplete="off" />
                </label>
              </FilterBar>
            )}
            {people.length > 0 && shown.length === 0 && <p className="muted empty-note">Nadie coincide con la búsqueda y los filtros.</p>}
            <ul className="inductor-grid">
              {shown.map((x) => (
                <li key={x.passport.id}><InductorCard person={x} themeKey={themeKey} teams={teams} bases={bases} teamCount={inTeam} busy={busy} {...handlers} /></li>
              ))}
              <li><JoinCard joinable={joinable} careers={careers} busy={busy} onJoin={onJoin} /></li>
            </ul>
          </section>
        </>
      )}
    </>
  )
}

/** One person in this carrera: who they are, what is missing, and what they do in it. */
function InductorCard({ person, themeKey, teams, bases, teamCount, busy, onRole, onLink, onCulture, onCommittee, onLead, onExtra, onToggleDisabled, onRemove }: {
  person: PersonRow
  themeKey: string
  teams: Option[]
  bases: Option[]
  teamCount: (id: string) => number
  busy: boolean
} & Handlers) {
  const { passport: p } = person
  const r = person.record!
  const theme = themeOf(themeKey)
  const culture = cultureOf(themeKey, r.culture)
  const team = teams.find((t) => t.id === r.team_id)
  const base = bases.find((b) => b.id === r.base_id)
  const missing = !r.disabled && ((r.role === 'runner' && !team) || (r.role === 'base' && !base))
  const status = r.disabled
    ? 'Deshabilitado en esta carrera'
    : r.role === 'runner'
      ? team ? `Corredor de ${team.name}` : 'Corredor sin grupo'
      : r.role === 'base'
        ? base ? `Inductor de ${base.name}` : 'Inductor sin base'
        : 'Coordi de la carrera'
  const name = p.full_name
  return (
    <article className={`card inductor-card${missing ? ' short' : ''}${r.disabled ? ' off' : ''}`} aria-label={name}>
      <header className="inductor-head">
        <Avatar name={name} photoPath={p.photo_path} size={46} />
        <div className="inductor-name">
          <h3>{name}</h3>
          <small className="muted">{p.nickname ? `«${p.nickname}» · ` : ''}<span className="mono">@{p.username}</span></small>
          {r.career && <small className="muted">{shortCareer(r.career)}{p.second_career ? ` + ${shortCareer(p.second_career)}` : ''}</small>}
        </div>
      </header>
      <p className={`inductor-status${missing ? ' warn-text' : ''}`}>{missing && <CircleAlert size={15} aria-hidden="true" />} {status}</p>
      <div className="inductor-fields">
        <label>
          <span>Rol</span>
          <select value={r.role} disabled={busy} onChange={(e) => onRole(person, e.target.value as PassportRole)} aria-label={`Papel de ${name}`}>
            {PASSPORT_ROLES.map((x) => <option key={x} value={x} disabled={x === 'coordinator' && r.role !== 'coordinator'}>{PASSPORT_ROLE_LABEL[x]}{x === 'coordinator' && r.role !== 'coordinator' ? ' (lo es quien coordina el comité Carrera)' : ''}</option>)}
          </select>
        </label>
        {r.role === 'runner' && (
          <label>
            <span>Grupo</span>
            <select value={r.team_id ?? ''} disabled={busy || r.disabled} onChange={(e) => onLink(person, e.target.value || null)} aria-label={`Grupo de ${name}`}>
              <option value="">Sin grupo</option>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({teamCount(t.id)}/2)</option>)}
            </select>
          </label>
        )}
        {r.role === 'base' && (
          <label>
            <span>Base</span>
            <select value={r.base_id ?? ''} disabled={busy || r.disabled} onChange={(e) => onLink(person, e.target.value || null)} aria-label={`Base de ${name}`}>
              <option value="">Sin base</option>
              {bases.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        <label>
          <span>Cultura</span>
          <select value={r.culture} disabled={busy} onChange={(e) => onCulture(person, e.target.value as CultureKey)} aria-label={`Cultura de ${name}`} className={`culture-pick culture-${culture.key}`}>
            {theme.cultures.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
          </select>
        </label>
        <label>
          <span>Comité</span>
          <select value={r.committee ?? ''} disabled={busy} onChange={(e) => onCommittee(person, e.target.value || null)} aria-label={`Comité de ${name}`}>
            <option value="">Sin comité</option>
            {COMMITTEES.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
          </select>
        </label>
      </div>
      {r.committee && (
        <label className="lead-check">
          <input type="checkbox" checked={Boolean(r.committee_lead)} disabled={busy} onChange={(e) => onLead(person, e.target.checked)} />
          Coordina el comité
        </label>
      )}
      <div className="inductor-extra">
        <small className="muted">Otros comités</small>
        <span className="extra-committees" role="group" aria-label={`Otros comités de ${name}`}>
          {COMMITTEES.filter((c) => c.key !== r.committee).map((c) => {
            const isOn = (r.extra_committees ?? []).includes(c.key)
            const lead = (r.extra_leads ?? []).includes(c.key)
            return (
              <button key={c.key} type="button" className={`chip-toggle${isOn ? ' on' : ''}${lead ? ' lead' : ''}`} aria-pressed={isOn} disabled={busy} onClick={() => onExtra(person, c.key, !isOn ? 'member' : lead ? 'off' : 'lead')} title="Toca para cambiar: no está, miembro, coordina">
                {c.name}{lead ? ' · coordina' : isOn ? ' · miembro' : ''}
              </button>
            )
          })}
        </span>
      </div>
      <footer className="inductor-foot">
        <button type="button" className="ghost" disabled={busy} onClick={() => onToggleDisabled(person)} aria-label={`${r.disabled ? 'Habilitar' : 'Deshabilitar'} a ${name} en la carrera`} title={r.disabled ? 'Volver a contarlo en esta carrera' : 'No puede estar en esta carrera: no cuenta como una de sus inducciones'}>
          {r.disabled ? <RotateCcw size={16} aria-hidden="true" /> : <UserX size={16} aria-hidden="true" />} {r.disabled ? 'Habilitar' : 'Deshabilitar'}
        </button>
        <button type="button" className="ghost danger" disabled={busy} onClick={() => onRemove(person)} aria-label={`Quitar a ${name} de la carrera`} title="Quitarlo de esta carrera (la persona sigue en el sistema)">Quitar</button>
      </footer>
    </article>
  )
}

/** The last card: somebody already registered takes part in this carrera too. */
function JoinCard({ joinable, careers, busy, onJoin }: { joinable: Joinable[]; careers: string[]; busy: boolean; onJoin: (input: JoinInput) => Promise<boolean> }) {
  const [personId, setPersonId] = useState('')
  const [career, setCareer] = useState('')
  const [role, setRole] = useState<PassportRole>('runner')
  const [committee, setCommittee] = useState('')
  const chosen = joinable.find((x) => x.passport.id === personId) ?? null
  const ownCareer = chosen?.career ?? null
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await onJoin({ personId, career: ownCareer ?? career, role, committee: committee || null })) {
      setPersonId('')
      setCareer('')
      setRole('runner')
      setCommittee('')
    }
  }
  return (
    <form className="card inductor-card inductor-new" onSubmit={(e) => void submit(e)}>
      <span className="sub-add-icon" aria-hidden="true"><Plus size={22} /></span>
      <strong>Agregar a esta carrera</strong>
      <small className="muted">Quien no entró solo, o se registró después. ¿No está en la lista? Regístralo en Administración global → Inductores.</small>
      <select value={personId} required disabled={busy || joinable.length === 0} onChange={(e) => setPersonId(e.target.value)} aria-label="Persona">
        <option value="" disabled>{joinable.length === 0 ? 'Ya están todos' : 'Elige a la persona…'}</option>
        {joinable.map((x) => <option key={x.passport.id} value={x.passport.id}>{x.passport.full_name} (@{x.passport.username})</option>)}
      </select>
      {chosen && ownCareer ? (
        <span className="readonly-field">{ownCareer}</span>
      ) : (
        <select value={career} required disabled={busy} onChange={(e) => setCareer(e.target.value)} aria-label="Carrera">
          <option value="" disabled>Su carrera…</option>
          {careers.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      )}
      <div className="sub-add-pair">
        <select value={role} disabled={busy} onChange={(e) => setRole(e.target.value as PassportRole)} aria-label="Rol">
          {PASSPORT_ROLES.filter((x) => x !== 'coordinator').map((x) => <option key={x} value={x}>{PASSPORT_ROLE_LABEL[x]}</option>)}
        </select>
        <select value={committee} disabled={busy} onChange={(e) => setCommittee(e.target.value)} aria-label="Comité">
          <option value="">Sin comité</option>
          {COMMITTEES.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
        </select>
      </div>
      <button type="submit" disabled={busy || !personId || !(ownCareer || career)}><UserPlus size={18} aria-hidden="true" /> Agregar a esta carrera</button>
    </form>
  )
}

/** The words of the coordis and of each committee for this induction: one card each, saved together. */
function WordsForm({ words, busy, onSave }: { words: Words; busy: boolean; onSave: (words: Words) => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    onSave({ welcome: String(data.get('welcome') ?? '').trim(), committees: Object.fromEntries(COMMITTEES.map((c) => [c.key, String(data.get(`c-${c.key}`) ?? '').trim()])) })
  }
  return (
    <form className="words-form" onSubmit={submit}>
      <p className="muted">Máximo 700 letras cada una. Las vacías no salen en el pasaporte.</p>
      <ul className="words-grid">
        <li className="words-item coordis">
          <label>
            <span className="words-head"><Feather size={18} aria-hidden="true" /> Los coordis a sus inductores</span>
            <textarea name="welcome" rows={4} maxLength={700} defaultValue={words.welcome} />
          </label>
        </li>
        {COMMITTEES.map((c) => (
          <li key={c.key} className="words-item" style={{ ['--accent' as string]: committeeColour(c.key, c.ink, c.color) }}>
            <label>
              <span className="words-head"><CommitteeLogo committee={c.key} size={28} label="" /> Comité {c.name}</span>
              <textarea name={`c-${c.key}`} rows={4} maxLength={700} defaultValue={words.committees[c.key] ?? ''} />
            </label>
          </li>
        ))}
      </ul>
      <button type="submit" disabled={busy}>Guardar las palabras</button>
    </form>
  )
}
