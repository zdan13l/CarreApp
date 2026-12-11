import PageTitle from './PageTitle'
import BaseSealPicker, { MissingSealsNotice, sealStanding } from '../../components/BaseSealPicker'
import SectionSeals from '../../components/SectionSeals'
import type { SealKind } from '../../lib/eventSeals'
import { usesMythology } from '../../lib/eventSealStore'
import { CircleAlert, CircleCheck, MapPin, Plus, Trash2, UserRound, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import AssignedPeople from '../../components/AssignedPeople'
import { EMPTY_PEOPLE, loadAssignedPeople, type AssignedPerson, type PeopleByPlace } from '../../lib/assignedPeople'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import BaseLocationEditor from '../../components/BaseLocationEditor'
import InfoBox from '../../components/InfoBox'
import SealCard from '../../components/SealCard'
import PhotoField from '../../components/PhotoField'
import Stamp from '../../components/Stamp'
import { airportCode } from '../../lib/flight'
import { deletePhoto, uploadPhoto } from '../../lib/storage'
import { poolOf, registerSealRoster } from '../../lib/seals'
import { loadBaseSeals, loadCustomSeals } from '../../lib/customSeals'
import { supabase } from '../../lib/supabase'
import { infoOf, MAX_QUESTIONS, MIN_QUESTIONS, type BaseRow, type Profile } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'

const SEAL_KINDS: SealKind[] = ['base']
export default function Bases() {
  const { event } = useAdmin()
  const [bases, setBases] = useState<BaseRow[]>([])
  const [staff, setStaff] = useState<Profile[]>([])
  const [people, setPeople] = useState<PeopleByPlace>(EMPTY_PEOPLE) // who Inductores put in each base
  const [sealKeys, setSealKeys] = useState<Map<string, string | null> | null>(null) // null: before migration 0060
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eventId = event?.id
  const termId = event?.term_id

  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const sb = supabase
    const readBases = (withAnswers: boolean) =>
      withAnswers
        ? sb
            .from('bases')
            .select('id, name, location_photo_path, lat, lng, sort_order, base_details(info), base_questions(position, question, answer), base_staff(user_id)')
            .eq('event_id', eventId)
            .order('sort_order')
            .order('name')
        : sb
            .from('bases')
            .select('id, name, location_photo_path, lat, lng, sort_order, base_details(info), base_questions(position, question), base_staff(user_id)')
            .eq('event_id', eventId)
            .order('sort_order')
            .order('name')
    const [first, p] = await Promise.all([
      readBases(true),
      supabase.from('profiles').select('id, username, full_name, role').eq('role', 'base').eq('event_id', eventId).order('full_name'),
    ])
    const b = first.error && /answer|column|schema cache/i.test(first.error.message) ? await readBases(false) : first // migration 0030 is not applied yet
    const [keys] = await Promise.all([loadBaseSeals(eventId), loadCustomSeals()]) // the seal each base prints, among the seals of the carrera (0060)
    setSealKeys(keys)
    registerSealRoster((b.data ?? []).map((x) => x.id), eventId)
    setBases(b.data ?? [])
    setStaff(p.data ?? [])
    setPeople(await loadAssignedPeople(termId))
  }, [eventId, termId])

  useEffect(() => {
    void load()
  }, [load])

  if (!event) return <p className="warn">Primero crea una carrera en la pestaña "Carrera".</p>

  async function addBase(name: string): Promise<boolean> {
    if (!supabase || !eventId || !name.trim()) return false
    setBusy(true)
    setError(null)
    const { error: err } = await supabase
      .from('bases')
      .insert({ event_id: eventId, name: name.trim(), sort_order: bases.length })
    setBusy(false)
    if (err) {
      setError(err.message.includes('duplicate') ? 'Ya existe una base con ese nombre.' : 'No se pudo crear la base.')
      return false
    }
    await load()
    return true
  }

  const pickerBases = sealKeys ? bases.map((b) => ({ id: b.id, name: b.name, sealKey: sealKeys.get(b.id) ?? null })) : []
  const pool = poolOf(event.id, usesMythology(event.id))
  const standing = sealStanding(pool.length, pickerBases, new Set(pool.map((x) => x.key)))

  return (
    <BasesView
      eventName={event.name}
      bases={bases}
      staff={staff}
      people={people.bases}
      sealed={sealKeys ? bases.length - standing.generic : null}
      notice={sealKeys && <MissingSealsNotice eventId={event.id} poolSize={pool.length} generic={standing.generic} unused={standing.unused} />}
      busy={busy}
      error={error}
      onAdd={addBase}
      onChange={load}
    >
      {sealKeys ? <BaseSealPicker eventId={event.id} bases={pickerBases} onChange={load} /> : <SectionSeals event={event} kinds={SEAL_KINDS} title="Sellos de las bases" />}
    </BasesView>
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const names = (list: { name: string }[]) => list.map((b) => `«${b.name}»`).join(', ')
const answered = (b: BaseRow) => b.base_questions.filter((q) => q.question.trim() && (q.answer ?? '').trim()).length

/** What one base still lacks: the first three block enabling the carrera (`event_problems`), the map and the inductor are only recommended. */
export function baseChecks(base: BaseRow): { ok: boolean; label: string; blocking: boolean }[] {
  const n = answered(base)
  return [
    { ok: Boolean(base.location_photo_path), label: 'Foto', blocking: true },
    { ok: Boolean((infoOf(base.base_details) ?? '').trim()), label: 'Información', blocking: true },
    { ok: n >= MIN_QUESTIONS, label: `Preguntas ${Math.min(n, MAX_QUESTIONS)}/${MIN_QUESTIONS}`, blocking: true },
    { ok: base.lat !== null && base.lng !== null, label: 'Mapa', blocking: false },
    { ok: base.base_staff.length > 0, label: 'Usuario', blocking: false },
  ]
}

/** What the bases still lack, in the words of the activation check: blocking first, then what is only recommended. */
export function baseIssues(bases: BaseRow[], staff: Profile[]): { blocking: string[]; recommended: string[] } {
  const blocking: string[] = []
  const recommended: string[] = []
  if (bases.length < 1) blocking.push('Debe haber al menos 1 base.')
  const noPhoto = bases.filter((b) => !b.location_photo_path)
  if (noPhoto.length) blocking.push(`${plural(noPhoto.length, 'base', 'bases')} sin foto del lugar: ${names(noPhoto)}.`)
  const noInfo = bases.filter((b) => !(infoOf(b.base_details) ?? '').trim())
  if (noInfo.length) blocking.push(`${plural(noInfo.length, 'base', 'bases')} sin la información que se da: ${names(noInfo)}.`)
  const few = bases.filter((b) => answered(b) < MIN_QUESTIONS)
  if (few.length) blocking.push(`${plural(few.length, 'base tiene', 'bases tienen')} menos de ${MIN_QUESTIONS} preguntas con su respuesta: ${few.map((b) => `«${b.name}» (${answered(b)})`).join(', ')}.`)
  const noMap = bases.filter((b) => b.lat === null || b.lng === null)
  if (noMap.length) recommended.push(`${plural(noMap.length, 'base', 'bases')} sin ubicación en el mapa: ${names(noMap)}.`)
  const alone = bases.filter((b) => b.base_staff.length === 0)
  if (alone.length) recommended.push(`${plural(alone.length, 'base', 'bases')} sin usuario de base que la atienda: ${names(alone)}.`)
  const taken = new Set(bases.flatMap((b) => b.base_staff.map((x) => x.user_id)))
  const free = staff.filter((p) => !taken.has(p.id))
  if (free.length) recommended.push(`${plural(free.length, 'usuario de base sin base', 'usuarios de base sin base')}: ${free.map((p) => p.full_name).join(', ')}.`)
  return { blocking, recommended }
}

// The bases of a carrera, drawn from its data: the summary on top (counts and what is missing), the seal notice, a card per base (its seal,
// its code, the chips of what is done and what is missing; it opens in place to be edited) and the new one last, then the seals of the bases.
export function BasesView({ eventName, bases, staff, people, sealed, notice, busy, error, onAdd, onChange, children }: {
  eventName: string
  bases: BaseRow[]
  staff: Profile[]
  people?: Map<string, AssignedPerson[]> // who Inductores put in each base
  sealed: number | null // bases with a seal of their own; null before migration 0060
  notice?: ReactNode
  busy: boolean
  error: string | null
  onAdd: (name: string) => Promise<boolean>
  onChange: () => Promise<void>
  children?: ReactNode
}) {
  // An inductor can staff only one base per Carrera: hide those already assigned anywhere.
  const taken = new Set(bases.flatMap((b) => b.base_staff.map((s) => s.user_id)))
  const { blocking, recommended } = baseIssues(bases, staff)
  const ready = bases.filter((b) => baseChecks(b).every((c) => c.ok || !c.blocking)).length
  const staffed = bases.filter((b) => b.base_staff.length > 0).length
  const tone = blocking.length ? 'short' : recommended.length ? 'soft' : 'full'
  return (
    <>
      <PageTitle step={4}>Bases</PageTitle>
      <InfoBox icon={<MapPin size={24} aria-hidden="true" />} title="¿Qué es una base?">
        <p>Una base es un puesto del campus donde dos grupos se enfrentan en tres pruebas: la barra, la pregunta y el minijuego. Cada prueba vale un punto. En una ronda de descanso solo se juega la pregunta.</p>
        <p>Cada base tiene su foto del lugar, la información que se da, al menos {MIN_QUESTIONS} preguntas con su respuesta, su ubicación en el mapa y un inductor que la atiende y califica. Su sello en el pasaporte se elige abajo, entre los sellos de la carrera.</p>
        <p>Cada base tiene su código de aeropuerto, que sale de su nombre.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${tone}`} aria-label="Las bases de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Bases de {eventName}</span>
          <strong className="step-hero-title">{plural(bases.length, 'base', 'bases')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Completas</dt><dd>{ready}<small>/{bases.length}</small></dd></div>
          <div><dt>Con usuario</dt><dd>{staffed}<small>/{bases.length}</small></dd></div>
          {sealed !== null && <div><dt>Con sello propio</dt><dd>{sealed}<small>/{bases.length}</small></dd></div>}
        </dl>
        <div className="step-hero-status" role="status">
          {blocking.length + recommended.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Listas: cada base tiene su foto, su información, sus preguntas, su mapa y su inductor.</p>
          ) : (
            <ul className="step-issues">
              {blocking.map((x) => <li key={x} className="block"><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}
              {recommended.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}
            </ul>
          )}
        </div>
      </section>
      {notice}

      <section className="config-section" aria-labelledby="bs-bases">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><MapPin size={20} /></span>
          <h2 id="bs-bases">Las bases</h2>
          <span className="badge">{bases.length}</span>
        </header>
        <ul className="seal-grid base-grid">
          {bases.map((b) => (
            <BaseCard key={b.id} base={b} staff={staff} taken={taken} people={people?.get(b.id)} onChange={onChange} />
          ))}
          <NewBaseCard busy={busy} onAdd={onAdd} />
        </ul>
      </section>
      {children}
    </>
  )
}

function NewBaseCard({ busy, onAdd }: { busy: boolean; onAdd: (name: string) => Promise<boolean> }) {
  const [name, setName] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await onAdd(name)) setName('')
  }
  return (
    <li className="card seal-card base-new">
      <form onSubmit={(e) => void submit(e)}>
        <span className="sub-add-icon" aria-hidden="true"><Plus size={22} /></span>
        <strong>Nueva base</strong>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nombre del lugar" aria-label="Nombre de la base nueva" disabled={busy} />
        <small className="muted">Después le pones foto, información, preguntas, mapa e inductor desde su tarjeta.</small>
        <button type="submit" disabled={busy || !name.trim()}><Plus size={18} aria-hidden="true" /> Agregar base</button>
      </form>
    </li>
  )
}

export function BaseCard({
  base,
  staff,
  taken,
  people = [],
  onChange,
}: {
  base: BaseRow
  staff: Profile[]
  taken: Set<string>
  people?: AssignedPerson[]
  onChange: () => Promise<void>
}) {
  const savedQuestions = [...base.base_questions].sort((x, y) => x.position - y.position).map((q) => ({ question: q.question, answer: q.answer ?? '' }))
  const initialQuestions = [...savedQuestions, ...Array.from({ length: Math.max(0, MIN_QUESTIONS - savedQuestions.length) }, () => ({ question: '', answer: '' }))]
  const [name, setName] = useState(base.name)
  const [info, setInfo] = useState(infoOf(base.base_details) ?? '')
  const [questions, setQuestions] = useState<{ question: string; answer: string }[]>(initialQuestions)
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [showMap, setShowMap] = useState(false) // a Mapbox map per card would exhaust the browser's WebGL contexts
  const [open, setOpen] = useState(false) // the card opens in place, over the whole row, to be edited

  const sb = supabase!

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

  const save = () =>
    run(async () => {
      const { error: err } = await sb.from('bases').update({ name: name.trim() }).eq('id', base.id)
      if (err) throw new Error('No se pudo guardar (¿ya existe otra base con ese nombre?).')
      const details = await sb.from('base_details').upsert({ base_id: base.id, info: info.trim() || null })
      if (details.error) throw new Error('No se pudo guardar la información de la base.')
      for (let i = 0; i < MAX_QUESTIONS; i++) {
        const position = i + 1
        const text = questions[i]?.question.trim() ?? ''
        const answer = questions[i]?.answer.trim() || null
        let res = text
          ? await sb.from('base_questions').upsert({ base_id: base.id, position, question: text, answer }, { onConflict: 'base_id,position' })
          : await sb.from('base_questions').delete().eq('base_id', base.id).eq('position', position)
        if (res.error && text && /answer|column|schema cache/i.test(res.error.message)) {
          res = await sb.from('base_questions').upsert({ base_id: base.id, position, question: text }, { onConflict: 'base_id,position' }) // migration 0030 is not applied yet
        }
        if (res.error) throw new Error('No se pudieron guardar las preguntas.')
      }
    }, true)

  const changePhoto = (file: File) =>
    run(async () => {
      const path = await uploadPhoto('bases', file)
      const { error: err } = await sb.from('bases').update({ location_photo_path: path }).eq('id', base.id)
      if (err) {
        await deletePhoto(path)
        throw new Error('No se pudo guardar la foto.')
      }
      await deletePhoto(base.location_photo_path)
    })

  const addStaff = () =>
    run(async () => {
      if (!pick) return
      const { error: err } = await sb.from('base_staff').insert({ base_id: base.id, user_id: pick })
      if (err) throw new Error(err.message.includes('ya está asignado') ? 'Ese inductor ya está asignado a otra base.' : 'No se pudo asignar el inductor.')
      setPick('')
    })

  const removeStaff = (userId: string) =>
    run(async () => {
      const { error: err } = await sb.from('base_staff').delete().eq('base_id', base.id).eq('user_id', userId)
      if (err) throw new Error('No se pudo quitar el inductor.')
    })

  const remove = async () => {
    if (!(await confirmDialog({ title: `¿Eliminar la base "${base.name}"?`, message: 'Se borran también sus cruces y los puntos registrados.', confirmLabel: 'Eliminar base', tone: 'danger', icon: 'trash' }))) return
    void run(async () => {
      const { error: err } = await sb.from('bases').delete().eq('id', base.id)
      if (err) throw new Error('No se pudo eliminar la base.')
      await deletePhoto(base.location_photo_path)
    })
  }

  const available = staff.filter((p) => !taken.has(p.id))
  // what is done and what is missing, at a glance (the card is closed)
  const checks = baseChecks(base)
  const missing = checks.filter((c) => !c.ok)
  const blocks = missing.some((c) => c.blocking)
  const note = missing.length === 0 ? 'Lista: no le falta nada' : `Le falta: ${missing.map((c) => c.label.replace(/ \d.*$/, '').toLowerCase()).join(', ')}`

  return (
    <SealCard
      art={<Stamp seed={base.id} name={base.name} photoPath={base.location_photo_path} round={0} state="stamped" size={84} straight />}
      eyebrow={`Destino ${airportCode(base.name)}`}
      title={base.name}
      note={note}
      accent={{ '--accent': missing.length === 0 ? 'var(--ok)' : blocks ? 'var(--danger)' : 'var(--warn)' } as CSSProperties}
      extra={<><span className="base-checks">{checks.map((c) => <span key={c.label} className={`badge${c.ok ? ' ok' : c.blocking ? ' danger-tone' : ' warn-tone'}`}>{c.label}</span>)}</span>{people.length > 0 && <small className="base-people"><UserRound size={13} aria-hidden="true" /> {people.map((p) => p.alias).join(', ')}</small>}</>}
      action={open ? 'Cerrar' : 'Editar base'}
      open={open}
      onToggle={() => setOpen((v) => !v)}
    >
    <div className="base-editor">
      <section className="seal-field">
        <h4>El lugar</h4>
        <p className="muted">Así es su sello en el pasaporte de los grupos: sale de la foto del lugar.</p>
      <PhotoField path={base.location_photo_path} label={`Dónde queda ${base.name}`} busy={busy} onPick={(f) => void changePhoto(f)} />

      <div className="form">
        <label>
          Nombre
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </label>
        <label>
          Información que se da en la base
          <textarea value={info} onChange={(e) => setInfo(e.target.value)} rows={4} maxLength={1500} />
        </label>
      </div>
      </section>

      <section className="seal-field">
        <h4>Preguntas</h4>
      <div className="form">
        <fieldset>
          <legend>Posibles preguntas (mínimo {MIN_QUESTIONS}, cada una con su respuesta)</legend>
          {questions.map((q, i) => (
            <div key={i} className="question-pair">
              <input
                value={q.question}
                placeholder={`Pregunta ${i + 1}`}
                maxLength={300}
                aria-label={`Pregunta ${i + 1}`}
                onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))}
              />
              <input
                value={q.answer}
                placeholder={`Respuesta a la pregunta ${i + 1}`}
                maxLength={600}
                aria-label={`Respuesta a la pregunta ${i + 1}`}
                onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
              />
            </div>
          ))}
          {questions.length < MAX_QUESTIONS && (
            <button className="ghost" type="button" onClick={() => setQuestions([...questions, { question: '', answer: '' }])}>
              Agregar una pregunta
            </button>
          )}
          {questions.filter((q) => q.question.trim() && q.answer.trim()).length < MIN_QUESTIONS && (
            <p className="muted">{(() => { const left = MIN_QUESTIONS - questions.filter((q) => q.question.trim() && q.answer.trim()).length; return left === 1 ? 'Falta 1 pregunta con su respuesta' : `Faltan ${left} preguntas con su respuesta` })()} para poder habilitar la carrera.</p>
          )}
        </fieldset>
      </div>
      </section>

      <section className="seal-field">
        <h4>Ubicación en el mapa</h4>
      <p className="muted">{base.lat !== null && base.lng !== null ? 'Ubicación marcada.' : 'Todavía sin ubicación.'}</p>
      <button className="ghost" type="button" aria-expanded={showMap} onClick={() => setShowMap((v) => !v)}>
        <MapPin size={18} aria-hidden="true" />
        {showMap ? 'Ocultar el mapa' : base.lat !== null ? 'Ver o cambiar en el mapa' : 'Marcar en el mapa'}
      </button>
      {showMap && <BaseLocationEditor compact baseId={base.id} name={base.name} lat={base.lat} lng={base.lng} onSaved={onChange} />}
      </section>

      <section className="seal-field">
        <h4>Inductores de la base</h4>
        <p className="muted">Las personas que puso Inductores en esta base.</p>
        <AssignedPeople people={people} what="base" />
      </section>

      <section className="seal-field">
        <h4>Usuarios de la base</h4>
        <p className="muted">Las cuentas con las que se entra al celular de la base el día de la carrera (se crean en Usuarios).</p>
      {base.base_staff.length === 0 && <p className="muted">Sin usuarios de base asignados.</p>}
      <ul className="list">
        {base.base_staff.map((s) => {
          const p = staff.find((x) => x.id === s.user_id)
          return (
            <li key={s.user_id}>
              <span className="grow">{p ? p.full_name : 'Usuario'}</span>
              <button className="ghost icon-btn" disabled={busy} onClick={() => void removeStaff(s.user_id)} aria-label="Quitar usuario de base" title="Quitar usuario"><X size={18} /></button>
            </li>
          )
        })}
      </ul>
      <div className="row">
        <select className="grow" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Asignar usuario de base">
          <option value="">{available.length ? 'Asignar usuario…' : 'No hay usuarios de base libres'}</option>
          {available.map((p) => <option key={p.id} value={p.id}>{p.full_name} (@{p.username})</option>)}
        </select>
        <button disabled={busy || !pick} onClick={() => void addStaff()}>Asignar</button>
      </div>
      {available.length === 0 && <p className="muted">Crea las cuentas de base en <Link to="../usuarios">Usuarios</Link> (paso 9) y vuelve aquí a asignarlas.</p>}
      </section>

      {error && <p className="error base-error" role="alert">{error}</p>}
      <div className="seal-actions base-actions">
        <button disabled={busy || !name.trim()} onClick={() => void save()}>Guardar base</button>
        {saved && <span className="ok-text">Guardado.</span>}
        <button className="ghost danger" disabled={busy} onClick={remove}>
          <Trash2 size={18} aria-hidden="true" />
          Eliminar base
        </button>
      </div>
    </div>
    </SealCard>
  )
}
