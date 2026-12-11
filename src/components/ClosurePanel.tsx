import { CircleCheck, Download, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { closureGaps, type ClosureReport } from '../lib/closure'
import StepGaps from './StepGaps'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// «Cierre y validación»: once the carrera is Terminada, what is still open before it is finalized (it goes to the history with everything), the podium
// to confirm and the file of the results. The buttons that change the state stay in the control below: this only says whether it is ready.
export default function ClosurePanel({ eventId, eventName, report, onExport }: {
  eventId: string
  eventName: string
  report: ClosureReport
  onExport?: () => void
}) {
  const gaps = closureGaps(report)
  const blocked = report.open.length > 0
  return (
    <section className={`card step-hero closure ${blocked ? 'short' : gaps.length ? 'soft' : 'full'}`} aria-label="Cierre y validación de la carrera">
      <div className="step-hero-name">
        <span className="step-hero-kicker">Cierre de {eventName}</span>
        <strong className="step-hero-title">
          {blocked ? `Faltan ${plural(report.open.length, 'cruce', 'cruces')} por cerrar` : gaps.length ? 'Todo jugado: revisa lo último antes de finalizar' : 'Todo en orden: ya puedes finalizar'}
        </strong>
      </div>
      <dl className="step-hero-stats">
        <div><dt>Cruces cerrados</dt><dd>{report.finished}<small>/{report.total}</small></dd></div>
        <div><dt>Ítems registrados</dt><dd>{report.itemsScored}</dd></div>
        <div><dt>Invalidados</dt><dd>{report.voided.length}</dd></div>
        <div><dt>Correcciones</dt><dd>{report.corrections}</dd></div>
      </dl>
      <div className="step-hero-status" role="status">
        {gaps.length === 0 ? (
          <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Todos los cruces están terminados y no hay empates ni ítems por revisar.</p>
        ) : (
          <StepGaps gaps={gaps} titles={{ block: 'Falta para cerrar', soft: 'Para revisar', softAlone: 'Para revisar' }} />
        )}
        <div className="closure-podium">
          <h3><Trophy size={17} aria-hidden="true" /> Así quedaría el podio</h3>
          {report.podium.length === 0 ? (
            <p className="muted">Todavía no hay puntos.</p>
          ) : (
            <ol>
              {report.podium.map((s) => (
                <li key={s.teamId} className={`rank-${s.rank}`}>
                  <span className="closure-rank">{s.rank}.º</span>
                  <strong>{s.name}</strong>
                  <span className="chip">{s.points} {s.points === 1 ? 'punto' : 'puntos'}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="closure-actions">
          {blocked && <Link className="closure-link primary" to={`/admin/carreras/${eventId}/puntajes?ronda=${report.open[0].round}&cruce=${report.open[0].id}`}>Ir al primer cruce abierto</Link>}
          <Link className="closure-link" to={`/admin/carreras/${eventId}/puntajes`}>Revisar puntajes y correcciones</Link>
          {onExport && <button type="button" className="ghost" onClick={onExport}><Download size={17} aria-hidden="true" /> Descargar resultados</button>}
        </div>
        <p className="muted closure-note">Cuando todo esté en orden, finaliza la carrera con el botón de abajo: pasa al historial con todos sus datos y puedes reabrirla.</p>
      </div>
    </section>
  )
}
