import PageTitle from './PageTitle'
import { Camera, Check, CircleAlert, CircleCheck, Copy, Crown, Download, KeyRound, MapPin, Plus, Satellite, Sparkles, Trash2, UserCog, UserPlus, UserRoundX, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import Avatar from '../../components/Avatar'
import Crest from '../../components/Crest'
import InfoBox from '../../components/InfoBox'
import { useAuth } from '../../lib/auth'
import { generatePassword } from '../../lib/password'
import { deletePhoto, uploadPhoto } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { createUser, deleteUser, resetPassword } from '../../lib/usersApi'
import { normalizeUsername, suggestUsername, USERNAME_PATTERN } from '../../lib/username'
import { ROLE_LABEL, type Profile, type UserRole } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'
import { suggestUsers, type Suggestion } from '../../lib/userSuggestions'

/** The passwords just made: shown once, so every one of them stays on screen until it is closed. */
export interface Credentials {
  label: string
  items: { full_name: string; username: string; password: string }[]
}
export interface UserTeam { id: string; name: string; team_runners: { user_id: string; is_gps_tracker: boolean }[] }
export interface UserBase { id: string; name: string; base_staff: { user_id: string }[] }
export interface NewUser { full_name: string; username: string; role: UserRole; password: string }
export interface Issue { text: string; blocking: boolean }

export default function Usuarios() {
  const { profile: me } = useAuth()
  const { event } = useAdmin()
  const eventId = event?.id ?? null
  const [users, setUsers] = useState<Profile[]>([])
  const [teams, setTeams] = useState<UserTeam[]>([])
  const [bases, setBases] = useState<UserBase[]>([])
  const [creds, setCreds] = useState<Credentials | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [photosReady, setPhotosReady] = useState(true)
  const [progress, setProgress] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const read = (columns: string) => supabase!.from('profiles').select(columns).order('role').order('full_name')
    let { data, error: err } = await read('id, username, full_name, role, event_id, photo_path')
    if (err) {
      setPhotosReady(false) // the SQL of the photos (0018) is not applied yet: the list still works without them
      ;({ data } = await read('id, username, full_name, role, event_id'))
    } else setPhotosReady(true)
    setUsers((data ?? []) as unknown as Profile[])
    if (!eventId) return
    // where each one is: the group of a runner and the base of an inductor (they are assigned in Grupos and Bases)
    const [t, b] = await Promise.all([
      supabase.from('teams').select('id, name, team_runners(user_id, is_gps_tracker)').eq('event_id', eventId).order('sort_order').order('name'),
      supabase.from('bases').select('id, name, base_staff(user_id)').eq('event_id', eventId).order('sort_order').order('name'),
    ])
    setTeams((t.data ?? []) as UserTeam[])
    setBases((b.data ?? []) as UserBase[])
  }, [eventId])

  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  async function onCreate({ full_name, username, role, password }: NewUser): Promise<boolean> {
    setCreateError(null)
    const u = normalizeUsername(username)
    if (!USERNAME_PATTERN.test(u)) {
      setCreateError('El usuario debe tener 3-30 caracteres: letras minúsculas, números, punto, guion o guion bajo.')
      return false
    }
    if (role !== 'admin' && !eventId) {
      setCreateError('Primero crea o elige una carrera: los corredores e inductores pertenecen a una.')
      return false
    }
    setBusy(true)
    try {
      await createUser({ username: u, password, full_name: full_name.trim(), role, event_id: role === 'admin' ? null : eventId })
      setCreds({ label: `Usuario creado: ${full_name.trim()}`, items: [{ full_name: full_name.trim(), username: u, password }] })
      await load()
      return true
    } catch (e) {
      setCreateError(errMsg(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  // The coordinator gives each person a picture; it replaces their initials in their top bar and in this list.
  function onPhoto(u: Profile, file: File) {
    if (!supabase) return
    void run(async () => {
      const path = await uploadPhoto('users', file)
      const { error: err } = await supabase!.from('profiles').update({ photo_path: path }).eq('id', u.id)
      if (err) {
        await deletePhoto(path)
        throw new Error('No se pudo guardar la foto. Si acabas de actualizar la app, falta aplicar la migración 0018 de fotos.')
      }
      await deletePhoto(u.photo_path ?? null)
    })
  }

  async function onReset(u: Profile) {
    const next = generatePassword()
    if (!(await confirmDialog({ title: `¿Cambiar la contraseña de ${u.full_name}?`, message: 'Se genera una nueva y se muestra una sola vez.', confirmLabel: 'Generar nueva', icon: 'question' }))) return
    void run(async () => {
      await resetPassword(u.id, next)
      setCreds({ label: `Nueva contraseña de ${u.full_name}`, items: [{ full_name: u.full_name, username: u.username, password: next }] })
    })
  }

  async function onDelete(u: Profile) {
    if (!(await confirmDialog({ title: `¿Eliminar a ${u.full_name}?`, message: `@${u.username}. No se puede deshacer.`, confirmLabel: 'Eliminar', tone: 'danger', icon: 'trash' }))) return
    void run(async () => {
      await deleteUser(u.id)
    })
  }

  function onAdopt(u: Profile) {
    if (!supabase || !eventId) return
    void run(async () => {
      const { error: err } = await supabase!.from('profiles').update({ event_id: eventId }).eq('id', u.id)
      if (err) throw new Error('No se pudo asignar el usuario a esta carrera.')
    })
  }

  // One or all of the suggested accounts: each one is created, put in its group or base, and its password kept on screen.
  async function onCreateSuggested(list: Suggestion[]) {
    if (!supabase || !eventId) return
    if (list.length > 1 && !(await confirmDialog({ title: `¿Crear los ${list.length} usuarios?`, message: 'Cada uno queda asignado a su grupo o a su base. Las contraseñas se muestran una sola vez al terminar.', confirmLabel: 'Crear todos', icon: 'question' }))) return
    setBusy(true)
    setError(null)
    const made: Credentials['items'] = []
    const failed: string[] = []
    for (const [i, s] of list.entries()) {
      setProgress(`Creando ${i + 1} de ${list.length}…`)
      const password = generatePassword()
      try {
        const created = await createUser({ username: s.username, password, full_name: s.full_name, role: s.role, event_id: eventId })
        if (!created.id) throw new Error('El servidor no devolvió el usuario creado.')
        made.push({ full_name: s.full_name, username: s.username, password })
        const link = s.role === 'runner'
          ? await supabase.from('team_runners').insert({ team_id: s.placeId, user_id: created.id, is_gps_tracker: s.gps })
          : await supabase.from('base_staff').insert({ base_id: s.placeId, user_id: created.id })
        if (link.error) failed.push(`${s.full_name}: se creó, pero no quedó asignado a su ${s.role === 'runner' ? 'grupo' : 'base'}.`)
      } catch (e) {
        failed.push(`${s.full_name}: ${errMsg(e)}`)
      }
    }
    if (made.length) setCreds({ label: `${plural(made.length, 'usuario creado', 'usuarios creados')}`, items: made })
    if (failed.length) setError(failed.join(' '))
    setProgress(null)
    await load()
    setBusy(false)
  }

  async function onCloseCreds() {
    if (creds && creds.items.length > 1 && !(await confirmDialog({ title: '¿Ya copiaste las contraseñas?', message: 'No se pueden volver a consultar: habría que generar una nueva para cada persona.', confirmLabel: 'Sí, cerrar', icon: 'question' }))) return
    setCreds(null)
  }

  // Runners and inductors belong to one Carrera; the coordinator belongs to none. Users from before
  // this rule (no Carrera) are listed apart so they can be adopted by this Carrera or deleted.
  const mine = users.filter((u) => u.role === 'admin' || u.event_id === eventId)
  const orphans = users.filter((u) => u.role !== 'admin' && !u.event_id)

  return (
    <UsuariosView
      eventName={event?.name ?? 'esta carrera'}
      hasEvent={Boolean(eventId)}
      users={mine}
      orphans={orphans}
      teams={teams}
      bases={bases}
      meId={me?.id ?? null}
      photosReady={photosReady}
      busy={busy}
      error={error}
      createError={createError}
      creds={creds}
      suggestions={eventId ? suggestUsers(users, teams, bases, event?.is_test ? 'prueba' : (event?.code ?? '')) : []}
      progress={progress}
      onCreateSuggested={(list) => void onCreateSuggested(list)}
      onCloseCreds={() => void onCloseCreds()}
      onCreate={onCreate}
      onPhoto={onPhoto}
      onReset={(u) => void onReset(u)}
      onDelete={(u) => void onDelete(u)}
      onAdopt={onAdopt}
    />
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
/** «Atrio, Biblioteca y 3 más»: the names of what is missing, without a list that never ends. */
const namesOf = (list: string[], max = 3) => (list.length <= max ? list.join(', ') : `${list.slice(0, max).join(', ')} y ${list.length - max} más`)

/** What is missing in the users of a carrera: in red what keeps it from being enabled (the words of `event_problems`), in amber what is only recommended. */
export function userIssues(users: Profile[], teams: UserTeam[], bases: UserBase[], orphans: Profile[] = []): Issue[] {
  const out: Issue[] = []
  const nameOf = new Map(users.map((u) => [u.id, u.full_name]))
  const empty = teams.filter((t) => t.team_runners.length === 0).map((t) => t.name)
  if (empty.length) out.push({ text: `${plural(empty.length, 'grupo sin ningún corredor', 'grupos sin ningún corredor')}: ${namesOf(empty)}.`, blocking: true })
  const twice = (ids: string[]) => [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].map((id) => nameOf.get(id) ?? 'Alguien')
  for (const name of twice(teams.flatMap((t) => t.team_runners.map((r) => r.user_id)))) out.push({ text: `${name} está en más de un grupo.`, blocking: true })
  for (const name of twice(bases.flatMap((b) => b.base_staff.map((s) => s.user_id)))) out.push({ text: `${name} está asignado a más de una base.`, blocking: true })
  const noGps = teams.filter((t) => t.team_runners.length > 0 && !t.team_runners.some((r) => r.is_gps_tracker)).map((t) => t.name)
  if (noGps.length) out.push({ text: `${plural(noGps.length, 'grupo sin corredor designado', 'grupos sin corredor designado')} para el GPS: ${namesOf(noGps)}.`, blocking: false })
  const unstaffed = bases.filter((b) => b.base_staff.length === 0).map((b) => b.name)
  if (unstaffed.length) out.push({ text: `${plural(unstaffed.length, 'base sin inductor', 'bases sin inductor')}: ${namesOf(unstaffed)}.`, blocking: false })
  const loose = users.filter((u) => u.role === 'runner' && !teams.some((t) => t.team_runners.some((r) => r.user_id === u.id))).length
  if (loose) out.push({ text: `${plural(loose, 'corredor sin grupo', 'corredores sin grupo')}: asígnalos en Grupos participantes.`, blocking: false })
  const idle = users.filter((u) => u.role === 'base' && !bases.some((b) => b.base_staff.some((s) => s.user_id === u.id))).length
  if (idle) out.push({ text: `${plural(idle, 'inductor de base sin base', 'inductores de base sin base')}: asígnalos en Bases.`, blocking: false })
  if (orphans.length) out.push({ text: `${plural(orphans.length, 'usuario sin carrera asignada', 'usuarios sin carrera asignada')}: asígnalos aquí o elimínalos.`, blocking: false })
  return out
}

type Filter = UserRole | 'all'
const FILTERS: [Filter, string][] = [['all', 'Todos'], ['runner', 'Corredores'], ['base', 'Bases'], ['admin', 'Coordi']]
const ACCESS: Record<UserRole, string> = { runner: 'Acceso de corredor', base: 'Acceso de base', admin: 'Acceso de coordi', member: 'Pasaporte' }

const copy = (items: Credentials['items']) => void navigator.clipboard?.writeText(items.map((x) => `${x.full_name}\nUsuario: ${x.username}\nContraseña: ${x.password}`).join('\n\n'))
function download(items: Credentials['items']) {
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`
  const csv = ['Nombre;Usuario;Contraseña', ...items.map((x) => [x.full_name, x.username, x.password].map(cell).join(';'))].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'usuarios-carreapp.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

// The users of a carrera, drawn from its data: the summary on top (counts and what is missing), the form to create one and the passwords just
// made, then each user as their boarding pass, the users without a carrera apart and, at the end, the accounts suggested for the groups and the
// bases that have none.
export function UsuariosView({ eventName, hasEvent, users, orphans, teams, bases, meId, photosReady, busy, error, createError, creds, suggestions = [], progress = null, onCreateSuggested, onCloseCreds, onCreate, onPhoto, onReset, onDelete, onAdopt }: {
  eventName: string
  hasEvent: boolean
  users: Profile[]
  orphans: Profile[]
  teams: UserTeam[]
  bases: UserBase[]
  meId: string | null
  photosReady: boolean
  busy: boolean
  error: string | null
  createError: string | null
  creds: Credentials | null
  suggestions?: Suggestion[]
  progress?: string | null
  onCreateSuggested?: (list: Suggestion[]) => void
  onCloseCreds: () => void
  onCreate: (user: NewUser) => Promise<boolean>
  onPhoto: (u: Profile, file: File) => void
  onReset: (u: Profile) => void
  onDelete: (u: Profile) => void
  onAdopt: (u: Profile) => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const shown = users.filter((u) => filter === 'all' || u.role === filter)
  const issues = userIssues(users, teams, bases, orphans)
  const blocking = issues.some((x) => x.blocking)
  const runners = users.filter((u) => u.role === 'runner').length
  const inductors = users.filter((u) => u.role === 'base').length
  const teamOf = (id: string) => teams.find((t) => t.team_runners.some((r) => r.user_id === id))
  const baseOf = (id: string) => bases.find((b) => b.base_staff.some((s) => s.user_id === id))
  const code = eventName.replace(/^carrera\s+/i, '')
  const made = useRef<HTMLElement>(null)
  useEffect(() => {
    if (creds) made.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) // the passwords are shown once: never out of sight
  }, [creds])
  return (
    <>
      <PageTitle step={9}>Usuarios</PageTitle>
      <InfoBox icon={<UserCog size={24} aria-hidden="true" />} title="¿Qué es un usuario de la carrera?">
        <p>Un usuario es el acceso con el que un inductor entra a la app durante la carrera, ya sea como corredor, o como base.</p>
        <p>Cada carrera tiene sus propios usuarios (no se comparten con otras) y se asignan a su grupo o a su base, el pasaporte personal de cada inductor es aparte. Las contraseñas solo se muestran una vez al crearlas, así que cópialas.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${blocking ? 'short' : issues.length ? 'soft' : 'full'}`} aria-label="Los usuarios de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Usuarios de {eventName}</span>
          <strong className="step-hero-title">{users.length === 0 ? 'Ningún usuario todavía' : `${plural(runners, 'corredor', 'corredores')} · ${plural(inductors, 'inductor', 'inductores')}`}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Grupos con corredor</dt><dd>{teams.filter((t) => t.team_runners.length > 0).length}<small>/{teams.length}</small></dd></div>
          <div><dt>Grupos con GPS</dt><dd>{teams.filter((t) => t.team_runners.some((r) => r.is_gps_tracker)).length}<small>/{teams.length}</small></dd></div>
          <div><dt>Bases con inductor</dt><dd>{bases.filter((b) => b.base_staff.length > 0).length}<small>/{bases.length}</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {issues.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Completo: cada grupo tiene sus corredores y su GPS, y cada base su inductor.</p>
          ) : (
            <ul className="step-issues">{issues.map((x) => <li key={x.text} className={x.blocking ? 'block' : undefined}><CircleAlert size={17} aria-hidden="true" /> {x.text}</li>)}</ul>
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="us-new">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><UserPlus size={20} /></span>
          <h2 id="us-new">Nuevo usuario</h2>
        </header>
        <NewUserCard hasEvent={hasEvent} busy={busy} error={createError} onCreate={onCreate} />
      </section>

      {creds && (
        <section ref={made} className="card creds creds-pass" aria-label={creds.label}>
          <h2>{creds.label}</h2>
          <ul className="creds-list">
            {creds.items.map((x) => (
              <li key={x.username}>
                <span className="creds-who">{x.full_name}</span>
                <span><small>Usuario</small> <strong className="mono">{x.username}</strong></span>
                <span><small>Contraseña</small> <strong className="mono">{x.password}</strong></span>
              </li>
            ))}
          </ul>
          <div className="row">
            <button onClick={() => copy(creds.items)}><Copy size={18} aria-hidden="true" /> {creds.items.length > 1 ? 'Copiar todo' : 'Copiar'}</button>
            {creds.items.length > 1 && <button className="ghost" onClick={() => download(creds.items)}><Download size={18} aria-hidden="true" /> Descargar</button>}
            <button className="ghost" onClick={onCloseCreds}>Cerrar</button>
          </div>
        </section>
      )}

      <section className="config-section" aria-labelledby="us-grid">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><UserCog size={20} /></span>
          <h2 id="us-grid" className="grow">Los usuarios</h2>
          <span className="badge">{shown.length === users.length ? users.length : `${shown.length} de ${users.length}`}</span>
        </header>
        <div className="user-tabs" role="group" aria-label="Filtrar por rol">
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" className={`chip-btn${filter === value ? ' active' : ''}`} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {label} <small>{users.filter((u) => value === 'all' || u.role === value).length}</small>
            </button>
          ))}
        </div>
        <ul className="user-grid">
          {shown.map((u) => {
            const team = u.role === 'runner' ? teamOf(u.id) : undefined
            const base = u.role === 'base' ? baseOf(u.id) : undefined
            const gps = team?.team_runners.some((r) => r.user_id === u.id && r.is_gps_tracker)
            const missing = (u.role === 'runner' && !team) || (u.role === 'base' && !base)
            const where = u.role === 'runner' ? (team ? `Grupo ${team.name}${gps ? ' · lleva el GPS' : ''}` : 'Sin grupo: asígnalo en Grupos') : u.role === 'base' ? (base ? `Base ${base.name}` : 'Sin base: asígnalo en Bases') : 'Ve y controla todas las carreras'
            return (
              <li key={u.id}>
                <article className={`card user-card${missing ? ' short' : ''}`} aria-label={u.full_name}>
                  <header className="pass-head">
                    <div className="pass-head-main">
                      <span className="pass-kicker">{ACCESS[u.role]}</span>
                      <div className="inductor-head">
                        <Avatar name={u.full_name} photoPath={u.photo_path} size={44} />
                        <div className="inductor-name">
                          <h3>{u.full_name}</h3>
                          <small className="mono">@{u.username}</small>
                        </div>
                      </div>
                    </div>
                    <div className="pass-stub" aria-hidden="true">
                      {missing ? <><span className="pass-seal open">?</span><small>Falta</small></>
                        : u.role === 'admin' ? <><span className="pass-seal gold"><Crown size={22} /></span><small>Todas</small></>
                          : <><span className="pass-seal ok">{gps ? <Satellite size={21} /> : <Check size={23} strokeWidth={3} />}</span><small>{gps ? 'GPS' : code}</small></>}
                    </div>
                  </header>
                  <p className={`user-where${missing ? ' missing' : ''}`}>
                    {missing ? <CircleAlert size={16} aria-hidden="true" /> : u.role === 'base' ? <MapPin size={16} aria-hidden="true" /> : u.role === 'admin' ? <Crown size={16} aria-hidden="true" /> : <Users size={16} aria-hidden="true" />} {where}
                  </p>
                  <footer className="user-actions">
                    {photosReady && (
                      <label className={`btn-like ghost${busy ? ' disabled' : ''}`}>
                        <Camera size={16} aria-hidden="true" /> {u.photo_path ? 'Cambiar foto' : 'Foto'}
                        <span className="sr-only">{u.photo_path ? ` de ${u.full_name}` : ` para ${u.full_name}`}</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          disabled={busy}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            e.target.value = ''
                            if (file) onPhoto(u, file)
                          }}
                        />
                      </label>
                    )}
                    <button className="ghost" disabled={busy} onClick={() => onReset(u)} aria-label={`Generar una contraseña nueva para ${u.full_name}`} title="Generar una contraseña nueva">
                      <KeyRound size={16} aria-hidden="true" /> Contraseña
                    </button>
                    {u.id !== meId && (
                      <button className="ghost danger icon-btn" disabled={busy} onClick={() => onDelete(u)} aria-label={`Eliminar ${u.full_name}`} title="Eliminar usuario"><Trash2 size={18} /></button>
                    )}
                  </footer>
                </article>
              </li>
            )
          })}
        </ul>
      </section>

      {orphans.length > 0 && (
        <section className="config-section" aria-labelledby="us-orphans">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><UserRoundX size={20} /></span>
            <h2 id="us-orphans">Sin carrera asignada</h2>
            <span className="badge warn-tone">{orphans.length}</span>
          </header>
          <p className="config-note muted">Usuarios creados antes de que cada carrera tuviera los suyos. Asígnalos a {eventName} o elimínalos.</p>
          <ul className="user-grid">
            {orphans.map((o) => (
              <li key={o.id}>
                <article className="card user-card short" aria-label={o.full_name}>
                  <header className="pass-head">
                    <div className="pass-head-main">
                      <span className="pass-kicker">Sin carrera</span>
                      <div className="inductor-head">
                        <Avatar name={o.full_name} photoPath={o.photo_path} size={44} />
                        <div className="inductor-name">
                          <h3>{o.full_name}</h3>
                          <small className="mono">@{o.username}</small>
                        </div>
                      </div>
                    </div>
                    <div className="pass-stub" aria-hidden="true"><span className="pass-seal open">?</span><small>{ROLE_LABEL[o.role]}</small></div>
                  </header>
                  <footer className="user-actions">
                    {hasEvent && <button className="ghost" disabled={busy} onClick={() => onAdopt(o)}>Asignar aquí</button>}
                    <button className="ghost danger icon-btn" disabled={busy} onClick={() => onDelete(o)} aria-label={`Eliminar ${o.full_name}`} title="Eliminar usuario"><Trash2 size={18} /></button>
                  </footer>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}
      {suggestions.length > 0 && (
        <section className="config-section" aria-labelledby="us-suggest">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Sparkles size={20} /></span>
            <h2 id="us-suggest">Usuarios sugeridos</h2>
            <span className="badge">{suggestions.length}</span>
          </header>
          <div className="card suggest-card">
            <div className="suggest-head">
              <p>Un acceso para cada grupo y cada base que todavía no tiene uno, con su mismo nombre.</p>
              <button type="button" disabled={busy} onClick={() => onCreateSuggested?.(suggestions)}>
                <UserPlus size={18} aria-hidden="true" /> {progress ?? (suggestions.length === 1 ? 'Crear el usuario' : `Crear los ${suggestions.length} usuarios`)}
              </button>
            </div>
            <ul className="suggest-list">
              {suggestions.map((s) => (
                <li key={s.key} className="suggest-row">
                  <Crest name={s.full_name} />
                  <span className="suggest-text">
                    <strong>{s.full_name}</strong>
                    <small><span className="mono">@{s.username}</span> · {s.role === 'runner' ? 'Grupo' : 'Base'}{s.gps ? ' · lleva el GPS' : ''}</small>
                  </span>
                  <button type="button" className="ghost" disabled={busy} onClick={() => onCreateSuggested?.([s])} aria-label={`Crear el usuario de ${s.full_name}`}><Plus size={16} aria-hidden="true" /> Crear</button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}

/** A new user made by hand, on top of the page: the @ suggested from the name and a password to copy. */
function NewUserCard({ hasEvent, busy, error, onCreate }: { hasEvent: boolean; busy: boolean; error: string | null; onCreate: (user: NewUser) => Promise<boolean> }) {
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [edited, setEdited] = useState(false)
  const [role, setRole] = useState<UserRole>('runner')
  const [password, setPassword] = useState(() => generatePassword())
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await onCreate({ full_name: fullName, username, role, password })) {
      setFullName('')
      setUsername('')
      setEdited(false)
      setPassword(generatePassword())
    }
  }
  return (
    <form className="card user-card user-new" onSubmit={(e) => void submit(e)}>
      <input
        value={fullName}
        maxLength={80}
        placeholder="Nombre completo"
        aria-label="Nombre completo"
        onChange={(e) => {
          setFullName(e.target.value)
          if (!edited) setUsername(suggestUsername(e.target.value))
        }}
      />
      <input
        value={username}
        maxLength={30}
        placeholder="Usuario (para entrar)"
        aria-label="Usuario (para entrar)"
        autoCapitalize="none"
        autoCorrect="off"
        onChange={(e) => {
          setUsername(e.target.value)
          setEdited(true)
        }}
      />
      <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} aria-label="Rol">
        <option value="runner">Corredor</option>
        <option value="base">Inductor de base</option>
      </select>
      <span className="user-new-password">
        <input className="mono" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Contraseña sugerida" />
        <button type="button" className="ghost" onClick={() => setPassword(generatePassword())}>Otra</button>
      </span>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={busy || !fullName.trim() || !username.trim() || password.length < 6 || (role !== 'admin' && !hasEvent)}>
        <UserPlus size={18} aria-hidden="true" /> {busy ? 'Creando…' : 'Crear usuario'}
      </button>
    </form>
  )
}
