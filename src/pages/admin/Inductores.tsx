import PageTitle from './PageTitle'
import { Copy, Feather, FileSpreadsheet, GraduationCap, HeartHandshake, Lock, KeyRound, Music, Pencil, RotateCcw, Search, Trash2, UserPlus, UserX } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import FilterBar, { type ChipGroup } from '../../components/FilterBar'
import InductorsBulk from '../../components/InductorsBulk'
import InfoBox from '../../components/InfoBox'
import NewInductorForm from '../../components/NewInductorForm'
import PersonEditor from '../../components/PersonEditor'
import { Audition } from '../../components/SongCell'
import { confirmDialog } from '../../lib/dialog'
import {
  careerId,
  careerOfPerson,
  filtersFromParams,
  hasFilters,
  inductionCounts,
  inductionsLabel,
  latestCareers,
  matchesSearch,
  NO_FILTERS,
  passesFilters,
  shortCareer,
  STATE_LABEL,
  type Filters,
  type IdentityPatch,
  type PersonState,
} from '../../lib/inductors'
import {
  newPassword,
  missingColumn,
  PERSON_COLUMNS,
  PERSON_COLUMNS_BASE,
  RECORD_COLUMNS,
  RECORD_COLUMNS_0024,
  RECORD_COLUMNS_BASE,
  type PassportPerson,
  type PassportRecordRow,
  type TermRow,
} from '../../lib/passports'
import { deletePhoto, uploadPhoto } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { GENERATIONS, generationsOf } from '../../lib/seals'
import { useCatalogVersion } from '../../lib/catalogStore'
import type { PassportSong } from '../../lib/songs'
import { deleteUser, renameUser, resetPassword } from '../../lib/usersApi'
import { errMsg, useAdmin } from './AdminContext'
import { CarreraComitesSection, type Rec } from './CarreraComites'
import { CarreraInductoresView, type Option } from './CarreraInductoresView'

export interface PersonRow {
  passport: PassportPerson
  record: PassportRecordRow | null // the record of the semester that is open (null: this person is not in it)
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const missingTable = (e: { code?: string; message?: string } | null) => Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /passports|terms|passport_records/.test(e.message ?? '')))

// ---------- presentational pieces (also used by the design preview) ----------

// The PERSON, in the global list (Administración global → Inductores): their profile (name, career, generation, nickname, song, photo), password,
// ancestor and delete. Their PARTICIPATION in one edition (role, culture, committees, group or base) is edited inside that carrera
// (`CarreraInductoresView`), so each place edits only what is its own.
export function PersonItem({
  person,
  busy,
  onIdentity,
  onPhoto,
  onReset,
  onDelete,
  onAncestor,
  onReactivate,
  onDisable,
  career,
  careers = [],
  usernames,
  startEditing = false,
}: {
  person: PersonRow
  busy: boolean
  onIdentity: (patch: IdentityPatch) => Promise<string | null> | void // the message of what went wrong, null when it was saved
  onPhoto: (file: File) => void
  onReset: () => void
  onDelete: () => void
  onAncestor?: () => void
  onReactivate?: () => void
  onDisable?: () => void
  career?: string | null // the career of the person (the one of their passport, or of their latest participation)
  careers?: string[] // the careers of the catalog, to choose one when editing
  usernames?: Set<string> // every @ in use, so editing one cannot repeat it
  startEditing?: boolean
}) {
  const { passport: p, record: r } = person
  const status = p.status ?? 'active'
  const locked = status !== 'active' // an ancestor or a disabled profile is not edited: it is reactivated first
  const [editing, setEditing] = useState(startEditing && !locked)
  const [editError, setEditError] = useState<string | null>(null)
  const generations = generationsOf(p.generation).map((g) => g.name).join(' / ') || (p.generation ? `${p.generation} (sin elegir)` : '')
  const shownCareer = career ?? r?.career ?? null

  async function save(patch: IdentityPatch) {
    setEditError(null)
    const message = await onIdentity(patch)
    if (message) setEditError(message)
    else setEditing(false)
  }

  return (
    <li className={`person${editing ? ' is-editing' : ''}${status !== 'active' ? ` is-${status}` : ''}`}>
      <Avatar name={p.full_name} photoPath={p.photo_path} size={46} />
      <span className="grow person-main">
        <strong>
          <span className="person-name">
            {p.full_name}
            {p.nickname && <span className="nick"> «{p.nickname}»</span>}
          </span>
          {status === 'ancestor' && <span className="badge ancestor"> Ancestro{p.disable_at ? ` · hasta ${new Date(p.disable_at).toLocaleDateString('es-CO')}` : ''}</span>}
          {status === 'disabled' && <span className="badge off"> Deshabilitado</span>}
        </strong>
        <small className="muted person-meta">
          <span className="mono">@{p.username}</span>
          {shownCareer && <span>{shownCareer}{p.second_career ? ` + ${p.second_career}` : ''}</span>}
          {generations && <span>{generations}</span>}
          {p.joined_term && <span>Ingresó {p.joined_term}</span>}
          {p.inductions != null && <span className="inductions-meta">{inductionsLabel(p.inductions)}</span>}
        </small>
        {p.song && (
          <span className="person-song">
            <Music size={14} aria-hidden="true" />
            <span className="grow"><strong>{p.song.title}</strong> <small className="muted">{p.song.artist}</small></span>
            <Audition song={p.song} />
          </span>
        )}
        {status === 'ancestor' && (
          <span className="farewell">
            <Feather size={15} aria-hidden="true" />
            <span>Gracias por todo lo que diste a la inducción, este perfil queda solo para visualizarse.</span>
          </span>
        )}
        {status === 'disabled' && (
          <span className="farewell off">
            <Lock size={14} aria-hidden="true" />
            <span>Perfil deshabilitado: solo se puede ver.</span>
          </span>
        )}
      </span>
      <span className="person-actions">
        {!locked && (
          <button type="button" className={`ghost${editing ? ' danger' : ''}`} disabled={busy} aria-expanded={editing} onClick={() => { setEditing(!editing); setEditError(null) }}>
            <Pencil size={16} aria-hidden="true" /> {editing ? 'Cerrar' : 'Editar perfil'}
          </button>
        )}
        {status === 'active' && onAncestor && (
          <button className="ghost icon-btn" disabled={busy} onClick={onAncestor} aria-label={`Marcar a ${p.full_name} como ancestro`} title="Ancestro">
            <GraduationCap size={18} />
          </button>
        )}
        {status !== 'active' && onReactivate && (
          <button className="ghost icon-btn" disabled={busy} onClick={onReactivate} aria-label={`Reactivar a ${p.full_name}`} title="Volver a activarlo">
            <RotateCcw size={18} />
          </button>
        )}
        {status === 'ancestor' && onDisable && (
          <button className="ghost danger icon-btn" disabled={busy} onClick={onDisable} aria-label={`Deshabilitar a ${p.full_name}`} title="Deshabilitar">
            <UserX size={18} />
          </button>
        )}
        <button className="ghost icon-btn" disabled={busy} onClick={onReset} aria-label={`Nueva contraseña de ${p.full_name}`} title="Nueva contraseña">
          <KeyRound size={18} />
        </button>
        <button className="ghost danger icon-btn" disabled={busy} onClick={onDelete} aria-label={`Eliminar a ${p.full_name}`} title="Eliminar el pasaporte">
          <Trash2 size={18} />
        </button>
      </span>
      {editing && !locked && (
        <div className="person-editor-slot">
          <PersonEditor person={p} career={shownCareer} careers={careers} usernames={usernames} busy={busy} error={editError} onSave={(patch) => void save(patch)} onPhoto={onPhoto} onClose={() => { setEditing(false); setEditError(null) }} />
        </div>
      )}
    </li>
  )
}

// The coordinator's list of inductors. Global (Administración global → Inductores): the ONLY place where people are registered, one by one or with
// an Excel, and where their profile is edited; inside a carrera (`fixedTermId`) it loads who takes part in that edition and `CarreraInductoresView`
// draws it.
export default function Inductores({ fixedTermId }: { fixedTermId?: string | null } = {}) {
  useCatalogVersion() // the committees and cultures are the ones the coordinator keeps
  const [termId, setTermId] = useState<string | null>(null)
  const [passports, setPassports] = useState<PassportPerson[]>([])
  const [records, setRecords] = useState<PassportRecordRow[]>([])
  const [teams, setTeams] = useState<{ id: string; name: string; photo_path: string | null; event: string }[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [bases, setBases] = useState<{ id: string; name: string; photo_path: string | null; event: string }[]>([])
  const [usernames, setUsernames] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [missingSql, setMissingSql] = useState(false)
  const [missing0024, setMissing0024] = useState(false) // committee, generation… need migration 0024
  const [missing0027, setMissing0027] = useState(false) // the extra committees need migration 0027
  const [missing0043, setMissing0043] = useState(false) // the career of each person needs migration 0043
  const [missing0045, setMissing0045] = useState(false) // the inductions a person already had and the automatic entry need migration 0045
  const [missing0047, setMissing0047] = useState(false) // the birthday needs migration 0047
  const [missing0044, setMissing0044] = useState(false) // the other career, the count of inductions and the disabled profiles need migration 0044
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [creds, setCreds] = useState<{ username: string; password: string; label: string } | null>(null)
  const [panel, setPanel] = useState<'new' | 'bulk' | null>(null)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [careerNames, setCareerNames] = useState<string[]>([])
  const [latest, setLatest] = useState<Map<string, string>>(new Map()) // person -> the career of their latest participation (before 0043 it is all there is)
  const isCarrera = Boolean(fixedTermId)
  const { event } = useAdmin()
  const [params, setParams] = useSearchParams()
  const focusId = isCarrera ? null : params.get('persona') // a link from another screen (the history of a committee) opens ONE person
  // a link from another screen (a group of careers, a generation, an insignia) opens the list with those filters already chosen
  useEffect(() => {
    if (isCarrera) return
    const from = filtersFromParams(params)
    if (!from) return
    setFilters(from)
    setSearch('')
    setParams((q) => { const next = new URLSearchParams(q); next.delete('carrera'); next.delete('generacion'); return next }, { replace: true })
  }, [params, isCarrera, setParams])

  const load = useCallback(async () => {
    if (!supabase) return
    const t = await supabase.from('terms').select('id, name, theme, is_current, created_at').order('created_at', { ascending: false })
    if (t.error) {
      setMissingSql(missingTable(t.error))
      if (!missingTable(t.error)) setError('No se pudo cargar la lista.')
      setLoading(false)
      return
    }
    setMissingSql(false)
    const list = (t.data ?? []) as TermRow[]
    // without a fixed one: the current semester, else the newest real one (a code like 2710; the test carrera's «PRUEBA» never)
    const current = fixedTermId && list.some((x) => x.id === fixedTermId) ? fixedTermId : termId && list.some((x) => x.id === termId) ? termId : (list.find((x) => x.is_current) ?? list.find((x) => /^\d{4}$/.test(x.name)) ?? list[0])?.id ?? null
    setTermId(current)
    const sb = supabase
    const read = (level: 0 | 1 | 2) =>
      Promise.all([
        sb.from('passports').select(level > 0 ? PERSON_COLUMNS : PERSON_COLUMNS_BASE).order('full_name'),
        current ? sb.from('passport_records').select(level === 2 ? RECORD_COLUMNS : level === 1 ? RECORD_COLUMNS_0024 : RECORD_COLUMNS_BASE).eq('term_id', current) : Promise.resolve({ data: [], error: null }),
      ])
    let [p, r] = await read(2)
    const no0027 = missingColumn(r.error) && !missingColumn(p.error)
    if (no0027) [p, r] = await read(1)
    const without = missingColumn(p.error) || missingColumn(r.error)
    if (without) [p, r] = await read(0)
    setMissing0027(no0027 && !without)
    setMissing0024(without)
    const [ev, pf] = await Promise.all([
      current ? supabase.from('events').select('id, name, teams(id, name, sort_order, photo_path), bases(id, name, sort_order, location_photo_path)').eq('term_id', current).order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      supabase.from('profiles').select('username'),
    ])
    if (p.error || r.error || ev.error) setError('No se pudo cargar la lista.')
    // the song (0042) and the career (0043) are read apart so the list opens before they are applied
    // the other career and the count of inductions (0044) are read apart as well, and so are the profiles disabled in this carrera
    type Extra = { song?: PassportSong | null; career?: string | null; second_career?: string | null }
    let extra = await supabase.from('passports').select('id, song, career, second_career')
    setMissing0044(Boolean(extra.error))
    if (extra.error) extra = (await supabase.from('passports').select('id, song, career')) as unknown as typeof extra
    setMissing0043(Boolean(extra.error))
    if (extra.error) extra = (await supabase.from('passports').select('id, song')) as unknown as typeof extra
    const extras = new Map(((extra.error ? [] : extra.data) ?? []).map((x) => [x.id as string, x as unknown as Extra]))
    const priors = await supabase.from('passports').select('id, prior_inductions')
    setMissing0045(Boolean(priors.error))
    const priorOfId = new Map(((priors.error ? [] : priors.data) ?? []).map((x) => [x.id as string, Number(x.prior_inductions) || 0]))
    const births = await supabase.from('passports').select('id, birth_date')
    setMissing0047(Boolean(births.error))
    const birthOfId = new Map(((births.error ? [] : births.data) ?? []).map((x) => [x.id as string, (x.birth_date as string | null) ?? null]))
    const [counted, flagged] = await Promise.all([
      supabase.from('passport_inductions').select('passport_id, inductions'),
      current ? supabase.from('passport_records').select('id, disabled').eq('term_id', current) : Promise.resolve({ data: [], error: null }),
    ])
    const counts = counted.error ? null : inductionCounts((counted.data ?? []) as { passport_id: string; inductions: number }[])
    const disabledIds = new Set(flagged.error ? [] : ((flagged.data ?? []) as { id: string; disabled: boolean }[]).filter((x) => x.disabled).map((x) => x.id))
    setPassports(((p.data ?? []) as unknown as PassportPerson[]).map((x) => ({ ...x, song: extras.get(x.id)?.song ?? null, career: extras.get(x.id)?.career ?? null, second_career: extras.get(x.id)?.second_career ?? null, prior_inductions: priors.error ? null : priorOfId.get(x.id) ?? 0, birth_date: births.error ? null : birthOfId.get(x.id) ?? null, inductions: counts ? (counts.get(x.id) ?? 0) : null })))
    setRecords(((r.data ?? []) as unknown as PassportRecordRow[]).map((x) => ({ ...x, disabled: disabledIds.has(x.id) })))
    type Ev = { id: string; name: string; teams: { id: string; name: string; sort_order: number; photo_path: string | null }[]; bases: { id: string; name: string; sort_order: number; location_photo_path: string | null }[] }
    const events = (ev.data ?? []) as unknown as Ev[]
    setTeams(events.flatMap((e) => [...e.teams].sort((a, b) => a.sort_order - b.sort_order).map((x) => ({ id: x.id, name: x.name, photo_path: x.photo_path, event: e.name }))))
    setBases(events.flatMap((e) => [...e.bases].sort((a, b) => a.sort_order - b.sort_order).map((x) => ({ id: x.id, name: x.name, photo_path: x.location_photo_path, event: e.name }))))
    const all = await supabase.from('passport_records').select('passport_id, career, created_at').order('created_at')
    setLatest(latestCareers((all.data ?? []) as { passport_id: string; career: string }[]))
    const cn = await supabase.from('careers').select('name').order('name')
    setCareerNames((cn.data ?? []).map((x) => x.name as string))
    setUsernames(new Set([...((p.data ?? []) as unknown as PassportPerson[]).map((x) => x.username), ...(pf.data ?? []).map((x) => x.username)]))
    setLoading(false)
  }, [termId, fixedTermId])

  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => Promise<void>): Promise<boolean> {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
      return true
    } catch (e) {
      setError(errMsg(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  // ---------- the list ----------
  const byPassport = useMemo(() => new Map(records.map((r) => [r.passport_id, r])), [records])
  const people: PersonRow[] = passports.map((p) => ({ passport: p, record: byPassport.get(p.id) ?? null }))
  const careerOf = (x: PersonRow) => (isCarrera ? x.record?.career ?? null : careerOfPerson(x.passport, latest.get(x.passport.id)))
  const stateOf = (x: PersonRow): PersonState => x.passport.status ?? 'active'

  function update(person: PersonRow, patch: Partial<PassportRecordRow>, failMessage = 'No se pudo guardar el cambio.') {
    if (!supabase || !person.record) return
    void run(async () => {
      const { error: err } = await supabase!.from('passport_records').update(patch).eq('id', person.record!.id)
      if (err) throw new Error(/tres personas|dos personas/.test(err.message) ? (/dos personas/.test(err.message) ? 'Falta aplicar la migración 0063: la base todavía deja solo dos personas por grupo.' : err.message) : /otro semestre/.test(err.message) ? err.message : missingColumn(err) ? 'Falta aplicar la migración 0024 (o la 0027 para los comités extra).' : failMessage)
    })
  }
  // ancestors and the like: a change of status
  function updateIdentity(person: PersonRow, patch: IdentityPatch) {
    if (!supabase) return
    void run(async () => {
      const { error: err } = await supabase!.from('passports').update(patch).eq('id', person.passport.id)
      if (err) throw new Error(missingColumn(err) ? 'Falta aplicar la migración 0024.' : 'No se pudo guardar el cambio.')
    })
  }
  // the profile edited in place: returns what went wrong so the editor can show it where the coordi is looking
  async function saveProfile(person: PersonRow, patch: IdentityPatch): Promise<string | null> {
    if (!supabase) return 'Supabase no está configurado.'
    if (Object.keys(patch).length === 0) return null
    setBusy(true)
    try {
      const { username, ...rest } = patch
      if (username) {
        try {
          await renameUser(person.passport.id, username) // the login follows the @: only the server can change both
        } catch (e) {
          return errMsg(e)
        }
      }
      if (Object.keys(rest).length === 0) {
        await load()
        return null
      }
      const { error: err } = await supabase.from('passports').update(rest).eq('id', person.passport.id)
      if (err) return /birth_date/i.test(err.message) ? 'Falta aplicar la migración 0047 (el cumpleaños).' : /prior_inductions/i.test(err.message) ? 'Falta aplicar la migración 0045 (las inducciones previas).' : /second_career/i.test(err.message) ? 'Falta aplicar la migración 0044 (la otra carrera).' : /career/i.test(err.message) ? 'Falta aplicar la migración 0043 (la carrera de cada persona).' : /song/i.test(err.message) && missingColumn(err) ? 'Falta aplicar la migración 0042 (la canción).' : /generaci/i.test(err.message) ? err.message : 'No se pudo guardar el cambio.'
      await load()
      return null
    } finally {
      setBusy(false)
    }
  }
  const onRole = (p: PersonRow, role: 'runner' | 'base') => update(p, { role, team_id: null, base_id: null })
  // disabled in THIS carrera: it does not count as one of their inductions and they are let go of their group or base
  const onToggleDisabled = (p: PersonRow) => update(p, { disabled: !p.record?.disabled }, 'No se pudo cambiar. ¿Ya aplicaste la migración 0044?')

  function onPhoto(p: PassportPerson, file: File) {
    if (!supabase) return
    void run(async () => {
      const path = await uploadPhoto('users', file)
      const { error: err } = await supabase!.from('passports').update({ photo_path: path }).eq('id', p.id)
      if (err) {
        await deletePhoto(path)
        throw new Error('No se pudo guardar la foto.')
      }
      await deletePhoto(p.photo_path)
    })
  }
  async function onReset(p: PassportPerson) {
    if (!(await confirmDialog({ title: `¿Cambiar la contraseña de ${p.full_name}?`, confirmLabel: 'Generar nueva', icon: 'question' }))) return
    const next = newPassword()
    void run(async () => {
      await resetPassword(p.id, next)
      setCreds({ username: p.username, password: next, label: `Nueva contraseña de ${p.full_name}` })
    })
  }
  async function onDelete(p: PassportPerson) {
    if (!(await confirmDialog({ title: `¿Retirar a ${p.full_name} de la inducción?`, message: 'Antes pídele que descargue su pasaporte en PDF, al retirarlo se borran su usuario, su foto y sus sellos de todos los semestres para liberar espacio. No se puede deshacer.', confirmLabel: 'Retirar', tone: 'danger', icon: 'trash' }))) return
    void run(async () => {
      await deleteUser(p.id)
      await deletePhoto(p.photo_path)
    })
  }

  // ---------- inside a carrera: every active inductor is in it ----------
  // Whoever was registered after the carrera was created gets in when its Inductores are opened (nobody is added or taken out by hand: who does
  // not take part is disabled). One who could not get in (no career, or a career with no subtheme here) is named in the summary.
  const leftOut = passports.filter((x) => !byPassport.has(x.id) && (x.status ?? 'active') === 'active').map((x) => x.nickname?.trim() || x.full_name)
  const enrolled = useRef(false)
  const canEnroll = isCarrera && !loading && !missing0045 && Boolean(event) && !event?.is_test && ['disabled', 'enabled', 'started'].includes(event?.phase ?? '') && leftOut.length > 0
  useEffect(() => {
    if (!canEnroll || enrolled.current || !supabase || !event) return
    enrolled.current = true
    void run(async () => {
      const { data, error: err } = await supabase!.rpc('enroll_active_inductors', { p_event: event.id })
      if (err) throw new Error(/enroll_active_inductors|function/i.test(err.message) ? 'Falta aplicar la migración 0045.' : err.message || 'No se pudo sumar a los inductores.')
      const added = Number(data) || 0
      if (added > 0) setNotice(`${plural(added, 'inductor entró', 'inductores entraron')} a esta carrera.`)
    })
  }, [canEnroll]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- ancestors: they left the induction; their profile stays for a while and then it is disabled ----------
  async function onAncestor(p: PassportPerson) {
    const until = new Date()
    until.setMonth(until.getMonth() + 6)
    if (!(await confirmDialog({ title: `¿${p.full_name} es ahora ancestro?`, message: `Ahora ${p.nickname?.trim() || p.full_name.split(' ')[0]} pasará a ser ancestro, su perfil sigue activo hasta el ${until.toLocaleDateString('es-CO')} y después queda deshabilitado.`, confirmLabel: 'Marcar ancestro', icon: 'question' }))) return
    updateIdentity({ passport: p, record: null }, { status: 'ancestor', ancestor_at: new Date().toISOString(), disable_at: until.toISOString() })
  }
  const onReactivate = (p: PassportPerson) => updateIdentity({ passport: p, record: null }, { status: 'active', ancestor_at: null, disable_at: null })
  async function onDisableNow(p: PassportPerson) {
    if (!(await confirmDialog({ title: `¿Deshabilitar a ${p.full_name}?`, message: 'Su perfil deja de abrir el pasaporte ahora mismo, puedes reactivarlo después.', confirmLabel: 'Deshabilitar', tone: 'danger', icon: 'warning' }))) return
    updateIdentity({ passport: p, record: null }, { status: 'disabled', disable_at: new Date().toISOString() })
  }

  // the groups and bases of the carreras of this semester (a name repeated in two carreras says which one it is)
  const teamOptions: Option[] = teams.map((t) => ({ id: t.id, photo_path: t.photo_path, name: `${t.name}${teams.some((o) => o.name === t.name && o.id !== t.id) ? ` · ${t.event}` : ''}` }))
  const baseOptions: Option[] = bases.map((b) => ({ id: b.id, name: b.name, photo_path: b.photo_path }))

  // the global list: everybody; filters add up inside a group and narrow down between groups
  const scope = people
  const focused = focusId ? (people.find((x) => x.passport.id === focusId) ?? null) : null
  const shown = focusId ? scope.filter((x) => x.passport.id === focusId) : scope.filter((x) => passesFilters(filters, { state: stateOf(x), career: careerOf(x), generation: x.passport.generation }) && matchesSearch(x.passport, careerOf(x), search))
  const count = (test: (x: PersonRow) => boolean) => scope.filter(test).length
  // (a career that a link chose is offered even when nobody has it, so it shows as a chip that can be removed)
  // the careers are told apart by what they ARE (`careerId`): «Ingeniería de Sistemas» of an old passport and «Sistemas» of the catalog are one option
  const careerNameOf = new Map<string, string>()
  for (const c of [...scope.map(careerOf), ...careerNames]) if (c && !careerNameOf.has(careerId(c))) careerNameOf.set(careerId(c), shortCareer(c))
  const careersHere = [...new Set([...scope.map((x) => careerId(careerOf(x))).filter(Boolean), ...filters.careers.map(careerId)])].sort((a, b) => (careerNameOf.get(a) ?? a).localeCompare(careerNameOf.get(b) ?? b, 'es'))
  const groups: ChipGroup[] = [
    { id: 'career', label: 'Carrera', options: careersHere.map((c) => ({ value: c, label: careerNameOf.get(c) ?? c, count: count((p) => careerId(careerOf(p)) === c) })), selected: filters.careers.map(careerId), onChange: (careersSel) => setFilters({ ...filters, careers: careersSel }) },
    // every generation of the catalog is offered (also the ones nobody has yet, like Textiles, which has no semester), newest first
    { id: 'generation', label: 'Generación', options: [...GENERATIONS].reverse().map((g) => ({ value: g.key, label: g.name, count: count((p) => generationsOf(p.passport.generation).some((x) => x.key === g.key)) })), selected: filters.generations, onChange: (generationsSel: string[]) => setFilters({ ...filters, generations: generationsSel }) },
    { id: 'state', label: 'Estado', options: (['active', 'ancestor', 'disabled'] as PersonState[]).map((s) => ({ value: s, label: STATE_LABEL[s], count: count((p) => stateOf(p) === s) })).filter((o) => o.count > 0), selected: filters.states, onChange: (states: string[]) => setFilters({ ...filters, states: states as PersonState[] }) },
  ]

  if (missingSql) {
    return (
      <>
        <h1>Inductores</h1>
        <section className="card">
          <h2>Falta aplicar la migración 0023</h2>
          <p>Los pasaportes personales necesitan unas tablas nuevas. Pega <span className="mono">supabase/migrations/0023_passports.sql</span> en el SQL Editor de Supabase, ejecútalo completo y recarga esta pantalla.</p>
        </section>
      </>
    )
  }

  const notices = (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="ok-box" role="status">{notice}</p>}
      {missing0027 && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0027_more_committees.sql</span> para que una persona esté en más de un comité.</p>}
      {missing0024 && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0024_passport_identity.sql</span> para guardar el comité, la generación y el ingreso.</p>}
      {missing0047 && !isCarrera && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0047_cumpleanos_del_pasaporte.sql</span> para guardar el cumpleaños y armar con él el código del pasaporte.</p>}
      {missing0045 && !missing0043 && !missing0044 && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0045_inducciones_previas_y_entrada_automatica.sql</span> para fijar las inducciones que ya lleva cada inductor y para que los inductores activos entren solos a cada carrera nueva.</p>}
      {missing0044 && !missing0043 && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0044_inducciones_y_doble_programa.sql</span> para guardar la otra carrera, contar las inducciones y deshabilitar a alguien en una carrera.</p>}
      {missing0043 && !isCarrera && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0043_carrera_de_la_persona.sql</span> para guardar la carrera de cada inductor.</p>}
    </>
  )

  // inside a carrera: who takes part in THIS edition and what they do in it
  if (isCarrera) {
    return (
      <CarreraInductoresView
        eventName={event?.name ?? 'esta carrera'}
        people={people.filter((x) => x.record && stateOf(x) === 'active')}
        teams={teamOptions}
        bases={baseOptions}
        leftOut={leftOut}
        busy={busy}
        loading={loading}
        notices={notices}
        after={<CarreraComitesSection records={people.filter((x) => x.record && !x.record.disabled && stateOf(x) === 'active').map((x): Rec => ({ id: x.record!.id, passport_id: x.passport.id, role: x.record!.role, committee: x.record!.committee ?? null, committee_lead: x.record!.committee_lead ?? false, extra_committees: x.record!.extra_committees ?? [], extra_leads: x.record!.extra_leads ?? [], disabled: false, passports: { full_name: x.passport.full_name, username: x.passport.username, nickname: x.passport.nickname, photo_path: x.passport.photo_path } }))} />}
        onRole={onRole}
        onLink={(x, id) => update(x, x.record?.role === 'base' ? { base_id: id } : { team_id: id })}
        onCommittees={(x, patch) => update(x, patch)}
        onToggleDisabled={onToggleDisabled}
      />
    )
  }

  return (
    <>
      <PageTitle>Inductores</PageTitle>
      <InfoBox icon={<HeartHandshake size={24} aria-hidden="true" />} title="¿Qué es un inductor?" footer="Amar y servir">
        <p>Ser inductor es abrirle la puerta a alguien que llega con ilusión y con susto, y hacer que se sienta en casa desde el primer día.</p>
        <p>No se trata de saber más, sino de acompañar: escuchar, orientar, esperar a quien se queda atrás y celebrar con quien llega.</p>
        <p>Es devolver, sirviendo, lo que alguna vez nos dieron a nosotros.</p>
      </InfoBox>
      {notices}

      {creds && (
        <section className="card creds">
          <h2>{creds.label}</h2>
          <p>Usuario: <strong>{creds.username}</strong></p>
          <p>Contraseña: <strong className="mono">{creds.password}</strong></p>
          <div className="row">
            <button onClick={() => void navigator.clipboard?.writeText(`Usuario: ${creds.username}\nContraseña: ${creds.password}`)}>
              <Copy size={18} aria-hidden="true" />
              Copiar
            </button>
            <button className="btn-danger" onClick={() => setCreds(null)}>Cerrar</button>
          </div>
        </section>
      )}

      <div className="inductor-actions" role="group" aria-label="Agregar inductores">
        <button type="button" className={`action-tab${panel === 'new' ? ' on' : ''}`} aria-expanded={panel === 'new'} onClick={() => setPanel(panel === 'new' ? null : 'new')}>
          <UserPlus size={20} aria-hidden="true" />
          <span><strong>Registrar inductor/a nuevo</strong></span>
        </button>
        <button type="button" className={`action-tab${panel === 'bulk' ? ' on' : ''}`} aria-expanded={panel === 'bulk'} onClick={() => setPanel(panel === 'bulk' ? null : 'bulk')}>
          <FileSpreadsheet size={20} aria-hidden="true" />
          <span><strong>Carga masiva con Excel</strong></span>
        </button>
      </div>

      {panel === 'new' && (
        <section className="card panel-card">
          <h2>Registrar inductor/a nuevo</h2>
          <NewInductorForm careers={careerNames} people={passports} usernames={usernames} busy={busy} run={async (action) => { await run(action) }} onError={setError} onCreated={setCreds} />
        </section>
      )}

      {panel === 'bulk' && (
        <section className="card panel-card">
          <h2>Carga masiva con Excel</h2>
          <InductorsBulk careers={careerNames} people={passports} usernames={usernames} onDone={load} />
        </section>
      )}

      <section className="card people-card">
        <div className="people-head">
          <h2 className="grow">Todos los inductores</h2>
          <span className="badge">{hasFilters(filters) || search.trim() ? `${shown.length} de ${scope.length}` : plural(scope.length, 'inductor', 'inductores')}</span>
        </div>
        {focusId && (
          <p className="focus-note" role="status">
            {focused ? <>Mostrando a <strong>{focused.passport.nickname?.trim() || focused.passport.full_name}</strong></> : loading ? 'Buscando a la persona…' : 'No se encontró a esa persona.'}
            <button type="button" className="ghost" onClick={() => setParams((q) => { const next = new URLSearchParams(q); next.delete('persona'); return next }, { replace: true })}>Ver todos los inductores</button>
          </p>
        )}
        <FilterBar groups={groups} onClear={() => setFilters(NO_FILTERS)}>
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar inductor, carrera o @" aria-label="Buscar" autoComplete="off" />
          </label>
        </FilterBar>
        {loading ? (
          <p className="loading">Cargando…</p>
        ) : shown.length === 0 ? (
          <p className="muted empty-note">{scope.length === 0 ? 'Todavía no hay inductores: registra el primero arriba.' : 'Nadie coincide con la búsqueda y los filtros.'}</p>
        ) : (
          <ul className="list people">
            {shown.map((x) => (
              <PersonItem
                key={x.passport.id}
                person={x}
                usernames={usernames}
                career={careerOf(x)}
                careers={careerNames}
                busy={busy}
                onIdentity={(patch) => saveProfile(x, patch)}
                onPhoto={(file) => onPhoto(x.passport, file)}
                onReset={() => void onReset(x.passport)}
                onDelete={() => void onDelete(x.passport)}
                onAncestor={() => void onAncestor(x.passport)}
                onReactivate={() => onReactivate(x.passport)}
                onDisable={() => void onDisableNow(x.passport)}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
