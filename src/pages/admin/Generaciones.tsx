import { Baby, Pencil, Plus, Stamp, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import EditButtons from '../../components/EditButtons'
import GenerationSeals from '../../components/GenerationSeal'
import InfoBox from '../../components/InfoBox'
import { loadCatalog } from '../../lib/catalog'
import { useCatalogVersion } from '../../lib/catalogStore'
import { confirmDialog } from '../../lib/dialog'
import { inductorsFilterLink } from '../../lib/inductors'
import { workshopLink } from '../../lib/sealElements'
import { generationKeyOf, type GenerationRow } from '../../lib/seals'
import { deletePhoto } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { errMsg } from './AdminContext'
import { inductorLink, nicknameOf, type HistoryPerson } from './Comites'
import PageTitle from './PageTitle'

type Row = GenerationRow

const COLUMNS = 'key, name, term, sort_order, kind, ink, source_file, shape, color, image_path'
// a person keeps their generations joined by « / » and they are read by splitting on these signs: a name with one would split the generation of everybody in it (0057)
const SEPARATORS = /[/,+]/
const NO_SEPARATORS = 'El nombre no puede llevar «/», «,» ni «+».'

// GLOBAL: the generations (Champiñones, Peluches, Barbies, Minichips, Textiles…) are permanent and belong to ALL the inducciones. Here they are
// listed as cards (like the committees), given their semester, added and removed, and each one shows its members by nickname, every one a link that
// opens them in Inductores. Their SEALS are made in the workshop (Sellos), which is the only place that creates seals; a person is placed in a
// generation by CHOOSING it in Inductores, never by writing it.
export default function Generaciones() {
  useCatalogVersion()
  const [rows, setRows] = useState<Row[]>([])
  const [members, setMembers] = useState<Record<string, HistoryPerson[]>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    const [g, p] = await Promise.all([supabase.from('generations').select(COLUMNS).order('sort_order').order('name'), supabase.from('passports').select('id, full_name, nickname, generation')])
    if (g.error) return setMissing(true)
    setMissing(false)
    setRows((g.data ?? []) as Row[])
    // who is in each generation: a person with two generations («Barbies / Peluches») is in both
    const by: Record<string, HistoryPerson[]> = {}
    for (const r of (p.error ? [] : (p.data ?? [])) as { id: string; full_name: string; nickname: string | null; generation: string | null }[]) {
      const keys = new Set(String(r.generation ?? '').split(/[/,+]/).map(generationKeyOf).filter(Boolean))
      for (const k of keys) (by[k] ??= []).push({ id: r.id, name: nicknameOf(r.full_name, r.nickname) })
    }
    for (const list of Object.values(by)) list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    setMembers(by)
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  async function refresh() {
    await load()
    await loadCatalog() // the passports and the screens read the seals from the catalog
  }
  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await refresh()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <GeneracionesView
      rows={rows}
      members={members}
      busy={busy}
      error={error}
      missing={missing}
      onAdd={(name, term) => {
        const key = generationKeyOf(name)
        if (!supabase) return
        if (SEPARATORS.test(name)) return setError(NO_SEPARATORS)
        if (key.length < 3 || key.length > 20 || name.length > 30) return setError('El nombre necesita entre 3 y 20 letras.')
        if (term && !/^\d{4}$/.test(term)) return setError('El semestre son 4 números, por ejemplo 2810.')
        void run(async () => {
          const { error: err } = await supabase!.from('generations').insert({ key, name, term: term || null, sort_order: (rows[rows.length - 1]?.sort_order ?? 0) + 1 })
          if (err) throw new Error(/duplicate|unique/i.test(err.message) ? 'Ya existe una generación con ese nombre.' : 'No se pudo crear la generación.')
        })
      }}
      onSave={(r, name, term) => {
        if (!supabase) return
        const key = generationKeyOf(name)
        if (SEPARATORS.test(name)) return setError(NO_SEPARATORS)
        if (key.length < 3 || key.length > 20 || name.length > 30) return setError('El nombre necesita entre 3 y 20 letras.')
        if (term && !/^\d{4}$/.test(term)) return setError('El semestre son 4 números, por ejemplo 2810.')
        void run(async () => {
          if (name !== r.name) {
            // the name changes in the catalog and in everybody who belongs to the generation, in one step (migration 0054)
            const { error: err } = await supabase!.rpc('rename_generation', { p_key: r.key, p_name: name })
            if (err) throw new Error(/Ya existe/.test(err.message) ? 'Ya existe una generación con ese nombre.' : /no puede llevar/.test(err.message) ? NO_SEPARATORS : /entre 3 y 20/.test(err.message) ? 'El nombre necesita entre 3 y 20 letras.' : /rename_generation|schema cache/i.test(err.message) ? 'Falta aplicar la migración 0054 (cambiar el nombre de una generación) en Supabase.' : 'No se pudo cambiar el nombre.')
          }
          if (term !== (r.term ?? '')) {
            const { error: err } = await supabase!.from('generations').update({ term: term || null }).eq('key', key)
            if (err) throw new Error('No se pudo guardar el semestre.')
          }
        })
      }}
      onRemove={async (r) => {
        if (!supabase) return
        if (!(await confirmDialog({ title: `¿Eliminar la generación ${r.name}?`, message: 'Nadie pertenece a ella. Se borra también su sello editado. No se puede deshacer.', confirmLabel: 'Eliminar generación', tone: 'danger', icon: 'trash' }))) return
        void run(async () => {
          const { error: err } = await supabase!.from('generations').delete().eq('key', r.key)
          if (err) throw new Error(/hay personas/.test(err.message) ? 'Hay personas en esta generación: cámbialas antes de eliminarla.' : 'No se pudo eliminar la generación.')
          await deletePhoto(r.image_path)
        })
      }}
    />
  )
}

/** From the oldest generation to the newest by the semester they entered (2510, 2610, 2630, 2710…); the ones with no semester go last. */
export const byYear = (a: Row, b: Row): number => {
  if (a.term && b.term && a.term !== b.term) return Number(a.term) - Number(b.term)
  if (Boolean(a.term) !== Boolean(b.term)) return a.term ? -1 : 1
  return a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'es')
}

/** The colour of a generation: the one of its edited seal, else the ink of the seal the app brings. */
const generationAccent = (r: Row): CSSProperties => ({ ['--accent' as string]: r.color ?? (r.ink >= 1 && r.ink <= 5 ? `var(--ink-${r.ink})` : 'var(--gold)') })

interface ViewProps {
  rows: Row[]
  members: Record<string, HistoryPerson[]>
  busy: boolean
  error: string | null
  missing: boolean
  onAdd: (name: string, term: string) => void
  onSave: (r: Row, name: string, term: string) => void // the name and the semester (a new name changes it for everybody in the generation)
  onRemove: (r: Row) => void
}

export function GeneracionesView({ rows, members, busy, error, missing, onAdd, onSave, onRemove }: ViewProps) {
  const [newName, setNewName] = useState('')
  const [newTerm, setNewTerm] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    onAdd(newName.trim(), newTerm.trim())
    setNewName('')
    setNewTerm('')
  }
  return (
    <>
      <PageTitle>Generaciones</PageTitle>
      <InfoBox icon={<Baby size={24} aria-hidden="true" />} title="¿Qué es una generación?">
        <p>Una generación es el grupo de inductores que entró junto al equipo, y se reconoce por un nombre y un sello: Champiñones, Peluches, Barbies…</p>
        <p>Cada una lleva el semestre en que entró (2510, 2610, 2630…): el número dice el año y el semestre, donde 10 es el primero, 20 el intersemestral y 30 el segundo.</p>
        <p>Es permanente: no cambia de una inducción a otra. La generación de cada persona se elige en Inductores, y quien entró dos veces puede tener dos.</p>
      </InfoBox>
      {missing && <p className="error">Falta aplicar la migración 0039 (Generaciones) en Supabase.</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <form className="card catalog-add generation-add" onSubmit={submit}>
        <input value={newName} maxLength={30} onChange={(e) => setNewName(e.target.value)} placeholder="Nombre de la nueva generación" aria-label="Nombre de la nueva generación" disabled={busy} />
        <input className="generation-term" value={newTerm} inputMode="numeric" maxLength={4} onChange={(e) => setNewTerm(e.target.value)} placeholder="Entraron en 2810" aria-label="Semestre en el que entró" disabled={busy} />
        <button disabled={busy || !newName.trim()}><Plus size={18} aria-hidden="true" /> Agregar generación</button>
      </form>

      <div className="committee-grid generation-grid">
        {[...rows].sort(byYear).map((r) => (
          <GenerationCard key={r.key} r={r} people={members[r.key] ?? []} busy={busy} onSave={onSave} onRemove={onRemove} />
        ))}
        {rows.length === 0 && !missing && <p className="muted">Cargando…</p>}
      </div>
    </>
  )
}

function GenerationCard({ r, people, busy, onSave, onRemove }: { r: Row; people: HistoryPerson[]; busy: boolean } & Pick<ViewProps, 'onSave' | 'onRemove'>) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(r.name)
  const [term, setTerm] = useState(r.term ?? '')
  const hasSeal = Boolean(r.shape || r.kind) // whatever the seal is today, it is the one everybody sees: changing it in Sellos updates it everywhere
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() && (name.trim() !== r.name || term.trim() !== (r.term ?? ''))) onSave(r, name.trim(), term.trim())
    setEditing(false)
  }
  const cancel = () => {
    setEditing(false)
    setName(r.name)
    setTerm(r.term ?? '')
  }
  return (
    <section className="card committee-card generation-card" style={generationAccent(r)}>
      <header className="committee-head">
        <span className="committee-seal-slot">{hasSeal ? <GenerationSeals generation={r.name} size={64} /> : <span className="ink-seal" aria-hidden="true">{r.name.trim().charAt(0).toUpperCase()}</span>}</span>
        {editing ? (
          <form className="row-edit committee-edit-form grow" onSubmit={submit}>
            <input value={name} maxLength={30} autoFocus onChange={(e) => setName(e.target.value)} aria-label={`Nombre de la generación ${r.name}`} />
            <input value={term} inputMode="numeric" maxLength={4} onChange={(e) => setTerm(e.target.value)} placeholder="Entraron en 2710" aria-label={`Semestre de entrada de ${r.name}`} />
            <EditButtons busy={busy} disabled={!name.trim()} save="Guardar" cancel="Cancelar" onCancel={cancel} />
          </form>
        ) : (
          <>
            <div className="committee-title grow">
              <h2><Link to={inductorsFilterLink({ generation: r.key })} title={`Ver en Inductores a la generación ${r.name}`}>{r.name}</Link></h2>
              <span className={`gen-year${r.term ? '' : ' none'}`}>{r.term ? <><small>Entraron en</small><b>{r.term}</b></> : <small>Sin semestre de entrada</small>}</span>
            </div>
            <span className="row-actions">
              <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => setEditing(true)} aria-label={`Editar la generación ${r.name}`} title="Editar"><Pencil size={18} /></button>
              <Link className="ghost icon-btn" to={workshopLink('generation', null, r.key)} aria-label={`${hasSeal ? 'Cambiar' : 'Crear'} el sello de ${r.name}`} title={hasSeal ? 'Cambiar el sello' : 'Crear el sello'}><Stamp size={18} /></Link>
              <button type="button" className="ghost danger icon-btn" disabled={busy || people.length > 0} onClick={() => onRemove(r)} aria-label={`Eliminar la generación ${r.name}`} title={people.length > 0 ? 'Tiene miembros: solo se puede eliminar una generación vacía' : 'Eliminar'}><Trash2 size={18} /></button>
            </span>
          </>
        )}
      </header>

      <details className="committee-history generation-members">
        <summary>
          <span>Miembros</span>
          <span className="badge">{people.length === 0 ? 'Nadie todavía' : people.length}</span>
        </summary>
        {people.length === 0 ? (
          <p className="muted">Todavía nadie está en esta generación: se elige en Inductores.</p>
        ) : (
          <ul className="history-people" aria-label={`Miembros de ${r.name}`}>
            {people.map((p) => (
              <li key={p.id}><Link to={inductorLink(p.id)} className="person-chip" title={`Ver a ${p.name} en Inductores`}>{p.name}</Link></li>
            ))}
          </ul>
        )}
      </details>
    </section>
  )
}
