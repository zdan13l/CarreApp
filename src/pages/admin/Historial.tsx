import { CalendarDays, History, Swords, Trash2, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import InfoBox from '../../components/InfoBox'
import { confirmDialog } from '../../lib/dialog'
import { supabase } from '../../lib/supabase'
import PageTitle from './PageTitle'

// The history of the Carreras: when one is deactivated its final table and every point of every match are saved (migration 0028) before its
// progress is reset, written with the names of the groups and bases so it stays whole even if they are deleted later.
interface Standing {
  team: string
  points: number
}
interface Result {
  round: number
  base: string
  team_a: string
  team_b: string
  item: string
  winner: string | null
  voided: boolean
}
export interface Archive {
  id: string
  event_name: string
  term_name: string | null
  archived_at: string
  matches_played: number
  standings: Standing[]
  results: Result[]
}

const ITEM: Record<string, string> = { barra: 'Barra', pregunta: 'Pregunta', minijuego: 'Minijuego' }
const when = (iso: string) => new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The final table from the first place down: by points (the order they were saved in breaks the ties). */
export const ranked = (standings: Standing[]): Standing[] => standings.map((s, i) => ({ s, i })).sort((a, b) => b.s.points - a.s.points || a.i - b.i).map((x) => x.s)

const PLACE = ['1.º', '2.º', '3.º']

/** One saved Carrera: its podium and final table and, folded away, every point. */
export function ArchiveCard({ a, onRemove }: { a: Archive; onRemove: () => void }) {
  const table = ranked(a.standings)
  const podium = table.slice(0, 3)
  const rest = table.slice(3)
  const rounds = Array.from(new Set(a.results.map((r) => r.round))).sort((x, y) => x - y)
  return (
    <section className="card archive-card">
      <header className="archive-head">
        <div className="grow">
          <h2>{a.event_name}</h2>
          <span className="archive-meta">
            {a.term_name && <span className="badge">Inducción {a.term_name}</span>}
            <span className="archive-when"><CalendarDays size={14} aria-hidden="true" /> {when(a.archived_at)}</span>
            <span className="archive-when"><Swords size={14} aria-hidden="true" /> {plural(a.matches_played, 'cruce terminado', 'cruces terminados')}</span>
          </span>
        </div>
        <button type="button" className="ghost danger icon-btn" aria-label={`Borrar el historial de ${a.event_name}`} title="Borrar este historial" onClick={() => onRemove()}>
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </header>

      {podium.length === 0 ? (
        <p className="muted">Esta carrera no guardó puntos.</p>
      ) : (
        <ol className="podium" aria-label="Los tres primeros puestos">
          {podium.map((s, i) => (
            <li key={`${s.team}-${i}`} className={`podium-place place-${i + 1}`}>
              <span className="podium-rank">{i === 0 ? <Trophy size={16} aria-hidden="true" /> : null}{PLACE[i]}</span>
              <strong className="podium-team">{s.team}</strong>
              <span className="podium-points"><b>{s.points}</b> {s.points === 1 ? 'punto' : 'puntos'}</span>
            </li>
          ))}
        </ol>
      )}

      {rest.length > 0 && (
        <table className="history-table">
          <caption className="sr-only">El resto de la tabla final</caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Grupo</th>
              <th scope="col">Puntos</th>
            </tr>
          </thead>
          <tbody>
            {rest.map((s, i) => (
              <tr key={`${s.team}-${i}`}>
                <td>{i + 4}</td>
                <td>{s.team}</td>
                <td className="num">{s.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <details className="committee-history archive-points">
        <summary>
          <span>Cada punto, ronda por ronda</span>
          <span className="badge">{plural(rounds.length, 'ronda', 'rondas')}</span>
        </summary>
        {rounds.length === 0 ? (
          <p className="muted">No hay puntos guardados.</p>
        ) : (
          rounds.map((round) => (
            <div key={round} className="history-round">
              <h3>Ronda {round}</h3>
              <ul className="point-list">
                {a.results
                  .filter((r) => r.round === round)
                  .map((r, i) => (
                    <li key={i}>
                      <span className="point-where">{r.base}</span>
                      <span className="point-match">{r.team_a} <small>vs</small> {r.team_b}</span>
                      <span className="point-item">{ITEM[r.item] ?? r.item}</span>
                      {r.voided ? <em className="point-winner none">No se jugó</em> : <strong className="point-winner">{r.winner}</strong>}
                    </li>
                  ))}
              </ul>
            </div>
          ))
        )}
      </details>
    </section>
  )
}

export default function Historial() {
  const [archives, setArchives] = useState<Archive[]>([])
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error: err } = await supabase
      .from('event_archives')
      .select('id, event_name, term_name, archived_at, matches_played, standings, results')
      .order('archived_at', { ascending: false })
    if (err) setMissing(true) // migration 0028 is not applied yet
    else {
      setMissing(false)
      setArchives((data ?? []) as unknown as Archive[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function remove(a: Archive) {
    if (!supabase) return
    if (!(await confirmDialog({ title: `¿Borrar este historial de ${a.event_name}?`, message: 'Se borran la tabla final y los puntos de esa vez. No se puede deshacer.', confirmLabel: 'Borrar', tone: 'danger', icon: 'trash' }))) return
    const { error: err } = await supabase.from('event_archives').delete().eq('id', a.id)
    if (err) setError('No se pudo borrar.')
    else {
      setError(null)
      void load()
    }
  }

  return <HistorialView archives={archives} loading={loading} missing={missing} error={error} onRemove={(a) => void remove(a)} />
}

export function HistorialView({ archives, loading, missing, error, onRemove }: { archives: Archive[]; loading: boolean; missing: boolean; error: string | null; onRemove: (a: Archive) => void }) {
  return (
    <>
      <PageTitle>Historial de resultados</PageTitle>
      <InfoBox icon={<History size={24} aria-hidden="true" />} title="¿Qué es el historial de resultados?">
        <p>Es el recuerdo de cada carrera: su tabla final y cada punto de cada cruce, guardados antes de reiniciarla.</p>
        <p>Se guardan con los nombres de los grupos y de las bases, así que quedan completos aunque después se cambien o se borren.</p>
        <p>Las carreras no se eliminan: quedan en el historial. Aquí solo se consultan, y se puede borrar un historial que ya no haga falta.</p>
      </InfoBox>
      {missing && <p className="warn" role="status">Falta aplicar la migración <span className="mono">0028_event_archives.sql</span> para guardar el historial de puntajes.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {loading ? (
        <p className="muted">Cargando…</p>
      ) : archives.length === 0 && !missing ? (
        <section className="empty-state history-empty" role="status">
          <span className="empty-icon" aria-hidden="true"><Trophy size={34} /></span>
          <h2>Todavía no hay resultados guardados</h2>
          <p className="muted">Cuando una carrera que ya tuvo puntos se deshabilita, su tabla final y cada punto de sus cruces quedan aquí para siempre.</p>
          <p className="muted">Mientras tanto, los puntajes de la carrera en curso se ven en su Resumen y control.</p>
        </section>
      ) : (
        <div className="archive-grid">
          {archives.map((a) => <ArchiveCard key={a.id} a={a} onRemove={() => onRemove(a)} />)}
        </div>
      )}
    </>
  )
}
