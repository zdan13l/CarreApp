import PageTitle from './PageTitle'
import { ArrowRight, Camera, Check, CircleAlert, CircleCheck, Crown, KeyRound, MapPin, Pencil, Plus, Route, Satellite, Sparkles, Trash2, UserCog, UserPlus, UserRoundX, Users } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import CredsDialog, { type Credentials } from '../../components/CredsDialog'
import Crest from '../../components/Crest'
import InfoBox from '../../components/InfoBox'
import PhotoCropDialog from '../../components/PhotoCropDialog'
import { useAuth } from '../../lib/auth'
import { generatePassword } from '../../lib/password'
import { deletePhoto, uploadPhoto } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { createUser, deleteUser, resetPassword } from '../../lib/usersApi'
import { normalizeUsername, suggestUsername, USERNAME_PATTERN } from '../../lib/username'
import type { Profile, UserRole } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'
import { placeUsername, suggestUsers, type Suggestion } from '../../lib/userSuggestions'

export type { Credentials }
export interface UserTeam { id: string; name: string; team_runners: { user_id: string; is_gps_tracker: boolean }[] }
export interface UserBase { id: string; name: string; base_staff: { user_id: string }[] }
export interface NewUser { full_name: string; username: string; role: UserRole; password: string; photo?: File | null }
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

  /** Uploads the picture of a user and keeps it in their row; the old one is removed. */
  async function savePhoto(userId: string, file: File, previous: string | null) {
    if (!supabase) return
    const path = await uploadPhoto('users', file)
    const { error: err } = await supabase.from('profiles').update({ photo_path: path }).eq('id', userId)
    if (err) {
      await deletePhoto(path)
      throw new Error('No se pudo guardar la foto. Si acabas de actualizar la app, falta aplicar la migración 0018 de fotos.')
    }
    await deletePhoto(previous)
  }

  async function onCreate({ full_name, username, role, password, photo }: NewUser): Promise<boolean> {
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
    setError(null)
    try {
      const created = await createUser({ username: u, password, full_name: full_name.trim(), role, event_id: role === 'admin' ? null : eventId })
      if (photo && created.id) await savePhoto(created.id, photo, null).catch((e) => setError(`El usuario se creó, pero la foto no: ${errMsg(e)}`))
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
    void run(() => savePhoto(u.id, file, u.photo_path ?? null))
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

  // One or all of the suggested accounts: each one is created, put in its group or base, and its password shown at the end.
  async function onCreateSuggested(list: Suggestion[], renamed: Set<string>) {
    if (!supabase || !eventId) return
    if (list.length > 1 && !(await confirmDialog({ title: `¿Crear los ${list.length} usuarios?`, message: 'Cada uno queda asignado a su grupo o a su base. Las contraseñas se muestran una sola vez al terminar.', confirmLabel: 'Crear todos', icon: 'question' }))) return
    setBusy(true)
    setError(null)
    const made: Credentials['items'] = []
    const failed: string[] = []
    const used = new Set(users.map((u) => u.username))
    for (const [i, s] of list.entries()) {
      setProgress(`Creando ${i + 1} de ${list.length}…`)
      const password = generatePassword()
      const full_name = s.full_name.trim()
      try {
        let username = normalizeUsername(s.username)
        if (!USERNAME_PATTERN.test(username)) throw new Error('El usuario debe tener 3-30 caracteres: letras minúsculas, números, punto, guion o guion bajo.')
        let id: string | undefined
        // the @ of a passport is not in this list: if the suggested one is taken, the next number (an @ the coordinator typed is never changed)
        for (let attempt = 0; ; attempt++) {
          try {
            id = (await createUser({ username, password, full_name, role: s.role, event_id: eventId })).id
            break
          } catch (e) {
            if (renamed.has(s.key) || attempt > 3 || !errMsg(e).includes('ya existe')) throw e
            used.add(username)
            username = placeUsername(full_name, used)
          }
        }
        if (!id) throw new Error('El servidor no devolvió el usuario creado.')
        used.add(username)
        made.push({ full_name, username, password })
        const link = s.role === 'runner'
          ? await supabase.from('team_runners').insert({ team_id: s.placeId, user_id: id, is_gps_tracker: s.gps })
          : await supabase.from('base_staff').insert({ base_id: s.placeId, user_id: id })
        if (link.error) failed.push(`${full_name}: se creó, pero no quedó asignado a su ${s.role === 'runner' ? 'grupo' : 'base'}.`)
      } catch (e) {
        failed.push(`${full_name}: ${errMsg(e)}`)
      }
    }
    if (made.length) setCreds({ label: made.length === 1 ? `Usuario creado: ${made[0].full_name}` : `${made.length} usuarios creados`, items: made })
    if (failed.length) setError(failed.join(' '))
    setProgress(null)
    await load()
    setBusy(false)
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
      suggestions={eventId ? suggestUsers(mine, teams, bases, users.map((u) => u.username)) : []}
      progress={progress}
      onCreateSuggested={(list, renamed) => void onCreateSuggested(list, renamed)}
      onCloseCreds={() => setCreds(null)}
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
  if (idle) out.push({ text: `${plural(idle, 'usuario de base sin base', 'usuarios de base sin base')}: asígnalos en Bases.`, blocking: false })
  if (orphans.length) out.push({ text: `${plural(orphans.length, 'usuario sin carrera asignada', 'usuarios sin carrera asignada')}: asígnalos aquí o elimínalos.`, blocking: false })
  return out
}

type Filter = 'all' | 'runner' | 'base' | 'admin'
const FILTERS: [Filter, string][] = [['all', 'Todos'], ['runner', 'Corredores'], ['base', 'Bases'], ['admin', 'Coordi']]

// The users of a carrera (runners and bases, plus the coordi's own account), drawn from its data: the summary on top (counts and what is missing),
// the form to create one, each user as their boarding pass, the users without a carrera apart, the accounts suggested for the groups and bases that
// have none and, last, where to go to move somebody. The passwords just made come up in a window of their own.
export function UsuariosView({ eventName, hasEvent, users: all, orphans, teams, bases, meId, photosReady, busy, error, createError, creds, suggestions = [], progress = null, onCreateSuggested, onCloseCreds, onCreate, onPhoto, onReset, onDelete, onAdopt }: {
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
  onCreateSuggested?: (list: Suggestion[], renamed: Set<string>) => void
  onCloseCreds: () => void
  onCreate: (user: NewUser) => Promise<boolean>
  onPhoto: (u: Profile, file: File) => void
  onReset: (u: Profile) => void
  onDelete: (u: Profile) => void
  onAdopt: (u: Profile) => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [cropping, setCropping] = useState<{ user: Profile; file: File } | null>(null)
  const [edits, setEdits] = useState<Record<string, { full_name: string; username: string }>>({})
  const [editing, setEditing] = useState<string | null>(null)
  const users = all.filter((u) => u.role !== 'member') // a passport is not a user of the carrera
  const shown = users.filter((u) => filter === 'all' || u.role === filter)
  const suggested = suggestions.map((s) => ({ ...s, ...edits[s.key] }))
  const valid = (s: Suggestion) => Boolean(s.full_name.trim()) && USERNAME_PATTERN.test(normalizeUsername(s.username))
  const create = (list: Suggestion[]) => onCreateSuggested?.(list, new Set(Object.keys(edits)))
  const issues = userIssues(users, teams, bases, orphans)
  const blocking = issues.some((x) => x.blocking)
  const runners = users.filter((u) => u.role === 'runner').length
  const atBase = users.filter((u) => u.role === 'base').length
  const teamOf = (id: string) => teams.find((t) => t.team_runners.some((r) => r.user_id === id))
  const baseOf = (id: string) => bases.find((b) => b.base_staff.some((s) => s.user_id === id))
  const code = eventName.replace(/^carrera\s+/i, '')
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
          <strong className="step-hero-title">{users.length === 0 ? 'Ningún usuario todavía' : `${plural(runners, 'corredor', 'corredores')} · ${atBase} de base`}</strong>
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
        <NewUserCard hasEvent={hasEvent} photosReady={photosReady} busy={busy} error={createError} onCreate={onCreate} />
      </section>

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
                      <span className="pass-kicker">{u.role === 'runner' ? 'Acceso de corredor' : u.role === 'base' ? 'Acceso de base' : 'Acceso de coordi'}</span>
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
                            if (file) setCropping({ user: u, file })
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
                    <div className="pass-stub" aria-hidden="true"><span className="pass-seal open">?</span><small>{o.role === 'base' ? 'Base' : 'Corredor'}</small></div>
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
      {suggested.length > 0 && (
        <section className="config-section" aria-labelledby="us-suggest">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Sparkles size={20} /></span>
            <h2 id="us-suggest">Usuarios sugeridos</h2>
            <span className="badge">{suggested.length}</span>
          </header>
          <div className="card suggest-card">
            <div className="suggest-head">
              <p>Un acceso para cada grupo y cada base que todavía no tiene uno. Puedes cambiar el nombre o el @ antes de crearlo.</p>
              <button type="button" disabled={busy || !suggested.every(valid)} onClick={() => create(suggested)}>
                <UserPlus size={18} aria-hidden="true" /> {progress ?? (suggested.length === 1 ? 'Crear el usuario' : `Crear los ${suggested.length} usuarios`)}
              </button>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <ul className="suggest-list">
              {suggested.map((s) => {
                const change = (patch: Partial<{ full_name: string; username: string }>) => setEdits((e) => ({ ...e, [s.key]: { full_name: s.full_name, username: s.username, ...patch } }))
                return (
                  <li key={s.key} className={`suggest-row${editing === s.key ? ' editing' : ''}`}>
                    <Crest name={s.full_name} />
                    {editing === s.key ? (
                      <form className="suggest-edit" onSubmit={(e) => { e.preventDefault(); if (valid(s)) setEditing(null) }}>
                        <label>Nombre<input value={s.full_name} maxLength={80} autoFocus onChange={(e) => change({ full_name: e.target.value })} /></label>
                        <label>Usuario<input className="mono" value={s.username} maxLength={30} autoCapitalize="none" autoCorrect="off" onChange={(e) => change({ username: e.target.value })} /></label>
                        <button type="submit" disabled={!valid(s)}><Check size={16} aria-hidden="true" /> Listo</button>
                      </form>
                    ) : (
                      <>
                        <span className="suggest-text">
                          <strong>{s.full_name}</strong>
                          <small><span className="mono">@{s.username}</span> · {s.role === 'runner' ? 'Grupo' : 'Base'}{s.gps ? ' · lleva el GPS' : ''}</small>
                        </span>
                        <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => setEditing(s.key)} aria-label={`Editar el usuario de ${s.full_name}`} title="Editar nombre y @"><Pencil size={16} /></button>
                        <button type="button" className="ghost" disabled={busy} onClick={() => create([s])} aria-label={`Crear el usuario de ${s.full_name}`}><Plus size={16} aria-hidden="true" /> Crear</button>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <aside className="card seal-more">
        <span className="seal-more-icon" aria-hidden="true"><Route size={22} /></span>
        <div className="seal-more-text">
          <strong>¿Un usuario quedó en el grupo o la base equivocada?</strong>
          <small>En Grupos participantes decides con qué usuario entra cada grupo y quién lleva el GPS, y en Bases el de cada base. Corrígelo allá y vuelve a revisar aquí.</small>
        </div>
        <div className="seal-more-links">
          <Link to="../grupos" className="btn-like">Ir a Grupos <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link to="../bases" className="btn-like">Ir a Bases <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </aside>

      {creds && <CredsDialog key={creds.items.map((x) => x.password).join()} creds={creds} onClose={onCloseCreds} />}
      {cropping && <PhotoCropDialog file={cropping.file} onCancel={() => setCropping(null)} onConfirm={(file) => { onPhoto(cropping.user, file); setCropping(null) }} />}
    </>
  )
}

/** A new user made by hand, drawn as the pass it will be: the picture and how it will look on one side, the fields on the other. */
function NewUserCard({ hasEvent, photosReady, busy, error, onCreate }: { hasEvent: boolean; photosReady: boolean; busy: boolean; error: string | null; onCreate: (user: NewUser) => Promise<boolean> }) {
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [edited, setEdited] = useState(false)
  const [role, setRole] = useState<'runner' | 'base'>('runner')
  const [password, setPassword] = useState(() => generatePassword())
  const [picked, setPicked] = useState<File | null>(null)
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await onCreate({ full_name: fullName, username, role, password, photo: photo?.file ?? null })) {
      setFullName('')
      setUsername('')
      setEdited(false)
      setPassword(generatePassword())
      setPhoto(null)
    }
  }
  return (
    <form className="card user-card user-new" onSubmit={(e) => void submit(e)}>
      <div className="user-new-pass">
        <span className="pass-kicker">{role === 'runner' ? 'Acceso de corredor' : 'Acceso de base'}</span>
        {photosReady ? (
          <label className="user-new-photo">
            {photo ? <img src={photo.url} alt="" /> : <Camera size={26} aria-hidden="true" />}
            <span>{photo ? 'Cambiar foto' : 'Agregar foto'}</span>
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { setPicked(e.target.files?.[0] ?? null); e.target.value = '' }} />
          </label>
        ) : (
          <span className="user-new-photo"><UserPlus size={26} aria-hidden="true" /></span>
        )}
        <strong>{fullName.trim() || 'Nombre del usuario'}</strong>
        <small className="mono">@{username || 'usuario'}</small>
      </div>
      <div className="user-new-fields">
        <div className="user-new-role" role="group" aria-label="Rol">
          <button type="button" className={`chip-btn${role === 'runner' ? ' active' : ''}`} aria-pressed={role === 'runner'} onClick={() => setRole('runner')}><Users size={16} aria-hidden="true" /> Corredor</button>
          <button type="button" className={`chip-btn${role === 'base' ? ' active' : ''}`} aria-pressed={role === 'base'} onClick={() => setRole('base')}><MapPin size={16} aria-hidden="true" /> Base</button>
        </div>
        <label>
          Nombre
          <input
            value={fullName}
            maxLength={80}
            placeholder="Nombre completo"
            onChange={(e) => {
              setFullName(e.target.value)
              if (!edited) setUsername(suggestUsername(e.target.value))
            }}
          />
        </label>
        <label>
          Usuario (para entrar)
          <input
            value={username}
            maxLength={30}
            placeholder="nombre.apellido"
            autoCapitalize="none"
            autoCorrect="off"
            onChange={(e) => {
              setUsername(e.target.value)
              setEdited(true)
            }}
          />
        </label>
        <label className="wide">
          Contraseña
          <span className="user-new-password">
            <input className="mono" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="ghost" onClick={() => setPassword(generatePassword())}>Otra</button>
          </span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={busy || !fullName.trim() || !username.trim() || password.length < 6 || !hasEvent}>
          <UserPlus size={18} aria-hidden="true" /> {busy ? 'Creando…' : 'Crear usuario'}
        </button>
      </div>
      {picked && <PhotoCropDialog file={picked} onCancel={() => setPicked(null)} onConfirm={(file) => { setPhoto({ file, url: URL.createObjectURL(file) }); setPicked(null) }} />}
    </form>
  )
}
