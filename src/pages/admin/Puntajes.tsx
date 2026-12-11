import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import PageTitle from './PageTitle'
import { closureReport } from '../../lib/closure'
import Ranking from '../../components/Ranking'
import RoundPager from '../../components/RoundPager'
import { useRealtimeReload } from '../../lib/realtime'
import { currentRound, formatTime } from '../../lib/schedule'
import { supabase } from '../../lib/supabase'
import { itemsOf, loadRestRounds } from '../../lib/rest'
import {
  ITEM_LABEL,
  STATUS_LABEL,
  type MatchScore,
  type MatchStatus,
  type ScoreItem,
  type StandingRow,
} from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'
import { registerSealRoster } from '../../lib/seals'
import { loadBaseSeals } from '../../lib/customSeals'
import { exportResults } from '../../lib/results'
import PassportMatrix from '../../components/PassportMatrix'
import { flightCodes } from '../../lib/flight'

interface Named {
  id: string
  name: string
  photo_path?: string | null
}

interface MatchWithScores {
  id: string
  round_number: number
  base_id: string
  team_a: string
  team_b: string
  status: MatchStatus
  arrived_at: string | null
  finished_at: string | null
  match_scores: MatchScore[]
}

interface AuditRow {
  id: number
  match_id: string | null
  item: ScoreItem | null
  action: string
  old_winner: string | null
  new_winner: string | null
  old_voided: boolean | null
  new_voided: boolean | null
  changed_by: string | null
  changed_at: string
}

const ACTION_LABEL: Record<string, string> = { insert: 'Registró', update: 'Corrigió', delete: 'Borró' }

export default function Puntajes() {
  const { event } = useAdmin()
  const [teams, setTeams] = useState<Named[]>([])
  const [bases, setBases] = useState<Named[]>([])
  const [restRounds, setRestRounds] = useState<number[]>([]) // rounds where only the question is played (0067)
  const [matches, setMatches] = useState<MatchWithScores[]>([])
  const [audit, setAudit] = useState<AuditRow[]>([])
  const [people, setPeople] = useState<Map<string, string>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()
  const askedRound = Number(params.get('ronda')) || null // the closing panel links to a round and to one cruce
  const flash = params.get('cruce')
  const [selected, setSelected] = useState<number | null>(askedRound)
  const flashed = useRef<string | null>(null)
  const [showAll, setShowAll] = useState(false)

  const eventId = event?.id

  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const [t, b, m, a, p] = await Promise.all([
      supabase.from('teams').select('id, name, photo_path').eq('event_id', eventId),
      supabase.from('bases').select('id, name').eq('event_id', eventId),
      supabase
        .from('matches')
        .select('id, round_number, base_id, team_a, team_b, status, arrived_at, finished_at, match_scores(item, winner_team_id, voided)')
        .eq('event_id', eventId)
        .order('round_number'),
      supabase.from('score_audit').select('*').eq('event_id', eventId).order('changed_at', { ascending: false }).limit(200),
      supabase.from('profiles').select('id, full_name'),
    ])
    setTeams(t.data ?? [])
    await loadBaseSeals(eventId) // the seal each base prints (0060)
    setRestRounds((await loadRestRounds(eventId)) ?? [])
    registerSealRoster((b.data ?? []).map((x) => x.id), eventId)
    setBases(b.data ?? [])
    setMatches((m.data ?? []) as MatchWithScores[])
    setAudit((a.data ?? []) as AuditRow[])
    setPeople(new Map((p.data ?? []).map((x) => [x.id, x.full_name])))
  }, [eventId])

  useEffect(() => {
    void load()
  }, [load])

  // The coordinator sees scores arrive live, without reloading.
  useRealtimeReload(['match_scores', 'matches'], load)

  const teamName = useMemo(() => new Map(teams.map((t) => [t.id, t.name])), [teams])
  const baseName = useMemo(() => new Map(bases.map((x) => [x.id, x.name])), [bases])
  // arriving from the closing panel: the cruce asked for is brought into view once
  useEffect(() => {
    if (!flash || flashed.current === flash || matches.length === 0) return
    flashed.current = flash
    document.getElementById(`cruce-${flash}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [flash, matches.length, selected])
  const matchById = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches])

  // Standings are derived from the scores (1 point per item won; voided items give nobody a point).
  const standings = useMemo<StandingRow[]>(() => {
    const pts = new Map(teams.map((t) => [t.id, 0]))
    for (const m of matches) for (const s of m.match_scores) {
      if (s.winner_team_id) pts.set(s.winner_team_id, (pts.get(s.winner_team_id) ?? 0) + 1)
    }
    return teams.map((t) => ({ team_id: t.id, name: t.name, photo_path: t.photo_path ?? null, points: pts.get(t.id) ?? 0 }))
  }, [matches, teams])

  if (!event) return <p className="warn">Primero crea una carrera en la pestaña "Carrera".</p>

  const totalRounds = Math.max(1, ...matches.map((m) => m.round_number))
  const shownRound = Math.min(selected ?? currentRound(matches), totalRounds)
  const roundMatches = matches.filter((m) => m.round_number === shownRound)
  const visible = showAll ? matches : roundMatches
  const codes = flightCodes(teams)
  const corrections = audit.filter((a) => a.action === 'update' || a.action === 'delete').length
  const report = closureReport({ matches, teams, baseName, restRounds, corrections })
  const given = standings.reduce((n, r) => n + r.points, 0)

  async function setScore(m: MatchWithScores, item: ScoreItem, value: string) {
    if (!supabase) return
    const what = value === 'none' ? 'Se BORRARÁ el resultado' : value === 'void' ? 'Se INVALIDARÁ el ítem' : `Ganador: ${teamName.get(value) ?? 'el grupo elegido'}`
    if (!(await confirmDialog({ title: `${ITEM_LABEL[item]}: ${what}`, message: 'Queda en el registro de cambios.', confirmLabel: 'Continuar', tone: value === 'none' || value === 'void' ? 'danger' : 'default', icon: 'question' }))) return
    setBusy(true)
    setError(null)
    try {
      if (value === 'none') {
        const { error: err } = await supabase.from('match_scores').delete().eq('match_id', m.id).eq('item', item)
        if (err) throw new Error('No se pudo borrar el puntaje.')
      } else {
        const isVoid = value === 'void'
        const { error: err } = await supabase
          .from('match_scores')
          .upsert(
            { match_id: m.id, item, winner_team_id: isVoid ? null : value, voided: isVoid },
            { onConflict: 'match_id,item' },
          )
        if (err) throw new Error('No se pudo corregir el puntaje.')
      }
      await load()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const who = (id: string | null, voided?: boolean | null) =>
    voided ? 'Invalidado' : id ? teamName.get(id) ?? 'grupo eliminado' : 'Empate'

  return (
    <>
      <PageTitle>Puntajes</PageTitle>

      <section className={`card step-hero ${report.open.length && event.phase !== 'started' ? 'short' : 'full'}`} aria-label="Resumen de los puntajes">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Puntajes de {event.name}</span>
          <strong className="step-hero-title">{report.total === 0 ? 'Aún no hay cruces' : `${report.finished} de ${report.total} cruces terminados`}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Puntos repartidos</dt><dd>{given}</dd></div>
          <div><dt>Invalidados</dt><dd>{report.voided.length}</dd></div>
          <div><dt>Correcciones</dt><dd>{corrections}</dd></div>
        </dl>
        <div className="step-hero-status">
          <p className="muted">
            Las bases envían los puntos. Aquí el coordi puede corregirlos, borrarlos o <strong>invalidar</strong> un ítem que no se alcance a jugar (nadie suma y la base no lo puede puntuar). Todo queda en el registro.
          </p>
          <div className="closure-actions">
            <button type="button" className="ghost" onClick={() => void exportResults(event.id, event.name)}><Download size={17} aria-hidden="true" /> Descargar resultados</button>
          </div>
        </div>
      </section>
      {error && <p className="error">{error}</p>}

      <PassportMatrix teams={teams} matches={matches} baseName={baseName} codes={codes} />

      <section className="card">
        <h2>Ranking</h2>
        <Ranking rows={standings} />
        <p className="muted">Si dos grupos quedan igualados en puntos, se desempata en la vida real.</p>
      </section>

      <h2 className="section-title">Cruces</h2>
      {matches.length === 0 && <p className="warn">Aún no hay cruces programados.</p>}
      {matches.length > 0 && (
        <RoundPager
          round={shownRound}
          total={totalRounds}
          matches={roundMatches.length}
          finished={roundMatches.filter((m) => m.status === 'finished').length}
          onChange={setSelected}
          showAll={showAll}
          onToggleAll={setShowAll}
        />
      )}
      <div className="grid">
        {visible.map((m) => {
          const scored = new Map(m.match_scores.map((s) => [s.item, s]))
          return (
            <section key={m.id} id={`cruce-${m.id}`} className={`card${flash === m.id ? ' flash' : ''}`}>
              <div className="match-head">
                <strong>Ronda {m.round_number}{restRounds.includes(m.round_number) ? ' (descanso)' : ''} · {baseName.get(m.base_id)}</strong>
                <span className={`badge ${m.status === 'finished' ? 'ok' : 'idle'}`}>{STATUS_LABEL[m.status]}</span>
              </div>
              <p>{teamName.get(m.team_a)} vs {teamName.get(m.team_b)}</p>
              {m.arrived_at && <p className="muted">Llegaron ambos a las {formatTime(m.arrived_at)}</p>}
              {itemsOf(restRounds.includes(m.round_number)).map((item) => {
                const row = scored.get(item)
                const current = !row ? 'none' : row.voided ? 'void' : (row.winner_team_id ?? 'tie')
                return (
                  <label key={item} className="inline-field">
                    {ITEM_LABEL[item]}
                    <select value={current} disabled={busy} onChange={(e) => void setScore(m, item, e.target.value)}>
                      <option value="none">Sin registrar</option>
                      <option value={m.team_a}>{teamName.get(m.team_a)}</option>
                      <option value={m.team_b}>{teamName.get(m.team_b)}</option>
                      <option value="void">Invalidado (no se juega)</option>
                      {current === 'tie' && <option value="tie">Empate (anterior)</option>}
                    </select>
                  </label>
                )
              })}
            </section>
          )
        })}
      </div>

      <details className="card audit-log">
        <summary>Registro de cambios ({audit.length})</summary>
        {audit.length === 0 && <p className="muted">Todavía no hay movimientos.</p>}
        <ul className="list">
          {audit.map((r) => {
            const m = r.match_id ? matchById.get(r.match_id) : undefined
            return (
              <li key={r.id} className="audit">
                <span className="grow">
                  <strong>{people.get(r.changed_by ?? '') ?? 'Sistema'}</strong> {ACTION_LABEL[r.action] ?? r.action}{' '}
                  {r.item ? ITEM_LABEL[r.item] : ''}
                  {m ? ` · ${teamName.get(m.team_a)} vs ${teamName.get(m.team_b)}` : ' · cruce eliminado'}
                  <br />
                  <small className="muted">
                    {r.action === 'insert' && `Resultado: ${who(r.new_winner, r.new_voided)}`}
                    {r.action === 'update' && `${who(r.old_winner, r.old_voided)} pasó a ${who(r.new_winner, r.new_voided)}`}
                    {r.action === 'delete' && `Antes: ${who(r.old_winner, r.old_voided)}`}
                    {' · '}
                    {new Date(r.changed_at).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}
                  </small>
                </span>
              </li>
            )
          })}
        </ul>
      </details>
    </>
  )
}
