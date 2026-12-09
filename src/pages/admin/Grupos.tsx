import PageTitle from './PageTitle'
import { Check, CircleAlert, CircleCheck, ImagePlus, Plus, Radio, Trash2, Users, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import AssignedPeople from '../../components/AssignedPeople'
import { EMPTY_PEOPLE, loadAssignedPeople, type AssignedPerson, type PeopleByPlace } from '../../lib/assignedPeople'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import InfoBox from '../../components/InfoBox'
import PhotoField from '../../components/PhotoField'
import { deletePhoto, uploadPhoto } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import type { Profile, TeamRow } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'

export default function Grupos() {
  const { event } = useAdmin()
  const [teams, setTeams] = useState<TeamRow[]>([])
  const [runners, setRunners] = useState<Profile[]>([])
  const [people, setPeople] = useState<PeopleByPlace>(EMPTY_PEOPLE) // who Inductores put in each group
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eventId = event?.id
  const termId = event?.term_id

  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const [t, p] = await Promise.all([
      supabase
        .from('teams')
        .select('id, name, photo_path, sort_order, team_runners(user_id, is_gps_tracker)')
        .eq('event_id', eventId)
        .order('sort_order')
        .order('name'),
      supabase.from('profiles').select('id, username, full_name, role').eq('role', 'runner').eq('event_id', eventId).order('full_name'),
    ])
    setTeams(t.data ?? [])
    setRunners(p.data ?? [])
    setPeople(await loadAssignedPeople(termId))
  }, [eventId, termId])

  useEffect(() => {
    void load()
  }, [load])

  if (!event) return <p className="warn">Primero crea una carrera en la pestaña "Carrera".</p>

  async function addTeam(name: string, file: File | null): Promise<boolean> {
    if (!supabase || !eventId || !name.trim()) return false
    setBusy(true)
    setError(null)
    try {
      const photo_path = file ? await uploadPhoto('teams', file) : null
      const { error: err } = await supabase
        .from('teams')
        .insert({ event_id: eventId, name: name.trim(), photo_path, sort_order: teams.length })
      if (err) {
        await deletePhoto(photo_path)
        throw new Error(err.message.includes('duplicate') ? 'Ya existe un grupo con ese nombre.' : 'No se pudo crear el grupo.')
      }
      await load()
      return true
    } catch (e2) {
      setError(errMsg(e2))
      return false
    } finally {
      setBusy(false)
    }
  }

  return <GruposView eventName={event.name} teams={teams} runners={runners} people={people.teams} busy={busy} error={error} onAdd={addTeam} onChange={load} />
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const names = (list: { name: string }[]) => list.map((t) => `«${t.name}»`).join(', ')

/** What the groups still lack, in the words of the activation check (`event_problems`): blocking first, then what is only recommended. */
export function teamIssues(teams: TeamRow[], runners: Profile[]): { blocking: string[]; recommended: string[] } {
  const blocking: string[] = []
  const recommended: string[] = []
  if (teams.length < 2) blocking.push(`Debe haber al menos 2 grupos (hay ${teams.length}).`)
  const noPhoto = teams.filter((t) => !t.photo_path)
  if (noPhoto.length) blocking.push(`${plural(noPhoto.length, 'grupo', 'grupos')} sin foto: ${names(noPhoto)}.`)
  const noRunner = teams.filter((t) => t.team_runners.length === 0)
  if (noRunner.length) blocking.push(`${plural(noRunner.length, 'grupo', 'grupos')} sin corredor: ${names(noRunner)}.`)
  const noGps = teams.filter((t) => t.team_runners.length > 0 && !t.team_runners.some((r) => r.is_gps_tracker))
  if (noGps.length) recommended.push(`${plural(noGps.length, 'grupo no tiene', 'grupos no tienen')} quién transmita el GPS: ${names(noGps)}.`)
  const assigned = new Set(teams.flatMap((t) => t.team_runners.map((r) => r.user_id)))
  const free = runners.filter((r) => !assigned.has(r.id))
  if (free.length) recommended.push(`${plural(free.length, 'corredor sin grupo', 'corredores sin grupo')}: ${free.map((r) => r.full_name).join(', ')}.`)
  return { blocking, recommended }
}

// The groups of a carrera, drawn from its data: the summary on top (counts and what is missing), then one card per group in a grid that
// fills the width, the last card adding a new one.
export function GruposView({ eventName, teams, runners, people, busy, error, onAdd, onChange }: {
  eventName: string
  teams: TeamRow[]
  runners: Profile[]
  people?: Map<string, AssignedPerson[]> // who Inductores put in each group
  busy: boolean
  error: string | null
  onAdd: (name: string, file: File | null) => Promise<boolean>
  onChange: () => Promise<void>
}) {
  const assigned = new Set(teams.flatMap((t) => t.team_runners.map((r) => r.user_id)))
  const free = runners.filter((r) => !assigned.has(r.id))
  const { blocking, recommended } = teamIssues(teams, runners)
  const withPhoto = teams.filter((t) => t.photo_path).length
  const withRunner = teams.filter((t) => t.team_runners.length > 0).length
  const tone = blocking.length ? 'short' : recommended.length ? 'soft' : 'full'
  return (
    <>
      <PageTitle step={3}>Grupos participantes</PageTitle>
      <InfoBox icon={<Users size={24} aria-hidden="true" />} title="¿Qué es un grupo participante?">
        <p>Un grupo es un equipo de neos que recorre el campus junto: compite en cada base contra otro grupo y suma puntos.</p>
        <p>Cada grupo lleva un nombre, una foto (obligatoria para habilitar la carrera) y al menos un corredor, un inductor que camina con él y usa la app (la pareja puede compartir un usuario). Si hay dos corredores, uno es el que transmite el GPS.</p>
        <p>Los grupos son solo de esta carrera.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${tone}`} aria-label="Los grupos de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Grupos de {eventName}</span>
          <strong className="step-hero-title">{plural(teams.length, 'grupo', 'grupos')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Con foto</dt><dd>{withPhoto}<small>/{teams.length}</small></dd></div>
          <div><dt>Con corredor</dt><dd>{withRunner}<small>/{teams.length}</small></dd></div>
          <div><dt>Corredores libres</dt><dd>{free.length}</dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {blocking.length + recommended.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Listos: cada grupo tiene su foto y su corredor.</p>
          ) : (
            <ul className="step-issues">
              {blocking.map((x) => <li key={x} className="block"><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}
              {recommended.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}
            </ul>
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="gr-teams">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Users size={20} /></span>
          <h2 id="gr-teams">Los grupos</h2>
          <span className="badge">{teams.length}</span>
        </header>
        <ul className="team-grid">
          {teams.map((t) => (
            <li key={t.id}><TeamCard team={t} runners={runners} free={free} people={people?.get(t.id)} onChange={onChange} /></li>
          ))}
          <li><NewTeamCard busy={busy} onAdd={onAdd} /></li>
        </ul>
      </section>
    </>
  )
}

function NewTeamCard({ busy, onAdd }: { busy: boolean; onAdd: (name: string, file: File | null) => Promise<boolean> }) {
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await onAdd(name, file)) {
      setName('')
      setFile(null)
    }
  }
  return (
    <form className="card team-card team-new" onSubmit={(e) => void submit(e)}>
      <span className="sub-add-icon" aria-hidden="true"><Plus size={22} /></span>
      <strong>Nuevo grupo</strong>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Nombre del grupo" aria-label="Nombre del grupo nuevo" disabled={busy} />
      <label className="btn-like ghost team-photo-pick">
        <ImagePlus size={16} aria-hidden="true" /> <span>{file ? file.name : 'Foto (obligatoria para habilitar)'}</span>
        <input type="file" accept="image/*" hidden aria-label="Foto del grupo nuevo" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <button type="submit" disabled={busy || !name.trim()}><Plus size={18} aria-hidden="true" /> {busy ? 'Guardando…' : 'Agregar grupo'}</button>
    </form>
  )
}

export function TeamCard({
  team,
  runners,
  free,
  people = [],
  onChange,
}: {
  team: TeamRow
  runners: Profile[]
  free: Profile[]
  people?: AssignedPerson[]
  onChange: () => Promise<void>
}) {
  const [name, setName] = useState(team.name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pick, setPick] = useState('')

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await onChange()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const sb = supabase!

  const saveName = () =>
    run(async () => {
      const { error: err } = await sb.from('teams').update({ name: name.trim() }).eq('id', team.id)
      if (err) throw new Error('No se pudo guardar el nombre (¿ya existe otro grupo igual?).')
    })

  const changePhoto = (file: File) =>
    run(async () => {
      const path = await uploadPhoto('teams', file)
      const { error: err } = await sb.from('teams').update({ photo_path: path }).eq('id', team.id)
      if (err) {
        await deletePhoto(path)
        throw new Error('No se pudo guardar la foto.')
      }
      await deletePhoto(team.photo_path)
    })

  const addRunner = () =>
    run(async () => {
      if (!pick) return
      const { error: err } = await sb.from('team_runners').insert({ team_id: team.id, user_id: pick })
      if (err) throw new Error(err.message.includes('ya está en otro') ? 'Ese corredor ya está en otro grupo.' : 'No se pudo agregar el corredor.')
      setPick('')
    })

  const removeRunner = (userId: string) =>
    run(async () => {
      const { error: err } = await sb.from('team_runners').delete().eq('team_id', team.id).eq('user_id', userId)
      if (err) throw new Error('No se pudo quitar el corredor.')
    })

  const setTracker = (userId: string) =>
    run(async () => {
      // Only one runner per team may send GPS: clear the others first.
      await sb.from('team_runners').update({ is_gps_tracker: false }).eq('team_id', team.id)
      const { error: err } = await sb
        .from('team_runners')
        .update({ is_gps_tracker: true })
        .eq('team_id', team.id)
        .eq('user_id', userId)
      if (err) throw new Error('No se pudo designar el GPS.')
    })

  const remove = async () => {
    if (!(await confirmDialog({ title: `¿Eliminar el grupo "${team.name}"?`, message: 'Se borran también sus cruces y los puntos registrados.', confirmLabel: 'Eliminar grupo', tone: 'danger', icon: 'trash' }))) return
    void run(async () => {
      const { error: err } = await sb.from('teams').delete().eq('id', team.id)
      if (err) throw new Error('No se pudo eliminar el grupo.')
      await deletePhoto(team.photo_path)
    })
  }

  const count = team.team_runners.length
  const missing = [!team.photo_path && 'Falta la foto', count === 0 && 'Falta un corredor'].filter(Boolean) as string[]
  const hasGps = team.team_runners.some((r) => r.is_gps_tracker)
  return (
    <section className={`card team-card${missing.length ? ' short' : ''}`}>
      <header className="team-head">
        <PhotoField path={team.photo_path} label={`Foto de ${team.name}`} busy={busy} onPick={(f) => void changePhoto(f)} />
        <div className="team-name grow">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Nombre del grupo" />
          <span className="team-status">
            {missing.length ? (
              <small className="team-missing"><CircleAlert size={14} aria-hidden="true" /> {missing.join(' · ')}</small>
            ) : (
              <small className="team-ready"><CircleCheck size={14} aria-hidden="true" /> Listo</small>
            )}
            <span className="row-actions">
              {name.trim() && name.trim() !== team.name && <button type="button" className="mini" disabled={busy} onClick={() => void saveName()} aria-label={`Guardar el nombre de ${team.name}`} title="Guardar el nombre"><Check size={17} aria-hidden="true" /></button>}
              <button type="button" className="ghost danger icon-btn" disabled={busy} onClick={remove} aria-label={`Eliminar el grupo ${team.name}`} title="Eliminar el grupo"><Trash2 size={18} aria-hidden="true" /></button>
            </span>
          </span>
        </div>
      </header>

      <h3>Personas del grupo <span className="badge">{people.length}</span></h3>
      <AssignedPeople people={people} what="grupo" />

      <h3>Corredores con cuenta <span className="badge">{count}</span></h3>
      {count === 0 ? (
        <p className="team-empty">Sin corredores: agrega al menos uno.</p>
      ) : (
        <ul className="team-runners">
          {team.team_runners.map((r) => {
            const p = runners.find((x) => x.id === r.user_id)
            return (
              <li key={r.user_id}>
                <span className="grow">{p ? p.full_name : 'Usuario'}</span>
                {r.is_gps_tracker ? (
                  <span className="badge ok"><Radio size={13} aria-hidden="true" /> GPS</span>
                ) : (
                  <button className="ghost mini-text" disabled={busy} onClick={() => void setTracker(r.user_id)} title={hasGps ? 'Pasarle el GPS' : 'Que transmita el GPS'}>Usar GPS</button>
                )}
                <button className="ghost icon-btn" disabled={busy} onClick={() => void removeRunner(r.user_id)} aria-label={`Quitar a ${p ? p.full_name : 'este corredor'}`} title="Quitar corredor"><X size={18} /></button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="team-pick">
        <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label={`Agregar corredor a ${team.name}`}>
          <option value="">{free.length ? 'Agregar corredor…' : 'No quedan corredores libres'}</option>
          {free.map((p) => <option key={p.id} value={p.id}>{p.full_name} (@{p.username})</option>)}
        </select>
        <button disabled={busy || !pick} onClick={() => void addRunner()} aria-label={`Agregar el corredor elegido a ${team.name}`}><Plus size={17} aria-hidden="true" /></button>
      </div>

      {free.length === 0 && <p className="muted">Crea las cuentas de corredor en <Link to="../usuarios">Usuarios</Link> (paso 8) y vuelve aquí a asignarlas.</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
