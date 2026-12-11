import PageTitle from './PageTitle'
import { Camera, CircleAlert, CircleCheck, ImageOff, ImagePlus, Pencil, Radio, Smartphone, Trash2, UserRound, Users, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import AddBox from '../../components/AddBox'
import AssignedPeople from '../../components/AssignedPeople'
import Avatar from '../../components/Avatar'
import ChoicePicker from '../../components/ChoicePicker'
import Crew from '../../components/Crew'
import SealModal from '../../components/SealModal'
import StepGaps from '../../components/StepGaps'
import { EMPTY_PEOPLE, loadAssignedPeople, type AssignedPerson, type PeopleByPlace } from '../../lib/assignedPeople'
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import InfoBox from '../../components/InfoBox'
import PhotoField from '../../components/PhotoField'
import { flightCodes } from '../../lib/flight'
import { gap, type Gap } from '../../lib/gaps'
import { deletePhoto, photoUrl, uploadPhoto } from '../../lib/storage'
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
const names = (list: { name: string }[]) => list.map((t) => t.name)
const hasTracker = (t: TeamRow) => t.team_runners.some((r) => r.is_gps_tracker)

/** What the groups still lack, in the words of the activation check (`event_problems`): blocking first, then what is only recommended. */
export function teamIssues(teams: TeamRow[], runners: Profile[]): { blocking: Gap[]; recommended: Gap[] } {
  const blocking: Gap[] = []
  const recommended: Gap[] = []
  const must = { blocking: true }
  if (teams.length < 2) blocking.push({ label: 'Debe haber al menos 2 grupos', hint: `hay ${teams.length}`, ...must })
  const noPhoto = teams.filter((t) => !t.photo_path)
  if (noPhoto.length) blocking.push(gap(noPhoto.length, 'grupo sin foto', 'grupos sin foto', { names: names(noPhoto), ...must }))
  const noRunner = teams.filter((t) => t.team_runners.length === 0)
  if (noRunner.length) blocking.push(gap(noRunner.length, 'grupo sin corredor', 'grupos sin corredor', { names: names(noRunner), ...must }))
  const noGps = teams.filter((t) => t.team_runners.length > 0 && !hasTracker(t))
  if (noGps.length) recommended.push(gap(noGps.length, 'grupo sin quién transmita el GPS', 'grupos sin quién transmita el GPS', { names: names(noGps) }))
  const assigned = new Set(teams.flatMap((t) => t.team_runners.map((r) => r.user_id)))
  const free = runners.filter((r) => !assigned.has(r.id))
  if (free.length) recommended.push(gap(free.length, 'corredor sin grupo', 'corredores sin grupo', { names: free.map((r) => r.full_name) }))
  return { blocking, recommended }
}

/** What one group still lacks: its photo and a runner block enabling the carrera, the GPS is only recommended. */
export function teamChecks(team: TeamRow): { ok: boolean; label: string; blocking: boolean }[] {
  const count = team.team_runners.length
  return [
    { ok: Boolean(team.photo_path), label: 'Foto', blocking: true },
    { ok: count > 0, label: count ? plural(count, 'corredor', 'corredores') : 'Corredor', blocking: true },
    { ok: hasTracker(team), label: 'GPS', blocking: false },
  ]
}

// The groups of a carrera, drawn from its data: the summary on top (counts and what is missing), the box to add one, then a card per group
// with its flight code, its photo, what it has and lacks and who walks with it; each one is edited in a window with tabs.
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
  const codes = flightCodes(teams)
  const tone = blocking.length ? 'short' : recommended.length ? 'soft' : 'full'
  return (
    <>
      <PageTitle step={3}>Grupos participantes</PageTitle>
      <InfoBox icon={<Users size={24} aria-hidden="true" />} title="¿Qué es un grupo participante?">
        <p>Un grupo es un equipo de neos que recorre el campus junto: compite en cada base contra otro grupo y suma puntos.</p>
        <p>Cada grupo lleva un nombre, una foto (obligatoria para habilitar la carrera) y al menos un corredor, un inductor que camina con él y usa la app (la pareja puede compartir un usuario). Si hay dos corredores, uno es el que transmite el GPS.</p>
        <p>Cada grupo tiene su número de vuelo, y los grupos son solo de esta carrera.</p>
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
            <StepGaps gaps={[...blocking, ...recommended]} />
          )}
        </div>
      </section>

      <section className="config-section" aria-labelledby="gr-teams">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Users size={20} /></span>
          <h2 id="gr-teams">Los grupos</h2>
          <span className="badge">{teams.length}</span>
        </header>
        <NewGroup busy={busy} onAdd={onAdd} />
        <ul className="team-grid">
          {teams.map((t) => (
            <TeamCard key={t.id} team={t} code={codes.get(t.id)} runners={runners} free={free} people={people?.get(t.id)} onChange={onChange} />
          ))}
        </ul>
      </section>
    </>
  )
}

function NewGroup({ busy, onAdd }: { busy: boolean; onAdd: (name: string, file: File | null) => Promise<boolean> }) {
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])
  const add = async () => {
    if (await onAdd(name, file)) {
      setName('')
      setFile(null)
    }
  }
  return (
    <AddBox title="Nuevo grupo" note="La foto es obligatoria para habilitar; los corredores se le ponen después." action={busy ? 'Guardando…' : 'Agregar grupo'} disabled={busy || !name.trim()} onSubmit={() => void add()}>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Nombre del grupo" aria-label="Nombre del grupo nuevo" disabled={busy} />
      <label className={`btn-like add-box-photo${file ? ' has' : ''}`}>
        {preview ? <img src={preview} alt="" /> : <ImagePlus size={18} aria-hidden="true" />}
        <span>{file ? 'Cambiar' : 'Foto'}</span>
        <input type="file" accept="image/*" hidden aria-label="Foto del grupo nuevo" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
    </AddBox>
  )
}

type Tab = 'grupo' | 'equipo'

const CHECKS: { tab: Tab; icon: typeof Camera }[] = [
  { tab: 'grupo', icon: Camera },
  { tab: 'equipo', icon: Smartphone },
  { tab: 'equipo', icon: Radio },
]

export function TeamCard({
  team,
  code = flightCodes([team]).get(team.id)!,
  runners,
  free,
  people = [],
  onChange,
}: {
  team: TeamRow
  code?: string // its flight number
  runners: Profile[]
  free: Profile[]
  people?: AssignedPerson[]
  onChange: () => Promise<void>
}) {
  const [name, setName] = useState(team.name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState<Tab | null>(null) // the window is open on this tab

  async function run(action: () => Promise<void>, keepSaved = false) {
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      await action()
      await onChange()
      setSaved(keepSaved)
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
    }, true)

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

  const addRunner = (userId: string) =>
    run(async () => {
      if (!userId) return
      const { error: err } = await sb.from('team_runners').insert({ team_id: team.id, user_id: userId })
      if (err) throw new Error(err.message.includes('ya está en otro') ? 'Ese corredor ya está en otro grupo.' : 'No se pudo agregar el corredor.')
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

  // closing the window with a new name not saved asks first, and then forgets it
  const dirty = name.trim() !== team.name
  const close = async () => {
    if (dirty && !(await confirmDialog({ title: '¿Cerrar sin guardar?', message: 'Se pierde el nombre nuevo del grupo.', confirmLabel: 'Cerrar sin guardar', tone: 'danger' }))) return
    setName(team.name)
    setSaved(false)
    setError(null)
    setTab(null)
  }

  const checks = teamChecks(team)
  const missing = checks.filter((c) => !c.ok)
  const blocks = missing.some((c) => c.blocking)
  const note = missing.length === 0 ? 'Listo: no le falta nada' : `Le falta: ${missing.map((c) => (c.label === 'GPS' ? c.label : c.label.toLowerCase())).join(', ')}`
  const accent = missing.length === 0 ? 'var(--ok)' : blocks ? 'var(--danger)' : 'var(--warn)'
  const photo = photoUrl(team.photo_path)
  const crew = team.team_runners.map((r) => ({ ...r, profile: runners.find((x) => x.id === r.user_id) }))

  return (
    <li className={`card team-card${blocks ? ' short' : ''}`} style={{ '--accent': accent } as CSSProperties}>
      <header className="pc-head">
        <span className="pc-code" aria-label={`Vuelo ${code}`}>{code}</span>
        <h3>{team.name}</h3>
        {missing.length === 0 ? <CircleCheck size={20} aria-hidden="true" /> : <CircleAlert size={20} aria-hidden="true" />}
      </header>

      <div className="pc-shot">
        {photo ? <img src={photo} alt={`Foto de ${team.name}`} /> : <span className="pc-shot-empty"><ImageOff size={26} aria-hidden="true" /> Sin foto del grupo</span>}
        <label className={`btn-like pc-shot-pick${busy ? ' disabled' : ''}`}>
          <Camera size={16} aria-hidden="true" /> {busy ? 'Subiendo…' : photo ? 'Cambiar foto' : 'Subir foto'}
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void changePhoto(file)
            }}
          />
        </label>
      </div>

      <ul className="pc-checks">
        {checks.map((c, i) => {
          const { tab: to, icon: Icon } = CHECKS[i]
          return (
            <li key={i}>
              <button type="button" className={`ghost pc-check ${c.ok ? 'is-ok' : c.blocking ? 'is-bad' : 'is-warn'}`} aria-label={`${c.label}: ${c.ok ? 'listo' : 'falta'}. Abrir`} onClick={() => setTab(to)}>
                <Icon size={15} aria-hidden="true" />
                {c.label}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="pc-note">{note}</p>

      {crew.length === 0 ? (
        <button type="button" className="ghost team-none" onClick={() => setTab('equipo')}><UserRound size={18} aria-hidden="true" /> Elegir quién camina con el grupo</button>
      ) : (
        <ul className="team-crew">
          {crew.map((r) => (
            <li key={r.user_id}>
              <Avatar name={r.profile?.full_name ?? 'Usuario'} size={30} />
              <span className="team-who">{r.profile?.full_name ?? 'Usuario'}</span>
              {r.is_gps_tracker && <b className="team-gps"><Radio size={12} aria-hidden="true" /> GPS</b>}
            </li>
          ))}
        </ul>
      )}
      {people.length > 0 && <small className="base-people"><UserRound size={13} aria-hidden="true" /> {people.map((p) => p.alias).join(', ')}</small>}
      {error && !tab && <p className="error" role="alert">{error}</p>}

      <button type="button" className="ghost pc-edit" aria-haspopup="dialog" onClick={() => setTab('grupo')}><Pencil size={16} aria-hidden="true" /> Editar grupo</button>

      {tab && (
        <SealModal className="pc-window" eyebrow={`Vuelo ${code}`} title={team.name} subtitle={note} accent={accent} closeLabel="Cerrar" onClose={() => void close()}>
          <div className="pc-editor">
            <div className="pc-tabs two" role="tablist" aria-label="Qué editar del grupo">
              {([['grupo', 'El grupo', Users], ['equipo', 'Equipo', UserRound]] as const).map(([key, title, Icon]) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} className={`ghost pc-tab${tab === key ? ' on' : ''}`} onClick={() => setTab(key)}>
                  <Icon size={18} aria-hidden="true" /> {title}
                </button>
              ))}
            </div>

            {tab === 'grupo' && (
              <div className="pc-panel pc-place" role="tabpanel">
                <PhotoField path={team.photo_path} label={`Foto de ${team.name}`} busy={busy} onPick={(f) => void changePhoto(f)} />
                <div className="form">
                  <label>
                    Nombre
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Nombre del grupo" />
                  </label>
                  <p className="muted">El nombre y la foto los ven las bases y los corredores. Su número de vuelo, {code}, sale solo.</p>
                </div>
              </div>
            )}

            {tab === 'equipo' && (
              <div className="pc-panel" role="tabpanel">
                <Crew icon={<Smartphone size={20} />} title="Corredores con cuenta" note="Entran al celular y caminan con el grupo. Uno transmite el GPS." count={team.team_runners.length}>
                  <ul className="crew-grid">
                    {crew.map((r) => {
                      const who = r.profile?.full_name ?? 'este corredor'
                      return (
                        <li key={r.user_id} className="crew-card">
                          <Avatar name={r.profile?.full_name ?? 'Usuario'} size={42} />
                          <span className="crew-card-text">
                            <strong>{r.profile?.full_name ?? 'Usuario'}</strong>
                            {r.profile && <small>@{r.profile.username}</small>}
                          </span>
                          <button type="button" className="ghost icon-btn crew-remove" disabled={busy} onClick={() => void removeRunner(r.user_id)} aria-label={`Quitar a ${who}`} title="Quitar corredor"><X size={18} aria-hidden="true" /></button>
                          <button type="button" className={`ghost crew-gps${r.is_gps_tracker ? ' on' : ''}`} disabled={busy || r.is_gps_tracker} aria-pressed={r.is_gps_tracker} onClick={() => void setTracker(r.user_id)}>
                            <Radio size={14} aria-hidden="true" /> {r.is_gps_tracker ? 'Transmite el GPS' : 'Pasarle el GPS'}
                          </button>
                        </li>
                      )
                    })}
                    <li className="crew-add">
                      <ChoicePicker
                        label="Agregar corredor"
                        eyebrow="Corredor del grupo"
                        title={team.name}
                        value=""
                        empty={free.length ? 'Elige la cuenta' : 'No quedan corredores libres'}
                        disabled={busy || free.length === 0}
                        choices={free.map((p) => ({ id: p.id, name: p.full_name, note: `@${p.username}`, art: <Avatar name={p.full_name} size={34} /> }))}
                        onPick={(id) => void addRunner(id)}
                      />
                    </li>
                  </ul>
                  {free.length === 0 && <p className="crew-help">Las cuentas de corredor se crean en <Link to="../usuarios">Usuarios</Link> (paso 9).</p>}
                </Crew>
                <Crew icon={<Users size={20} />} title="Inductores del grupo" note="Quiénes son, según Inductores (paso 6)." count={people.length}>
                  <AssignedPeople people={people} what="grupo" />
                </Crew>
              </div>
            )}

            {error && <p className="error pc-error" role="alert">{error}</p>}
            <div className="seal-actions pc-actions">
              <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={() => void remove()} aria-label={`Eliminar el grupo ${team.name}`}>
                <Trash2 size={18} aria-hidden="true" /> Eliminar grupo
              </button>
              {saved && !dirty && <span className="ok-text" role="status">Guardado.</span>}
              <button type="button" className="seal-save" disabled={busy || !name.trim() || !dirty} onClick={() => void saveName()}>Guardar grupo</button>
            </div>
          </div>
        </SealModal>
      )}
    </li>
  )
}
