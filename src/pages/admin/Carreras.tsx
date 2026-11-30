import { Archive, FlaskConical, Flag, LayoutGrid, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import InfoBox from '../../components/InfoBox'
import { confirmDialog } from '../../lib/dialog'
import { PHASE_LABEL, PHASE_ORDER } from '../../lib/phase'
import { loadTemplates, type TemplateUse } from '../../lib/themeUse'
import { supabase } from '../../lib/supabase'
import type { EventRow } from '../../types'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'
import { ALLOWED } from './PhaseControl'

export interface Counts { teams: number; bases: number; matches: number }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// Level 2 of the panel: every edition (carrera) with its code and state, the way into each one, the permanent test carrera, and the finished ones.
// New carreras are created here with the next code (2710 → 2730 → 2810…): nobody types it.
export default function Carreras() {
  const { events, reload } = useAdmin()
  const navigate = useNavigate()
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [next, setNext] = useState<string | null>(null)
  const [templates, setTemplates] = useState<TemplateUse[]>([])
  const [template, setTemplate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const [t, b, m, n] = await Promise.all([
      supabase.from('teams').select('event_id'),
      supabase.from('bases').select('event_id'),
      supabase.from('matches').select('event_id'),
      supabase.rpc('next_event_code'),
    ])
    const tpl = await loadTemplates()
    if (tpl) setTemplates(tpl)
    const by: Record<string, Counts> = {}
    const add = (rows: { event_id: string }[] | null, k: keyof Counts) => {
      for (const r of rows ?? []) (by[r.event_id] ??= { teams: 0, bases: 0, matches: 0 })[k] += 1
    }
    add(t.data, 'teams')
    add(b.data, 'bases')
    add(m.data, 'matches')
    setCounts(by)
    setNext(typeof n.data === 'string' ? n.data : null)
  }, [])
  useEffect(() => {
    void load()
  }, [load, events.length])

  // a theme belongs to ONE carrera (0049): only the free ones can be chosen
  const free = templates.filter((t) => !t.usedBy)
  useEffect(() => {
    setTemplate((current) => (free.some((t) => t.key === current) ? current : free[0]?.key ?? ''))
  }, [templates])

  async function create() {
    if (!supabase) return
    if (!(await confirmDialog({ title: `¿Crear la carrera ${next ?? ''} con la temática ${free.find((t) => t.key === template)?.name ?? ''}?`, message: 'Empieza sin grupos, bases, cruces ni usuarios. Sus subtemáticas y sellos los haces dentro de la carrera.', confirmLabel: 'Crear carrera', icon: 'question' }))) return
    setBusy(true)
    setError(null)
    let { data, error: err } = await supabase.rpc('create_event', { p_theme: template })
    if (err && /create_event/.test(err.message)) ({ data, error: err } = await supabase.rpc('create_event')) // migration 0037 is not applied yet
    if (err) setError(err.message)
    await reload()
    setBusy(false)
    if (!err && typeof data === 'string') navigate(`/admin/carreras/${data}/configuracion`)
  }

  return <CarrerasView events={events} counts={counts} next={next} templates={templates} free={free} template={template} onTemplate={setTemplate} busy={busy} error={error} onCreate={() => void create()} />
}

export interface CarrerasViewProps {
  events: EventRow[]
  counts: Record<string, Counts>
  next: string | null
  templates: TemplateUse[]
  free: TemplateUse[]
  template: string
  onTemplate: (key: string) => void
  busy: boolean
  error: string | null
  onCreate: () => void
}

export function CarrerasView({ events, counts, next, templates, free, template, onTemplate, busy, error, onCreate }: CarrerasViewProps) {
  const open = events.filter((e) => e.phase !== 'archived')
  const history = events.filter((e) => e.phase === 'archived')
  // the test carrera first, then the newest code
  const order = (a: EventRow, b: EventRow) => Number(b.is_test) - Number(a.is_test) || (b.code ?? '').localeCompare(a.code ?? '')

  return (
    <>
      <PageTitle>Todas las carreras</PageTitle>
      <InfoBox icon={<LayoutGrid size={24} aria-hidden="true" />} title="¿Qué es una carrera?">
        <p>Una carrera es una edición de la inducción: la competencia entre grupos de un semestre, con su código (2710, 2730, 2810…) y su propia temática.</p>
        <p>Cada una tiene su configuración: grupos, bases, cruces y usuarios. Lo que se comparte entre todas (inductores, comités, generaciones, insignias y sellos) está en Administración global.</p>
        <p>Pasa por cinco estados: {PHASE_ORDER.map((p) => PHASE_LABEL[p]).join(', ')}. Al finalizarla queda en el historial con todos sus datos.</p>
      </InfoBox>

      <form className="card catalog-add carrera-add" onSubmit={(e) => { e.preventDefault(); onCreate() }}>
        {free.length > 0 && (
          <select value={template} onChange={(e) => onTemplate(e.target.value)} aria-label="Temática de la nueva carrera">
            {free.map((t) => <option key={t.key} value={t.key}>Temática: {t.name}</option>)}
          </select>
        )}
        <button disabled={busy || free.length === 0}><Plus size={18} aria-hidden="true" /> Nueva carrera{next ? ` (${next})` : ''}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {free.length === 0 && <p className="warn" role="status">{templates.length === 0 ? 'Para crear una carrera primero agrega una temática' : 'Todas las temáticas ya las usa una carrera: cada carrera tiene la suya. Agrega una temática nueva'} en <Link to="/admin/programas?vista=tematicas">Carreras y temáticas</Link>.</p>}

      <section className="carrera-section" aria-label="Carreras en preparación y en curso">
        <header className="seal-event-head">
          <h2><Flag size={18} aria-hidden="true" /> En preparación y en curso</h2>
          <span className="badge">{plural(open.length, 'carrera', 'carreras')}</span>
        </header>
        {open.length === 0 ? (
          <p className="muted">No hay carreras abiertas: crea una con el botón de arriba.</p>
        ) : (
          <div className="carrera-grid">
            {[...open].sort(order).map((e) => (
              <CarreraCard key={e.id} e={e} c={counts[e.id]} />
            ))}
          </div>
        )}
      </section>

      <section className="carrera-section" aria-label="Carreras finalizadas">
        <header className="seal-event-head">
          <h2><Archive size={18} aria-hidden="true" /> Finalizadas</h2>
          <span className="badge">{plural(history.length, 'carrera', 'carreras')}</span>
        </header>
        {history.length === 0 ? (
          <p className="muted">Las carreras finalizadas aparecen aquí, con todos sus datos. Sus puntajes guardados están en <Link to="/admin/historial">Historial de resultados</Link>.</p>
        ) : (
          <>
            <div className="carrera-grid">
              {[...history].sort(order).map((e) => (
                <CarreraCard key={e.id} e={e} c={counts[e.id]} />
              ))}
            </div>
            <p className="muted">Los puntajes guardados de cada una están en <Link to="/admin/historial">Historial de resultados</Link>.</p>
          </>
        )}
      </section>
    </>
  )
}

export function CarreraCard({ e, c }: { e: EventRow; c?: Counts }) {
  const code = e.is_test ? 'PRUEBA' : (e.code ?? '—')
  return (
    <div className="tc-wrap">
      <Link to={`/admin/carreras/${e.id}`} className={`carrera-pass${e.is_test ? ' test' : ''}${e.phase === 'archived' ? ' archived' : ''}`}>
        <div className="tc">
          <div className="tc-main">
            <p className="tc-kicker">{c ? `${c.teams} grupos · ${c.bases} bases · ${c.matches} cruces` : 'Sin grupos ni bases todavía'}</p>
            <span className="tc-name">{e.is_test ? 'Carrera de prueba' : e.name}</span>
            <div className="tc-chips">
              {e.phase === 'started' ? <span className="live-label">{PHASE_LABEL[e.phase]}</span> : <span className={`badge${e.phase === 'enabled' ? ' ok' : ''}`}>{PHASE_LABEL[e.phase]}</span>}
            </div>
            {e.is_test && <p className="tc-note"><FlaskConical size={15} aria-hidden="true" /> Permanente: para probar configuraciones y funciones.</p>}
            <p className="tc-note allowed">{ALLOWED[e.phase]}</p>
          </div>
          <div className="tc-stub">
            <span className={`tc-code${code.length > 5 ? ' long' : ''}`}>{code}</span>
            <small>carrera</small>
          </div>
        </div>
      </Link>
    </div>
  )
}
