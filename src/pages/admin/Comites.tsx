import { Crown, Eye, EyeOff, Network, Pencil, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import ColorPick from '../../components/ColorPick'
import CommitteeLogo from '../../components/CommitteeLogo'
import InfoBox from '../../components/InfoBox'
import EditButtons from '../../components/EditButtons'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, committeeColour, committeeKeyFor, hasFileLogo, plainName, type Committee } from '../../lib/committees'
import { confirmDialog } from '../../lib/dialog'
import { eventOfTerm } from '../../lib/eventSealStore'
import { supabase } from '../../lib/supabase'
import { errMsg } from './AdminContext'
import PageTitle from './PageTitle'

/** The address that opens ONE person in the global Inductores. */
export const inductorLink = (id: string): string => `/admin/inductores?persona=${encodeURIComponent(id)}`

/** The name a person goes by in the history: their nickname (the one the others know them by), or their first name when they have none. */
export const nicknameOf = (fullName: string | null | undefined, nickname: string | null | undefined): string => nickname?.trim() || fullName?.trim().split(/\s+/)[0] || '—'

/** One induction in the history of a committee: its theme, who coordinated it and who belonged to it (by nickname). */
export interface CommitteeInduction {
  termId: string
  term: string // 2710
  theme: string // Mitologías
  eventId: string | null
  coordis: HistoryPerson[]
  members: HistoryPerson[]
}
/** A person in the history: the nickname that is shown and the id that opens them in Inductores. */
export interface HistoryPerson {
  id: string
  name: string
}

// The committees of the induction, kept by hand: rename them, add one, take one out of the offer or delete it. They are GLOBAL: the same six every
// induction, but each carrera gives them its own seal (made in the workshop, never here) in the theme of that induction. A committee that already
// has people in their passports cannot be deleted (its history stays), only taken out of the offer.
// Which committees take part in each carrera and who coordinates them is chosen inside the carrera (Inductores: who coordinates; Coordis y comités: only shows it).
export default function Comites() {
  useCatalogVersion()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [people, setPeople] = useState<Record<string, number>>({})
  const [history, setHistory] = useState<Record<string, CommitteeInduction[]>>({})

  const load = useCallback(async () => {
    if (!supabase) return
    await loadCatalog() // also loads the seals of every carrera
    const [r, ps, tm, th] = await Promise.all([
      supabase.from('passport_records').select('term_id, passport_id, committee, committee_lead, extra_committees, extra_leads'),
      supabase.from('passports').select('id, full_name, nickname'),
      supabase.from('terms').select('id, name'),
      supabase.from('themes').select('name, term_id').not('term_id', 'is', null),
    ])
    type Rec = { term_id: string; passport_id: string; committee: string | null; committee_lead: boolean; extra_committees: string[] | null; extra_leads: string[] | null }
    const records = (r.error ? [] : (r.data ?? [])) as Rec[]
    const names = new Map(((ps.error ? [] : (ps.data ?? [])) as { id: string; full_name: string; nickname: string | null }[]).map((x) => [x.id, nicknameOf(x.full_name, x.nickname)]))
    const terms = new Map(((tm.error ? [] : (tm.data ?? [])) as { id: string; name: string }[]).map((x) => [x.id, x.name]))
    const themes = new Map(((th.error ? [] : (th.data ?? [])) as { name: string; term_id: string }[]).map((x) => [x.term_id, x.name]))
    // who has each committee: the whole history, not a total (a person can change committee from one induction to the next)
    const who = new Map<string, Set<string>>()
    const by: Record<string, Map<string, CommitteeInduction>> = {}
    const add = (key: string, rec: Rec, lead: boolean) => {
      who.set(key, (who.get(key) ?? new Set()).add(rec.passport_id))
      const map = (by[key] ??= new Map())
      const row = map.get(rec.term_id) ?? { termId: rec.term_id, term: terms.get(rec.term_id) ?? '—', theme: themes.get(rec.term_id) ?? '', eventId: eventOfTerm(rec.term_id), coordis: [], members: [] }
      const person = { id: rec.passport_id, name: names.get(rec.passport_id) ?? '—' }
      ;(lead ? row.coordis : row.members).push(person)
      map.set(rec.term_id, row)
    }
    for (const rec of records) {
      if (rec.committee) add(rec.committee, rec, Boolean(rec.committee_lead))
      for (const key of rec.extra_committees ?? []) add(key, rec, (rec.extra_leads ?? []).includes(key))
    }
    setPeople(Object.fromEntries([...who].map(([k, v]) => [k, v.size])))
    setHistory(Object.fromEntries(Object.entries(by).map(([k, m]) => [k, [...m.values()].sort((x, y) => y.term.localeCompare(x.term))])))
  }, [])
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

  return (
    <ComitesView
      committees={allCommittees()}
      people={people}
      history={history}
      busy={busy}
      error={error}
      onAdd={(name, phrase, color) => {
        if (!supabase) return
        if (plainName(name).length < 3) return setError('El nombre necesita al menos 3 letras.')
        if (allCommittees().some((c) => plainName(c.name) === plainName(name))) return setError('Ya existe un comité con ese nombre.')
        const key = committeeKeyFor(name, allCommittees().map((c) => c.key))
        if (!key) return setError('No se pudo armar la clave de ese comité: prueba con otro nombre.')
        void run(async () => {
          const { error: err } = await supabase!.from('committees').insert({ key, name, tagline: phrase || null, general_phrase: phrase || null, ink: 1, color, sort_order: allCommittees().length + 1 })
          if (err) throw new Error(/color/.test(err.message) ? 'Falta aplicar la migración 0052 (el color de los comités) en Supabase.' : 'No se pudo crear el comité.')
        })
      }}
      onSave={(c, name, phrase, description, color) =>
        supabase && void run(async () => {
          const colour = color ? { color } : {} // only a changed colour is sent (null = unchanged): the column exists from 0052
          const { error: err } = await supabase!.from('committees').update({ name, general_phrase: phrase || null, description: description || null, ...colour }).eq('key', c.key)
          if (err) throw new Error('No se pudo guardar el comité.')
        })
      }
      onToggle={async (c) => {
        if (!supabase) return
        const enabling = c.active === false
        const ok = await confirmDialog(
          enabling
            ? { title: `¿Habilitar el comité de ${c.name}?`, message: 'Vuelve a ofrecerse al registrar inductores y al armar una carrera.', confirmLabel: 'Habilitar', icon: 'check' }
            : { title: `¿Deshabilitar el comité de ${c.name}?`, message: 'Deja de ofrecerse al registrar inductores y al armar una carrera, los pasaportes que ya tienen el comité lo conservan.', confirmLabel: 'Deshabilitar', tone: 'danger', icon: 'warning' },
        )
        if (!ok) return
        void run(async () => {
          const { error: err } = await supabase!.from('committees').update({ active: c.active === false }).eq('key', c.key)
          if (err) throw new Error('No se pudo cambiar el comité.')
        })
      }}
      onDelete={async (c) => {
        if (!supabase) return
        if (!(await confirmDialog({ title: `¿Eliminar el comité de ${c.name}?`, message: 'Sale del catálogo y de las carreras donde participaba, borrando toda su información. No se puede deshacer.', confirmLabel: 'Eliminar comité', tone: 'danger', icon: 'trash' }))) return
        void run(async () => {
          const { error: err } = await supabase!.from('committees').delete().eq('key', c.key)
          if (err) throw new Error(/pasaportes/.test(err.message) ? `El comité ${c.name} tiene personas en sus pasaportes: no se elimina, solo se puede quitar de la oferta.` : 'No se pudo eliminar el comité.')
        })
      }}
    />
  )
}

const committeeAccent = (c: Committee): CSSProperties => ({ ['--accent' as string]: committeeColour(c.key, c.ink, c.color) })

interface ViewProps {
  committees: Committee[]
  people: Record<string, number>
  history: Record<string, CommitteeInduction[]>
  busy: boolean
  error: string | null
  onAdd: (name: string, tagline: string, color: string) => void
  onSave: (c: Committee, name: string, phrase: string, description: string, color: string | null) => void // color: the new one, or null when it did not change
  onToggle: (c: Committee) => void
  onDelete: (c: Committee) => void
}

export function ComitesView({ committees, people, history, busy, error, onAdd, onSave, onToggle, onDelete }: ViewProps) {
  const [newName, setNewName] = useState('')
  const [newPhrase, setNewPhrase] = useState('')
  const [newColor, setNewColor] = useState<string | null>(null) // no colour by default: the coordi picks it
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim() || !newColor) return
    onAdd(newName.trim(), newPhrase.trim(), newColor)
    setNewName('')
    setNewPhrase('')
    setNewColor(null)
  }
  return (
    <>
      <PageTitle>Comités</PageTitle>
      <InfoBox icon={<Network size={24} aria-hidden="true" />} title="¿Qué es un comité?">
        <p>Un comité es un equipo de inductores que se encarga de una parte de la inducción, con su misión, su logo y su color.</p>
        <p>En cada inducción, cada inductor puede pertenecer a uno o a más comités. Cada comité tiene sus coordinadores, que llevan el logo dorado; el resto lo lleva en el color del comité.</p>
        <p>Aquí se ve quiénes estuvieron en cada inducción.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <form className="card catalog-add committee-add" onSubmit={submit}>
        <input value={newName} maxLength={30} onChange={(e) => setNewName(e.target.value)} placeholder="Un comité nuevo" aria-label="Nombre del comité nuevo" disabled={busy} />
        <input value={newPhrase} maxLength={80} onChange={(e) => setNewPhrase(e.target.value)} placeholder="Su frase" aria-label="Frase del comité nuevo" disabled={busy} />
        <ColorPick value={newColor} onChange={setNewColor} disabled={busy} label="Color del comité nuevo" />
        <button disabled={busy || !newName.trim() || !newColor} title={newColor ? undefined : 'Elige primero el color del comité'}><Plus size={18} aria-hidden="true" /> Agregar comité</button>
        {newName.trim() && !newColor && <small className="muted add-hint" role="status">Elige el color del comité para poder agregarlo.</small>}
      </form>

      <div className="committee-grid">
        {committees.map((c) => (
          <CommitteeCard key={c.key} c={c} people={people[c.key] ?? 0} history={history[c.key] ?? []} busy={busy} onSave={onSave} onToggle={onToggle} onDelete={onDelete} />
        ))}
      </div>
    </>
  )
}

/** The colour a committee with a logo has in the current theme (the variable of index.css), as #rrggbb, to start the colour chooser from it. */
const themeColour = (key: string): string | null => {
  if (typeof document === 'undefined') return null
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--committee-${key}`).trim()
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : null
}

function CommitteeCard({ c, people, history, busy, onSave, onToggle, onDelete }: { c: Committee; people: number; history: CommitteeInduction[]; busy: boolean } & Pick<ViewProps, 'onSave' | 'onToggle' | 'onDelete'>) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(c.name)
  const [phrase, setPhrase] = useState(c.phrase)
  const [description, setDescription] = useState(c.description)
  const current = c.color ?? (hasFileLogo(c.key) ? themeColour(c.key) : null) // the six with a logo start from the colour of their logo
  const [color, setColor] = useState<string | null>(current)
  const off = c.active === false
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() && (name.trim() !== c.name || phrase.trim() !== c.phrase || description.trim() !== c.description || color !== current)) onSave(c, name.trim(), phrase.trim(), description.trim(), color !== current ? color : null)
    setEditing(false)
  }
  const cancel = () => {
    setEditing(false)
    setName(c.name)
    setPhrase(c.phrase)
    setDescription(c.description)
    setColor(current)
  }
  return (
    <section className={`card committee-card${off ? ' off' : ''}`} style={committeeAccent(c)}>
      <header className="committee-head">
        <span className="committee-seal-slot"><CommitteeLogo committee={c.key} size={64} label={`Logo del comité ${c.name}`} /></span>
        {editing ? (
          <form className="row-edit committee-edit-form grow" onSubmit={submit}>
            <input value={name} maxLength={30} autoFocus onChange={(e) => setName(e.target.value)} aria-label={`Nombre del comité ${c.name}`} />
            <input value={phrase} maxLength={80} onChange={(e) => setPhrase(e.target.value)} placeholder="Su frase general" aria-label={`Frase general del comité ${c.name}`} />
            <textarea value={description} maxLength={600} rows={4} onChange={(e) => setDescription(e.target.value)} placeholder="Qué es el comité, en pocas líneas" aria-label={`Descripción del comité ${c.name}`} />
            <ColorPick value={color} onChange={setColor} disabled={busy} label={`Color del comité ${c.name}`} />
            <EditButtons busy={busy} disabled={!name.trim()} save="Guardar" cancel="Cancelar" onCancel={cancel} />
          </form>
        ) : (
          <>
            <div className="committee-title grow">
              <h2>{c.name}</h2>
              <small className="muted">{c.phrase || 'Frase general pendiente'}</small>
              <span className="committee-badges">
                <span className={`badge${off ? ' warn-tone' : ' ok'}`}>{off ? 'Deshabilitado' : 'Habilitado'}</span>
              </span>
            </div>
            <span className="row-actions">
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => setEditing(true)} aria-label={`Editar el comité ${c.name}`} title="Editar"><Pencil size={18} /></button>
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => onToggle(c)} aria-label={off ? `Habilitar el comité ${c.name}` : `Deshabilitar el comité ${c.name}`} title={off ? 'Habilitar' : 'Deshabilitar'}>{off ? <Eye size={18} /> : <EyeOff size={18} />}</button>
              <button type="button" className="ghost danger icon-btn" disabled={busy || people > 0} onClick={() => onDelete(c)} aria-label={`Eliminar el comité ${c.name}`} title={people > 0 ? 'Ha tenido personas en sus pasaportes: solo se puede deshabilitar' : 'Eliminar'}><Trash2 size={18} /></button>
            </span>
          </>
        )}
      </header>

      {!editing && c.description && <p className="committee-description">{c.description}</p>}

      <details className="committee-history">
        <summary>
          <span>Historial por inducción</span>
          <span className="badge">{history.length === 0 ? 'Sin inducciones' : history.length}</span>
        </summary>
        {history.length === 0 ? (
          <p className="muted">Todavía nadie ha estado en este comité.</p>
        ) : (
          <ul className="history-list">
            {history.map((h) => (
              <li key={h.termId}>
                <div className="induction-head">
                  <strong className="induction-year">{h.term}</strong>
                  {h.theme && <span className="induction-theme">{h.theme}</span>}
                  <span className="induction-count">{h.coordis.length + h.members.length} {h.coordis.length + h.members.length === 1 ? 'persona' : 'personas'}</span>
                </div>
                <ul className="history-people" aria-label={`Quiénes estuvieron en ${h.term}`}>
                  {h.coordis.length === 0 && <li><span className="person-chip none"><span className="person-chip-name">Sin coordi</span></span></li>}
                  {h.coordis.map((p, i) => <li key={`c${i}`}><Link to={inductorLink(p.id)} className="person-chip lead" title={`Coordi · ver a ${p.name} en Inductores`}><Crown size={12} aria-hidden="true" /><span className="person-chip-name">{p.name}</span><span className="sr-only"> (coordi)</span></Link></li>)}
                  {h.members.map((p, i) => <li key={`m${i}`}><Link to={inductorLink(p.id)} className="person-chip" title={`Ver a ${p.name} en Inductores`}><span className="person-chip-name">{p.name}</span></Link></li>)}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  )
}
