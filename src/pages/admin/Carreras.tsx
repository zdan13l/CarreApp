import { Archive, ArrowRight, FlaskConical, Flag, Palette, Plus, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { confirmDialog } from '../../lib/dialog'
import { PHASE_LABEL } from '../../lib/phase'
import { loadTemplates, type TemplateUse } from '../../lib/themeUse'
import { supabase } from '../../lib/supabase'
import type { EventRow } from '../../types'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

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
      {error && <p className="error" role="alert">{error}</p>}

      <section className="carrera-section" aria-label="Carreras en preparación y en curso">
        <header className="seal-event-head">
          <h2><Flag size={18} aria-hidden="true" /> En preparación y en curso</h2>
          <span className="badge">{plural(open.length, 'carrera', 'carreras')}</span>
        </header>
        <div className="carrera-grid">
          <NewCarrera next={next} templates={templates} free={free} template={template} onTemplate={onTemplate} busy={busy} onCreate={onCreate} />
          {[...open].sort(order).map((e) => (
            <CarreraCard key={e.id} e={e} c={counts[e.id]} />
          ))}
        </div>
      </section>

      <section className="carrera-section" aria-label="Carreras finalizadas">
        <header className="seal-event-head">
          <h2><Archive size={18} aria-hidden="true" /> Finalizadas</h2>
          <span className="badge">{plural(history.length, 'carrera', 'carreras')}</span>
        </header>
        {history.length > 0 && (
          <div className="carrera-grid">
            {[...history].sort(order).map((e) => (
              <CarreraCard key={e.id} e={e} c={counts[e.id]} />
            ))}
          </div>
        )}
        <aside className={`card seal-more carrera-history${history.length === 0 ? ' empty' : ''}`}>
          <span className="seal-more-icon" aria-hidden="true">{history.length === 0 ? <Archive size={22} /> : <Trophy size={22} />}</span>
          <div className="seal-more-text">
            <strong>{history.length === 0 ? 'Todavía no hay carreras finalizadas' : 'Sus puntajes quedan guardados'}</strong>
            <small>{history.length === 0 ? 'Al finalizar una carrera queda aquí con todos sus datos, y su tabla final pasa al historial.' : 'La tabla final y cada punto de cada una están en el historial de resultados.'}</small>
          </div>
          <div className="seal-more-links">
            <Link to="/admin/historial" className="btn-like">Ver el historial <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </aside>
      </section>
    </>
  )
}

/** The first tile of the open carreras: the next code, the theme it takes and the button; with no free theme, the way to create one. */
function NewCarrera({ next, templates, free, template, onTemplate, busy, onCreate }: Pick<CarrerasViewProps, 'next' | 'templates' | 'free' | 'template' | 'onTemplate' | 'busy' | 'onCreate'>) {
  const ready = free.length > 0
  return (
    <form className={`carrera-new${ready ? '' : ' blocked'}`} aria-label="Nueva carrera" onSubmit={(e) => { e.preventDefault(); onCreate() }}>
      <div className="carrera-new-head">
        <span className="carrera-new-icon" aria-hidden="true">{ready ? <Plus size={22} /> : <Palette size={22} />}</span>
        <span className="carrera-new-title">
          <strong>Nueva carrera</strong>
          <small>{ready ? 'Empieza vacía, con su temática' : 'Necesita una temática libre'}</small>
        </span>
        {next && <span className="carrera-new-code" title="El código de la próxima carrera">{next}</span>}
      </div>
      {ready ? (
        <>
          <label className="carrera-new-field">
            <span>Temática</span>
            <select value={template} onChange={(e) => onTemplate(e.target.value)}>
              {free.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
            </select>
          </label>
          <button type="submit" disabled={busy}><Plus size={18} aria-hidden="true" /> Crear carrera{next ? ` ${next}` : ''}</button>
        </>
      ) : (
        <>
          <p className="carrera-new-empty" role="status">
            {templates.length === 0 ? 'Todavía no hay temáticas: crea la primera para poder crear la carrera.' : 'Todas las temáticas ya las usa una carrera, y cada carrera tiene la suya: crea una nueva.'}
          </p>
          <Link to="/admin/programas?vista=tematicas" className="btn-like carrera-new-link">Crear una temática <ArrowRight size={16} aria-hidden="true" /></Link>
        </>
      )}
    </form>
  )
}

export function CarreraCard({ e, c }: { e: EventRow; c?: Counts }) {
  const code = e.is_test ? 'PRUEBA' : (e.code ?? '—')
  const stats: [number, string, string][] = [
    [c?.teams ?? 0, 'grupo', 'grupos'],
    [c?.bases ?? 0, 'base', 'bases'],
    [c?.matches ?? 0, 'cruce', 'cruces'],
  ]
  return (
    <div className="tc-wrap">
      <Link to={`/admin/carreras/${e.id}`} className={`carrera-pass${e.is_test ? ' test' : ''}${e.phase === 'archived' ? ' archived' : ''}`}>
        <div className="tc">
          <div className="tc-main">
            <span className="tc-name">{e.is_test ? 'Carrera de prueba' : e.name}</span>
            <div className="tc-chips">
              {e.phase === 'started' ? <span className="live-label">{PHASE_LABEL[e.phase]}</span> : <span className={`badge${e.phase === 'enabled' ? ' ok' : ''}`}>{PHASE_LABEL[e.phase]}</span>}
              {e.is_test && <span className="badge test-chip" title="Permanente: para probar configuraciones y funciones"><FlaskConical size={13} aria-hidden="true" /> Permanente</span>}
            </div>
            <dl className="tc-stats">
              {stats.map(([n, one, many]) => (
                <div key={many}>
                  <dt>{n === 1 ? one : many}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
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
