import PageTitle from './PageTitle'
import { Check, ImagePlus, Plus, Radio, Trash2, Users, X } from 'lucide-react'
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
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eventId = event?.id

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
  }, [eventId])

  useEffect(() => {
    void load()
  }, [load])

  if (!event) return <p className="warn">Primero crea una carrera en la pestaña "Carrera".</p>

  async function addTeam(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !eventId || !name.trim()) return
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
      setName('')
      setFile(null)
      await load()
    } catch (e2) {
      setError(errMsg(e2))
    } finally {
      setBusy(false)
    }
  }

  const assigned = new Set(teams.flatMap((t) => t.team_runners.map((r) => r.user_id)))
  const free = runners.filter((r) => !assigned.has(r.id))

  return (
    <>
      <PageTitle step={3}>Grupos participantes</PageTitle>
      <InfoBox icon={<Users size={24} aria-hidden="true" />} title="¿Qué es un grupo participante?">
        <p>Un grupo es un equipo de neos que recorre el campus junto: compite en cada base contra otro grupo y suma puntos.</p>
        <p>Cada grupo lleva un nombre, una foto (obligatoria para habilitar la carrera) y al menos un corredor, un inductor que camina con él y usa la app. Si hay dos corredores, uno es el que transmite el GPS.</p>
        <p>Los grupos son solo de esta carrera. Hoy hay {teams.length} en {event.name}.</p>
      </InfoBox>

      <form className="card catalog-add team-add" onSubmit={addTeam}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Un grupo nuevo" aria-label="Nombre del grupo nuevo" disabled={busy} />
        <label className="btn-like ghost team-photo-pick">
          <ImagePlus size={16} aria-hidden="true" /> {file ? file.name : 'Foto (obligatoria para habilitar)'}
          <input type="file" accept="image/*" hidden aria-label="Foto del grupo nuevo" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <button type="submit" disabled={busy || !name.trim()}><Plus size={18} aria-hidden="true" /> {busy ? 'Guardando…' : 'Agregar grupo'}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      <header className="seal-event-head"><h2><Users size={18} aria-hidden="true" /> Los grupos</h2><span className="badge">{teams.length}</span></header>
      <div className="team-grid">
        {teams.map((t) => (
          <TeamCard key={t.id} team={t} runners={runners} free={free} onChange={load} />
        ))}
      </div>
    </>
  )
}

export function TeamCard({
  team,
  runners,
  free,
  onChange,
}: {
  team: TeamRow
  runners: Profile[]
  free: Profile[]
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

  return (
    <section className="card team-card">
      <header className="team-head">
        <PhotoField path={team.photo_path} label={`Foto de ${team.name}`} busy={busy} onPick={(f) => void changePhoto(f)} />
        <div className="team-name grow">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Nombre del grupo" />
          <span className="row-actions">
            {name.trim() && name.trim() !== team.name && <button type="button" className="mini" disabled={busy} onClick={() => void saveName()} aria-label={`Guardar el nombre de ${team.name}`} title="Guardar el nombre"><Check size={17} aria-hidden="true" /></button>}
            <button type="button" className="ghost danger icon-btn" disabled={busy} onClick={remove} aria-label={`Eliminar el grupo ${team.name}`} title="Eliminar el grupo"><Trash2 size={18} aria-hidden="true" /></button>
          </span>
        </div>
      </header>

      <h3>Corredores <span className="badge">{team.team_runners.length}</span> <small className="muted">mínimo 1: la pareja puede compartir un usuario</small></h3>
      {team.team_runners.length === 0 && <p className="muted">Sin corredores.</p>}
      <ul className="list">
        {team.team_runners.map((r) => {
          const p = runners.find((x) => x.id === r.user_id)
          return (
            <li key={r.user_id}>
              <span className="grow">{p ? p.full_name : 'Usuario'}</span>
              {r.is_gps_tracker ? (
                <span className="badge ok"><Radio size={13} aria-hidden="true" /> GPS</span>
              ) : (
                <button className="ghost" disabled={busy} onClick={() => void setTracker(r.user_id)}>Usar para GPS</button>
              )}
              <button className="ghost icon-btn" disabled={busy} onClick={() => void removeRunner(r.user_id)} aria-label="Quitar corredor" title="Quitar corredor"><X size={18} /></button>
            </li>
          )
        })}
      </ul>
      <div className="row">
        <select className="grow" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Agregar corredor">
          <option value="">{free.length ? 'Agregar corredor…' : 'No quedan corredores libres'}</option>
          {free.map((p) => <option key={p.id} value={p.id}>{p.full_name} (@{p.username})</option>)}
        </select>
        <button disabled={busy || !pick} onClick={() => void addRunner()}>Agregar</button>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
