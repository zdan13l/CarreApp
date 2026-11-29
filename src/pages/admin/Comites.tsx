import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import CommitteeSeal from '../../components/CommitteeSeal'
import EditButtons from '../../components/EditButtons'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { allCommittees, type Committee } from '../../lib/committees'
import { confirmDialog } from '../../lib/dialog'
import { sealOverride } from '../../lib/eventSealStore'
import { supabase } from '../../lib/supabase'
import { errMsg } from './AdminContext'
import PageTitle from './PageTitle'

const slug = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20)
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** One carrera where a committee takes part: its code and whether it made its own seal for the committee in the workshop. */
export interface CommitteeVersion {
  eventId: string
  code: string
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
  const [versions, setVersions] = useState<Record<string, CommitteeVersion[]>>({})

  const load = useCallback(async () => {
    if (!supabase) return
    await loadCatalog() // also loads the seals of every carrera
    const [r, ec, ev] = await Promise.all([
      supabase.from('passport_records').select('passport_id, committee, extra_committees'),
      supabase.from('event_committees').select('event_id, committee_key'),
      supabase.from('events').select('id, code, is_test, created_at').order('created_at'),
    ])
    const who = new Map<string, Set<string>>()
    for (const x of (r.error ? [] : (r.data ?? [])) as { passport_id: string; committee: string | null; extra_committees: string[] | null }[]) {
      for (const key of [x.committee, ...(x.extra_committees ?? [])]) if (key) who.set(key, (who.get(key) ?? new Set()).add(x.passport_id))
    }
    setPeople(Object.fromEntries([...who].map(([k, v]) => [k, v.size])))
    const events = new Map(((ev.error ? [] : (ev.data ?? [])) as { id: string; code: string | null; is_test: boolean }[]).map((e) => [e.id, e]))
    const by: Record<string, CommitteeVersion[]> = {}
    for (const x of (ec.error ? [] : (ec.data ?? [])) as { event_id: string; committee_key: string }[]) {
      const e = events.get(x.event_id)
      if (e && !e.is_test) (by[x.committee_key] ??= []).push({ eventId: e.id, code: e.code ?? '—' })
    }
    setVersions(by)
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
      versions={versions}
      busy={busy}
      error={error}
      onAdd={(name, tagline, ink) => {
        const key = slug(name)
        if (!supabase) return
        if (key.length < 3) return setError('El nombre necesita al menos 3 letras.')
        if (allCommittees().some((c) => c.key === key)) return setError('Ya existe un comité con ese nombre.')
        void run(async () => {
          const { error: err } = await supabase!.from('committees').insert({ key, name, tagline: tagline || null, ink, sort_order: allCommittees().length + 1 })
          if (err) throw new Error('No se pudo crear el comité.')
        })
      }}
      onSave={(c, name, tagline) =>
        supabase && void run(async () => {
          const { error: err } = await supabase!.from('committees').update({ name, tagline: tagline || null }).eq('key', c.key)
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
  versions: Record<string, CommitteeVersion[]>
  busy: boolean
  error: string | null
  onAdd: (name: string, tagline: string, ink: number) => void
  onSave: (c: Committee, name: string, tagline: string) => void
  onToggle: (c: Committee) => void
  onDelete: (c: Committee) => void
}

export function ComitesView({ committees, people, versions, busy, error, onAdd, onSave, onToggle, onDelete }: ViewProps) {
  const [newName, setNewName] = useState('')
  const [newTagline, setNewTagline] = useState('')
  const [newInk, setNewInk] = useState(1)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    onAdd(newName.trim(), newTagline.trim(), newInk)
    setNewName('')
    setNewTagline('')
  }
  return (
    <>
      <PageTitle>Comités</PageTitle>
      {error && <p className="error" role="alert">{error}</p>}

      <form className="card catalog-add committee-add" onSubmit={submit}>
        <input value={newName} maxLength={30} onChange={(e) => setNewName(e.target.value)} placeholder="Un comité nuevo" aria-label="Nombre del comité nuevo" disabled={busy} />
        <input value={newTagline} maxLength={60} onChange={(e) => setNewTagline(e.target.value)} placeholder="Su frase" aria-label="Frase del comité nuevo" disabled={busy} />
        <span className="ink-picker" role="radiogroup" aria-label="Color">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={newInk === n} aria-label={`Tinta ${n}`} title={`Tinta ${n}`} className={`ink-dot${newInk === n ? ' on' : ''}`} style={accent(n)} onClick={() => setNewInk(n)} />
          ))}
        </span>
        <button disabled={busy || !newName.trim()}><Plus size={18} aria-hidden="true" /> Agregar comité</button>
      </form>

      <div className="committee-grid">
        {committees.map((c) => (
          <CommitteeCard key={c.key} c={c} people={people[c.key] ?? 0} versions={versions[c.key] ?? []} busy={busy} onSave={onSave} onToggle={onToggle} onDelete={onDelete} />
        ))}
      </div>
    </>
  )
}

function CommitteeCard({ c, people, versions, busy, onSave, onToggle, onDelete }: { c: Committee; people: number; versions: CommitteeVersion[]; busy: boolean } & Pick<ViewProps, 'onSave' | 'onToggle' | 'onDelete'>) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(c.name)
  const [tagline, setTagline] = useState(c.tagline)
  const off = c.active === false
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() && (name.trim() !== c.name || tagline.trim() !== c.tagline)) onSave(c, name.trim(), tagline.trim())
    setEditing(false)
  }
  return (
    <section className={`card committee-card${off ? ' off' : ''}`} style={accent(c.ink)}>
      <header className="committee-head">
        <span className="committee-seal-slot"><CommitteeSeal committee={c.key} size={68} label={`Sello general del comité ${c.name}`} /></span>
        {editing ? (
          <form className="row-edit committee-edit-form grow" onSubmit={submit}>
            <input value={name} maxLength={30} autoFocus onChange={(e) => setName(e.target.value)} aria-label={`Nombre del comité ${c.name}`} />
            <input value={tagline} maxLength={60} onChange={(e) => setTagline(e.target.value)} placeholder="Su frase" aria-label={`Frase del comité ${c.name}`} />
            <EditButtons busy={busy} disabled={!name.trim()} save="Guardar" cancel="Cancelar" onCancel={() => { setEditing(false); setName(c.name); setTagline(c.tagline) }} />
          </form>
        ) : (
          <>
            <div className="committee-title grow">
              <h2>{c.name}</h2>
              {c.tagline && <small className="muted">{c.tagline}</small>}
              <span className="committee-badges">
                <span className={`badge${off ? ' warn-tone' : ' ok'}`}>{off ? 'Fuera de la oferta' : 'Se ofrece'}</span>
                <span className="badge">{people === 0 ? 'Sin personas' : plural(people, 'persona', 'personas')}</span>
              </span>
            </div>
            <span className="row-actions">
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => setEditing(true)} aria-label={`Editar el comité ${c.name}`} title="Editar"><Pencil size={18} /></button>
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => onToggle(c)} aria-label={off ? `Volver a ofrecer ${c.name}` : `Quitar ${c.name} de la oferta`} title={off ? 'Volver a ofrecer' : 'Quitar de la oferta'}>{off ? <Eye size={18} /> : <EyeOff size={18} />}</button>
              <button type="button" className="ghost danger icon-btn" disabled={busy || people > 0} onClick={() => onDelete(c)} aria-label={`Eliminar el comité ${c.name}`} title={people > 0 ? 'Tiene personas en sus pasaportes: solo se puede quitar de la oferta' : 'Eliminar'}><Trash2 size={18} /></button>
            </span>
          </>
        )}
      </header>

      <div className="committee-versions">
        <span className="versions-label">Sello por inducción</span>
        {versions.length === 0 ? (
          <small className="muted">Todavía no participa en ninguna carrera.</small>
        ) : (
          <ul>
            {versions.map((v) => {
              const own = Boolean(sealOverride(v.eventId, 'committee', c.key))
              return (
                <li key={v.eventId} className={own ? undefined : 'general'} title={own ? `Sello propio de la carrera ${v.code}` : `La carrera ${v.code} todavía usa el sello general`}>
                  <CommitteeSeal committee={c.key} eventId={v.eventId} size={44} label={`Sello de ${c.name} en la carrera ${v.code}`} />
                  <small>{v.code}</small>
                </li>
              )
            })}
          </ul>
        )}
        <Link className="versions-link" to={`/admin/sellos?kind=committee`}>Hacer o cambiar estos sellos</Link>
      </div>
    </section>
  )
}
