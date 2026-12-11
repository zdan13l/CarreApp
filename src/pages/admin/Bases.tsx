import PageTitle from './PageTitle'
import BaseSealPicker, { MissingSealsNotice, sealStanding, type PickerBase } from '../../components/BaseSealPicker'
import Avatar from '../../components/Avatar'
import ChoicePicker from '../../components/ChoicePicker'
import SealModal from '../../components/SealModal'
import SectionSeals from '../../components/SectionSeals'
import type { SealKind } from '../../lib/eventSeals'
import { usesMythology } from '../../lib/eventSealStore'
import { ArrowRight, Camera, CircleAlert, CircleCheck, FileText, ImageOff, MapPin, MessageCircleQuestion, Pencil, Plus, Smartphone, Trash2, UserRound, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import AssignedPeople from '../../components/AssignedPeople'
import { EMPTY_PEOPLE, loadAssignedPeople, type AssignedPerson, type PeopleByPlace } from '../../lib/assignedPeople'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import BaseLocationEditor from '../../components/BaseLocationEditor'
import InfoBox from '../../components/InfoBox'
import PhotoField from '../../components/PhotoField'
import Stamp from '../../components/Stamp'
import { airportCode } from '../../lib/flight'
import { deletePhoto, photoUrl, uploadPhoto } from '../../lib/storage'
import { poolOf, registerSealRoster } from '../../lib/seals'
import { loadBaseSeals, loadCustomSeals } from '../../lib/customSeals'
import { supabase } from '../../lib/supabase'
import { infoOf, MAX_QUESTIONS, MIN_QUESTIONS, type BaseRow, type Profile } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'
import { workshopLink } from '../../lib/sealElements'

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
      seals={sealKeys ? { eventId: event.id, bases: pickerBases, loaded: standing.loaded } : null}
      notice={sealKeys && <MissingSealsNotice eventId={event.id} poolSize={pool.length} generic={standing.generic} unused={standing.unused} />}
      busy={busy}
      error={error}
      onAdd={addBase}
      onChange={load}
    >
      {!sealKeys && <SectionSeals event={event} kinds={SEAL_KINDS} title="Sellos de las bases" />}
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

/** The seals of the carrera, as the cards need them to choose one (0060). */
export interface CardSeals {
  eventId: string
  bases: PickerBase[]
  loaded: number // seals loaded for the carrera in the workshop
}

// The bases of a carrera, drawn from its data: the summary on top (counts and what is missing), the seal notice, a card per base (the photo of
// the place, what is done and what is missing, the seal it prints; it is edited in a window with tabs) and the new one last.
export function BasesView({ eventName, bases, staff, people, sealed, seals, notice, busy, error, onAdd, onChange, children }: {
  eventName: string
  bases: BaseRow[]
  staff: Profile[]
  people?: Map<string, AssignedPerson[]> // who Inductores put in each base
  sealed: number | null // bases with a seal of their own; null before migration 0060
  seals?: CardSeals | null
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
        <p>Cada base tiene su foto del lugar, la información que se da, al menos {MIN_QUESTIONS} preguntas con su respuesta, su ubicación en el mapa y un inductor que la atiende y califica. Su sello en el pasaporte se elige en su tarjeta, entre los sellos de la carrera.</p>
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
          {seals && (
            <Link className="fix-link base-seals-link" to={workshopLink('base', seals.eventId)}>
              {seals.loaded} {seals.loaded === 1 ? 'sello cargado' : 'sellos cargados'} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          )}
        </header>
        <ul className="base-grid">
          {bases.map((b) => (
            <BaseCard key={b.id} base={b} staff={staff} taken={taken} people={people?.get(b.id)} seals={seals} onChange={onChange} />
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
    <li className="card base-card base-new">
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

type Tab = 'lugar' | 'preguntas' | 'mapa' | 'equipo'

const CHECKS: { tab: Tab; short: string; icon: typeof Camera }[] = [
  { tab: 'lugar', short: 'Foto', icon: Camera },
  { tab: 'lugar', short: 'Información', icon: FileText },
  { tab: 'preguntas', short: 'Preguntas', icon: MessageCircleQuestion },
  { tab: 'mapa', short: 'Mapa', icon: MapPin },
  { tab: 'equipo', short: 'Usuario', icon: Smartphone },
]

type Pair = { question: string; answer: string }
const written = (list: Pair[]) => JSON.stringify(list.map((q) => [q.question.trim(), q.answer.trim()]).filter(([q]) => q))

export function BaseCard({
  base,
  staff,
  taken,
  people = [],
  seals,
  onChange,
}: {
  base: BaseRow
  staff: Profile[]
  taken: Set<string>
  people?: AssignedPerson[]
  seals?: CardSeals | null
  onChange: () => Promise<void>
}) {
  const savedQuestions = [...base.base_questions].sort((x, y) => x.position - y.position).map((q) => ({ question: q.question, answer: q.answer ?? '' }))
  const initialQuestions = () => [...savedQuestions, ...Array.from({ length: Math.max(0, MIN_QUESTIONS - savedQuestions.length) }, () => ({ question: '', answer: '' }))]
  const [name, setName] = useState(base.name)
  const [info, setInfo] = useState(infoOf(base.base_details) ?? '')
  const [questions, setQuestions] = useState<Pair[]>(initialQuestions)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState<Tab | null>(null) // the window is open on this tab (the map only mounts on its own)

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

  const addStaff = (userId: string) =>
    run(async () => {
      if (!userId) return
      const { error: err } = await sb.from('base_staff').insert({ base_id: base.id, user_id: userId })
      if (err) throw new Error(err.message.includes('ya está asignado') ? 'Ese inductor ya está asignado a otra base.' : 'No se pudo asignar el inductor.')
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

  // closing the window with something written and not saved asks first, and then forgets it
  const dirty = name.trim() !== base.name || info.trim() !== (infoOf(base.base_details) ?? '').trim() || written(questions) !== written(savedQuestions)
  const close = async () => {
    if (dirty && !(await confirmDialog({ title: '¿Cerrar sin guardar?', message: 'Se pierden los cambios del nombre, la información y las preguntas.', confirmLabel: 'Cerrar sin guardar', tone: 'danger' }))) return
    setName(base.name)
    setInfo(infoOf(base.base_details) ?? '')
    setQuestions(initialQuestions())
    setSaved(false)
    setError(null)
    setTab(null)
  }

  const available = staff.filter((p) => !taken.has(p.id))
  // what is done and what is missing, at a glance (the card is closed)
  const checks = baseChecks(base)
  const missing = checks.filter((c) => !c.ok)
  const blocks = missing.some((c) => c.blocking)
  const note = missing.length === 0 ? 'Lista: no le falta nada' : `Le falta: ${missing.map((c) => c.label.replace(/ \d.*$/, '').toLowerCase()).join(', ')}`
  const code = airportCode(base.name)
  const accent = missing.length === 0 ? 'var(--ok)' : blocks ? 'var(--danger)' : 'var(--warn)'
  const photo = photoUrl(base.location_photo_path)
  const pickBase = seals?.bases.find((b) => b.id === base.id)
  const answers = questions.filter((q) => q.question.trim() && q.answer.trim()).length
  const photoInput = (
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
  )

  return (
    <li className="card base-card" style={{ '--accent': accent } as CSSProperties}>
      <header className="base-head">
        <span className="base-code" aria-label={`Destino ${code}`}>{code}</span>
        <h3>{base.name}</h3>
        {missing.length === 0 ? <CircleCheck size={20} aria-hidden="true" /> : <CircleAlert size={20} aria-hidden="true" />}
      </header>

      <div className="base-shot">
        {photo ? <img src={photo} alt={`Dónde queda ${base.name}`} /> : <span className="base-shot-empty"><ImageOff size={26} aria-hidden="true" /> Sin foto del lugar</span>}
        <label className={`btn-like base-shot-pick${busy ? ' disabled' : ''}`}>
          <Camera size={16} aria-hidden="true" /> {busy ? 'Subiendo…' : photo ? 'Cambiar foto' : 'Subir foto'}
          {photoInput}
        </label>
      </div>

      <ul className="base-checks">
        {checks.map((c, i) => {
          const { tab: to, short, icon: Icon } = CHECKS[i]
          const count = short === 'Preguntas' ? c.label.replace('Preguntas ', '') : null
          return (
            <li key={short}>
              <button type="button" className={`ghost base-check ${c.ok ? 'is-ok' : c.blocking ? 'is-bad' : 'is-warn'}`} aria-label={`${c.label}: ${c.ok ? 'listo' : 'falta'}. Abrir`} title={c.label} onClick={() => setTab(to)}>
                <Icon size={15} aria-hidden="true" />
                {short}
                {count && <b>{count}</b>}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="base-note">{note}</p>

      {seals && pickBase ? (
        <BaseSealPicker eventId={seals.eventId} base={pickBase} bases={seals.bases} onChange={onChange} />
      ) : (
        <div className="base-seal static">
          <Stamp seed={base.id} name={base.name} photoPath={base.location_photo_path} round={0} state="stamped" size={44} straight />
          <span>Su sello en el pasaporte</span>
        </div>
      )}
      {people.length > 0 && <small className="base-people"><UserRound size={13} aria-hidden="true" /> {people.map((p) => p.alias).join(', ')}</small>}
      {error && !tab && <p className="error" role="alert">{error}</p>}

      <button type="button" className="ghost base-edit" aria-haspopup="dialog" onClick={() => setTab('lugar')}><Pencil size={16} aria-hidden="true" /> Editar base</button>

      {tab && (
        <SealModal eyebrow={`Destino ${code}`} title={base.name} subtitle={note} accent={accent} closeLabel="Cerrar" onClose={() => void close()}>
          <div className="base-editor">
            <div className="base-tabs" role="tablist" aria-label="Qué editar de la base">
              {([['lugar', 'El lugar', FileText], ['preguntas', 'Preguntas', MessageCircleQuestion], ['mapa', 'Mapa', MapPin], ['equipo', 'Equipo', UserRound]] as const).map(([key, title, Icon]) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} className={`ghost base-tab${tab === key ? ' on' : ''}`} onClick={() => setTab(key)}>
                  <Icon size={18} aria-hidden="true" /> {title}
                </button>
              ))}
            </div>

            {tab === 'lugar' && (
              <div className="base-panel base-place" role="tabpanel">
                <PhotoField path={base.location_photo_path} label={`Dónde queda ${base.name}`} busy={busy} onPick={(f) => void changePhoto(f)} />
                <div className="form">
                  <label>
                    Nombre
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
                  </label>
                  <label>
                    Información que se da en la base
                    <textarea value={info} onChange={(e) => setInfo(e.target.value)} rows={8} maxLength={1500} />
                  </label>
                </div>
              </div>
            )}

            {tab === 'preguntas' && (
              <div className="base-panel" role="tabpanel">
                <div className="base-progress">
                  <strong>{Math.min(answers, MIN_QUESTIONS)} de {MIN_QUESTIONS} con respuesta</strong>
                  <span className="base-dots" aria-hidden="true">{Array.from({ length: MIN_QUESTIONS }, (_, i) => <i key={i} className={i < answers ? 'on' : ''} />)}</span>
                  <small className="muted">
                    {answers >= MIN_QUESTIONS
                      ? `Ya alcanza para habilitar la carrera (puedes tener hasta ${MAX_QUESTIONS}).`
                      : `${MIN_QUESTIONS - answers === 1 ? 'Falta 1 pregunta' : `Faltan ${MIN_QUESTIONS - answers} preguntas`} con su respuesta para poder habilitar la carrera.`}
                  </small>
                </div>
                <ol className="question-list">
                  {questions.map((q, i) => (
                    <li key={i} className={`question-pair${q.question.trim() && q.answer.trim() ? ' done' : ''}`}>
                      <b aria-hidden="true">{i + 1}</b>
                      <div>
                        <input
                          value={q.question}
                          placeholder={`Pregunta ${i + 1}`}
                          maxLength={300}
                          aria-label={`Pregunta ${i + 1}`}
                          onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))}
                        />
                        <input
                          className="answer"
                          value={q.answer}
                          placeholder="Respuesta"
                          maxLength={600}
                          aria-label={`Respuesta a la pregunta ${i + 1}`}
                          onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
                {questions.length < MAX_QUESTIONS && (
                  <button className="ghost question-add" type="button" onClick={() => setQuestions([...questions, { question: '', answer: '' }])}>
                    <Plus size={17} aria-hidden="true" /> Agregar una pregunta
                  </button>
                )}
              </div>
            )}

            {tab === 'mapa' && (
              <div className="base-panel" role="tabpanel">
                <section className="seal-field">
                  <h4>Ubicación en el mapa</h4>
                  <p className="muted">{base.lat !== null && base.lng !== null ? 'Ubicación marcada: toca el mapa si hay que moverla.' : 'Todavía sin ubicación: toca el mapa donde queda la base.'}</p>
                  <BaseLocationEditor compact baseId={base.id} name={base.name} lat={base.lat} lng={base.lng} onSaved={onChange} />
                </section>
              </div>
            )}

            {tab === 'equipo' && (
              <div className="base-panel base-team" role="tabpanel">
                <section className="seal-field">
                  <h4>Inductores de la base</h4>
                  <p className="muted">Las personas que puso Inductores en esta base.</p>
                  <AssignedPeople people={people} what="base" />
                </section>
                <section className="seal-field">
                  <h4>Usuarios de la base</h4>
                  <p className="muted">Las cuentas con las que se entra al celular de la base el día de la carrera (se crean en Usuarios).</p>
                  {base.base_staff.length === 0 ? (
                    <p className="muted">Sin usuarios de base asignados.</p>
                  ) : (
                    <ul className="base-accounts">
                      {base.base_staff.map((s) => {
                        const p = staff.find((x) => x.id === s.user_id)
                        return (
                          <li key={s.user_id}>
                            <Avatar name={p?.full_name ?? 'Usuario'} size={34} />
                            <span><strong>{p ? p.full_name : 'Usuario'}</strong>{p && <small className="muted">@{p.username}</small>}</span>
                            <button className="ghost icon-btn" disabled={busy} onClick={() => void removeStaff(s.user_id)} aria-label="Quitar usuario de base" title="Quitar usuario"><X size={18} /></button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  <ChoicePicker
                    label="Asignar usuario"
                    eyebrow="Usuario de la base"
                    title={base.name}
                    value=""
                    empty={available.length ? 'Elige la cuenta' : 'No hay usuarios de base libres'}
                    disabled={busy || available.length === 0}
                    choices={available.map((p) => ({ id: p.id, name: p.full_name, note: `@${p.username}`, art: <Avatar name={p.full_name} size={34} /> }))}
                    onPick={(id) => void addStaff(id)}
                  />
                  {available.length === 0 && <p className="muted">Crea las cuentas de base en <Link to="../usuarios">Usuarios</Link> (paso 9) y vuelve aquí a asignarlas.</p>}
                </section>
              </div>
            )}

            {error && <p className="error base-error" role="alert">{error}</p>}
            <div className="seal-actions base-actions">
              <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={() => void remove()}>
                <Trash2 size={18} aria-hidden="true" /> Eliminar base
              </button>
              {saved && !dirty && <span className="ok-text" role="status">Guardado.</span>}
              <button type="button" className="seal-save" disabled={busy || !name.trim()} onClick={() => void save()}>Guardar base</button>
            </div>
          </div>
        </SealModal>
      )}
    </li>
  )
}
