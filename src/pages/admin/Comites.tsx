import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import CommitteeSeal from '../../components/CommitteeSeal'
import CommitteeSymbol from '../../components/CommitteeSymbol'
import EditButtons from '../../components/EditButtons'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, type Committee } from '../../lib/committees'
import { confirmDialog } from '../../lib/dialog'
import { eventOfTerm } from '../../lib/eventSealStore'
import { supabase } from '../../lib/supabase'
import { errMsg } from './AdminContext'
import PageTitle from './PageTitle'

const slug = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20)

/** One induction in the history of a committee: its seal of that induction, its theme, who coordinated it and who belonged to it. */
export interface CommitteeInduction {
  termId: string
  term: string // 2710
  theme: string // Mitologías
  eventId: string | null
  coordis: string[]
  members: string[]
}

// The committees of the induction, kept by hand: rename them, add one, take one out of the offer or delete it. They are GLOBAL: the same six every
// induction, but each carrera gives them its own seal (made in the workshop, never here) in the theme of that induction. A committee that already
// has people in their passports cannot be deleted (its history stays), only taken out of the offer.
// Which committees take part in each carrera and who coordinates them is chosen inside the carrera (Coordi y comités).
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
      supabase.from('passports').select('id, full_name'),
      supabase.from('terms').select('id, name'),
      supabase.from('themes').select('name, term_id').not('term_id', 'is', null),
    ])
    type Rec = { term_id: string; passport_id: string; committee: string | null; committee_lead: boolean; extra_committees: string[] | null; extra_leads: string[] | null }
    const records = (r.error ? [] : (r.data ?? [])) as Rec[]
    const names = new Map(((ps.error ? [] : (ps.data ?? [])) as { id: string; full_name: string }[]).map((x) => [x.id, x.full_name]))
    const terms = new Map(((tm.error ? [] : (tm.data ?? [])) as { id: string; name: string }[]).map((x) => [x.id, x.name]))
    const themes = new Map(((th.error ? [] : (th.data ?? [])) as { name: string; term_id: string }[]).map((x) => [x.term_id, x.name]))
    // who has each committee: the whole history, not a total (a person can change committee from one induction to the next)
    const who = new Map<string, Set<string>>()
    const by: Record<string, Map<string, CommitteeInduction>> = {}
    const add = (key: string, rec: Rec, lead: boolean) => {
      who.set(key, (who.get(key) ?? new Set()).add(rec.passport_id))
      const map = (by[key] ??= new Map())
      const row = map.get(rec.term_id) ?? { termId: rec.term_id, term: terms.get(rec.term_id) ?? '—', theme: themes.get(rec.term_id) ?? '', eventId: eventOfTerm(rec.term_id), coordis: [], members: [] }
      const name = names.get(rec.passport_id) ?? '—'
      ;(lead ? row.coordis : row.members).push(name)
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
      onAdd={(name, phrase, ink) => {
        const key = slug(name)
        if (!supabase) return
        if (key.length < 3) return setError('El nombre necesita al menos 3 letras.')
        if (allCommittees().some((c) => c.key === key)) return setError('Ya existe un comité con ese nombre.')
        void run(async () => {
          const { error: err } = await supabase!.from('committees').insert({ key, name, tagline: phrase || null, general_phrase: phrase || null, ink, sort_order: allCommittees().length + 1 })
          if (err) throw new Error('No se pudo crear el comité.')
        })
      }}
      onSave={(c, name, phrase, description) =>
        supabase && void run(async () => {
          const { error: err } = await supabase!.from('committees').update({ name, general_phrase: phrase || null, description: description || null }).eq('key', c.key)
          if (err) throw new Error('No se pudo guardar el comité.')
        })
      }
      onToggle={async (c) => {
        if (!supabase) return
        if (c.active !== false && !(await confirmDialog({ title: `¿Quitar el comité ${c.name} de la oferta?`, message: 'Deja de ofrecerse al registrar inductores y al armar una carrera. Los pasaportes que ya lo tienen lo conservan.', confirmLabel: 'Quitar de la oferta', tone: 'danger', icon: 'warning' }))) return
        void run(async () => {
          const { error: err } = await supabase!.from('committees').update({ active: c.active === false }).eq('key', c.key)
          if (err) throw new Error('No se pudo cambiar el comité.')
        })
      }}
      onDelete={async (c) => {
        if (!supabase) return
        if (!(await confirmDialog({ title: `¿Eliminar el comité ${c.name}?`, message: 'Sale del catálogo, de las carreras donde participaba y se borran sus sellos y sus palabras por inducción. No se puede deshacer.', confirmLabel: 'Eliminar comité', tone: 'danger', icon: 'trash' }))) return
        void run(async () => {
          const { error: err } = await supabase!.from('committees').delete().eq('key', c.key)
          if (err) throw new Error(/pasaportes/.test(err.message) ? `El comité ${c.name} tiene personas en sus pasaportes: no se elimina, solo se puede quitar de la oferta.` : 'No se pudo eliminar el comité.')
        })
      }}
    />
  )
}

const accent = (ink: number): CSSProperties => ({ ['--accent' as string]: `var(--ink-${ink})` })

interface ViewProps {
  committees: Committee[]
  people: Record<string, number>
  history: Record<string, CommitteeInduction[]>
  busy: boolean
  error: string | null
  onAdd: (name: string, tagline: string, ink: number) => void
  onSave: (c: Committee, name: string, phrase: string, description: string) => void
  onToggle: (c: Committee) => void
  onDelete: (c: Committee) => void
}

export function ComitesView({ committees, people, history, busy, error, onAdd, onSave, onToggle, onDelete }: ViewProps) {
  const [newName, setNewName] = useState('')
  const [newPhrase, setNewPhrase] = useState('')
  const [newInk, setNewInk] = useState(1)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    onAdd(newName.trim(), newPhrase.trim(), newInk)
    setNewName('')
    setNewPhrase('')
  }
  return (
    <>
      <PageTitle>Comités</PageTitle>
      {error && <p className="error" role="alert">{error}</p>}

      <form className="card catalog-add committee-add" onSubmit={submit}>
        <input value={newName} maxLength={30} onChange={(e) => setNewName(e.target.value)} placeholder="Un comité nuevo" aria-label="Nombre del comité nuevo" disabled={busy} />
        <input value={newPhrase} maxLength={80} onChange={(e) => setNewPhrase(e.target.value)} placeholder="Su frase" aria-label="Frase del comité nuevo" disabled={busy} />
        <span className="ink-picker" role="radiogroup" aria-label="Color">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={newInk === n} aria-label={`Tinta ${n}`} title={`Tinta ${n}`} className={`ink-dot${newInk === n ? ' on' : ''}`} style={accent(n)} onClick={() => setNewInk(n)} />
          ))}
        </span>
        <button disabled={busy || !newName.trim()}><Plus size={18} aria-hidden="true" /> Agregar comité</button>
      </form>

      <div className="committee-grid">
        {committees.map((c) => (
          <CommitteeCard key={c.key} c={c} people={people[c.key] ?? 0} history={history[c.key] ?? []} busy={busy} onSave={onSave} onToggle={onToggle} onDelete={onDelete} />
        ))}
      </div>
    </>
  )
}

function CommitteeCard({ c, people, history, busy, onSave, onToggle, onDelete }: { c: Committee; people: number; history: CommitteeInduction[]; busy: boolean } & Pick<ViewProps, 'onSave' | 'onToggle' | 'onDelete'>) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(c.name)
  const [phrase, setPhrase] = useState(c.phrase)
  const [description, setDescription] = useState(c.description)
  const off = c.active === false
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() && (name.trim() !== c.name || phrase.trim() !== c.phrase || description.trim() !== c.description)) onSave(c, name.trim(), phrase.trim(), description.trim())
    setEditing(false)
  }
  const cancel = () => {
    setEditing(false)
    setName(c.name)
    setPhrase(c.phrase)
    setDescription(c.description)
  }
  return (
    <section className={`card committee-card${off ? ' off' : ''}`} style={accent(c.ink)}>
      <header className="committee-head">
        <span className="committee-seal-slot"><CommitteeSymbol committee={c.key} size={64} label={`Símbolo general del comité ${c.name}`} /></span>
        {editing ? (
          <form className="row-edit committee-edit-form grow" onSubmit={submit}>
            <input value={name} maxLength={30} autoFocus onChange={(e) => setName(e.target.value)} aria-label={`Nombre del comité ${c.name}`} />
            <input value={phrase} maxLength={80} onChange={(e) => setPhrase(e.target.value)} placeholder="Su frase general" aria-label={`Frase general del comité ${c.name}`} />
            <textarea value={description} maxLength={600} rows={4} onChange={(e) => setDescription(e.target.value)} placeholder="Qué es el comité, en pocas líneas" aria-label={`Descripción del comité ${c.name}`} />
            <EditButtons busy={busy} disabled={!name.trim()} save="Guardar" cancel="Cancelar" onCancel={cancel} />
          </form>
        ) : (
          <>
            <div className="committee-title grow">
              <h2>{c.name}</h2>
              <small className="muted">{c.phrase || 'Frase general pendiente'}</small>
              <span className="committee-badges">
                <span className={`badge${off ? ' warn-tone' : ' ok'}`}>{off ? 'Fuera de la oferta' : 'Se ofrece'}</span>
              </span>
            </div>
            <span className="row-actions">
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => setEditing(true)} aria-label={`Editar el comité ${c.name}`} title="Editar"><Pencil size={18} /></button>
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => onToggle(c)} aria-label={off ? `Volver a ofrecer ${c.name}` : `Quitar ${c.name} de la oferta`} title={off ? 'Volver a ofrecer' : 'Quitar de la oferta'}>{off ? <Eye size={18} /> : <EyeOff size={18} />}</button>
              <button type="button" className="ghost danger icon-btn" disabled={busy || people > 0} onClick={() => onDelete(c)} aria-label={`Eliminar el comité ${c.name}`} title={people > 0 ? 'Ha tenido personas en sus pasaportes: solo se puede quitar de la oferta' : 'Eliminar'}><Trash2 size={18} /></button>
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
                <span className="history-seal"><CommitteeSeal committee={c.key} eventId={h.eventId} size={52} label={`Sello de ${c.name} en la inducción ${h.term}`} /></span>
                <div className="history-body">
                  <strong>{h.term}{h.theme ? ` · ${h.theme}` : ''}</strong>
                  <p><span className="history-tag gold">Coordi</span>{h.coordis.length ? h.coordis.join(', ') : 'Sin coordi'}</p>
                  <p><span className="history-tag">Miembros · {h.members.length}</span>{h.members.length ? h.members.join(', ') : 'Sin miembros'}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link className="versions-link" to="/admin/sellos?kind=committee">Hacer o cambiar los sellos por inducción</Link>
      </details>
    </section>
  )
}
