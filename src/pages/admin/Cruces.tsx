import PageTitle from './PageTitle'
import { BellRing, CircleAlert, CircleCheck, Plus, Swords, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import InfoBox from '../../components/InfoBox'
import { sendMatchAlert } from '../../components/DelaysPanel'
import { analyzeSchedule, currentRound, formatTime, matchErrorMessage } from '../../lib/schedule'
import { useRealtimeReload } from '../../lib/realtime'
import { DEFAULT_ALERT_MESSAGE } from '../../lib/delays'
import { supabase } from '../../lib/supabase'
import { STATUS_LABEL, type MatchRow } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog, promptDialog } from '../../lib/dialog'

interface Named {
  id: string
  name: string
}

export default function Cruces() {
  const { event } = useAdmin()
  const [teams, setTeams] = useState<Named[]>([])
  const [bases, setBases] = useState<Named[]>([])
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eventId = event?.id

  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const [t, b, m] = await Promise.all([
      supabase.from('teams').select('id, name').eq('event_id', eventId).order('sort_order').order('name'),
      supabase.from('bases').select('id, name').eq('event_id', eventId).order('sort_order').order('name'),
      supabase
        .from('matches')
        .select('id, round_number, base_id, team_a, team_b, status, arrived_at, finished_at')
        .eq('event_id', eventId)
        .order('round_number'),
    ])
    setTeams(t.data ?? [])
    setBases(b.data ?? [])
    setMatches((m.data ?? []) as MatchRow[])
  }, [eventId])

  useEffect(() => {
    void load()
  }, [load])

  useRealtimeReload(['matches'], load)

  if (!event) return <p className="warn">Primero crea una carrera en la pestaña "Carrera".</p>

  async function clearAll() {
    if (!supabase || !eventId || matches.length === 0) return
    const withScores = matches.some((m) => m.status !== 'pending')
    if (!(await confirmDialog({ title: `¿Borrar los ${matches.length} cruces?`, message: withScores ? 'Se borran también TODOS los puntos registrados.' : undefined, confirmLabel: 'Borrar cruces', tone: 'danger', icon: 'trash' }))) return
    setBusy(true)
    setError(null)
    try {
      const { error: err } = await supabase.from('matches').delete().eq('event_id', eventId)
      if (err) throw new Error('No se pudieron borrar los cruces.')
      await load()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return <CrucesView eventId={event.id} eventName={event.name} teams={teams} bases={bases} matches={matches} busy={busy} error={error} onChange={load} onClearAll={() => void clearAll()} />
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** How many cruces fit in one round: every group plays once and every base hosts one at most. */
export const roundCapacity = (teams: number, bases: number) => Math.min(Math.floor(teams / 2), bases)

// The schedule of a carrera, drawn from its data: the summary on top (counts and what to review), then every round as a card in a grid that
// fills the width (its cruces and the form to add one), the last card adding a round.
export function CrucesView({ eventId, eventName, teams, bases, matches, busy, error, onChange, onClearAll }: {
  eventId: string
  eventName: string
  teams: Named[]
  bases: Named[]
  matches: MatchRow[]
  busy: boolean
  error: string | null
  onChange: () => Promise<void>
  onClearAll: () => void
}) {
  const [extraRounds, setExtraRounds] = useState(0)
  const teamName = useMemo(() => new Map(teams.map((t) => [t.id, t.name])), [teams])
  const baseName = useMemo(() => new Map(bases.map((b) => [b.id, b.name])), [bases])
  const analysis = useMemo(() => analyzeSchedule(matches, teams, bases), [matches, teams, bases])

  const maxRound = matches.reduce((max, m) => Math.max(max, m.round_number), 0)
  const roundCount = Math.max(maxRound, extraRounds, 1)
  const rounds = Array.from({ length: roundCount }, (_, i) => i + 1)
  const capacity = roundCapacity(teams.length, bases.length)
  const fullRounds = rounds.filter((r) => matches.filter((m) => m.round_number === r).length >= capacity && capacity > 0).length
  const live = matches.some((m) => m.status !== 'pending') ? currentRound(matches) : null
  const notEnough = teams.length < 2 || bases.length < 1
  const playing = new Set(matches.flatMap((m) => [m.team_a, m.team_b])).size

  const blocking = notEnough ? [`Necesitas al menos 2 grupos y 1 base para armar cruces (hay ${plural(teams.length, 'grupo', 'grupos')} y ${plural(bases.length, 'base', 'bases')}).`] : []
  const review = notEnough ? [] : matches.length === 0 ? ['Todavía no hay cruces: en cada ronda elige la base y los dos grupos.'] : analysis.warnings
  const tone = blocking.length ? 'short' : review.length ? 'soft' : 'full'

  return (
    <>
      <PageTitle step={5}>Cruces</PageTitle>
      <InfoBox icon={<Swords size={24} aria-hidden="true" />} title="¿Qué es un cruce?">
        <p>Un cruce es un enfrentamiento entre dos grupos en una base, dentro de una ronda. El cronograma completo es la lista de cruces ronda por ronda, y se arma a mano.</p>
        <p>Cada pareja de grupos solo puede enfrentarse una vez, un grupo juega una sola vez por ronda y una base atiende un solo cruce por ronda: la app no deja romper estas reglas.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${tone}`} aria-label="El cronograma de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Cronograma de {eventName}</span>
          <strong className="step-hero-title">{plural(matches.length, 'cruce', 'cruces')} en {plural(maxRound, 'ronda', 'rondas')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Enfrentamientos posibles</dt><dd>{analysis.pairsPlanned}<small>/{analysis.pairsTotal}</small></dd></div>
          <div><dt>Grupos que juegan</dt><dd>{playing}<small>/{teams.length}</small></dd></div>
          <div><dt>Rondas llenas</dt><dd>{fullRounds}<small>/{maxRound}</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {blocking.length + review.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Sin observaciones: todos juegan, no descansan y no repiten base.</p>
          ) : (
            <ul className="step-issues">
              {blocking.map((x) => <li key={x} className="block"><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}
              {review.map((x) => <li key={x}><CircleAlert size={17} aria-hidden="true" /> {x}</li>)}
            </ul>
          )}
        </div>
      </section>

      {!notEnough && (
        <section className="config-section" aria-labelledby="cr-rounds">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Swords size={20} /></span>
            <h2 id="cr-rounds">Rondas</h2>
            <span className="badge">{roundCount}</span>
            {matches.length > 0 && <button className="ghost danger config-head-action" disabled={busy} onClick={onClearAll}><Trash2 size={16} aria-hidden="true" /> Borrar todos los cruces</button>}
          </header>
          <p className="muted config-note">En cada ronda caben {plural(capacity, 'cruce', 'cruces')}: cada grupo juega una vez y cada base atiende uno.</p>
          <ul className="round-grid">
            {rounds.map((r) => (
              <li key={r}>
                <RoundCard
                  round={r}
                  matches={matches.filter((m) => m.round_number === r)}
                  allMatches={matches}
                  teams={teams}
                  bases={bases}
                  teamName={teamName}
                  baseName={baseName}
                  eventId={eventId}
                  busy={busy}
                  capacity={capacity}
                  live={live === r}
                  onChange={onChange}
                />
              </li>
            ))}
            <li>
              <button type="button" className="card round-new" onClick={() => setExtraRounds(roundCount + 1)}>
                <span className="sub-add-icon" aria-hidden="true"><Plus size={22} /></span>
                <strong>Agregar la ronda {roundCount + 1}</strong>
                <small className="muted">Aparece vacía para que le pongas sus cruces.</small>
              </button>
            </li>
          </ul>
        </section>
      )}
    </>
  )
}

export function RoundCard({
  round,
  matches,
  allMatches,
  teams,
  bases,
  teamName,
  baseName,
  eventId,
  busy: parentBusy,
  capacity,
  live = false,
  onChange,
}: {
  round: number
  matches: MatchRow[]
  allMatches: MatchRow[]
  teams: Named[]
  bases: Named[]
  teamName: Map<string, string>
  baseName: Map<string, string>
  eventId: string
  busy: boolean
  capacity?: number // how many cruces fit in a round; none: not shown
  live?: boolean // the round being played now
  onChange: () => Promise<void>
}) {
  const [baseId, setBaseId] = useState('')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const usedTeams = new Set(matches.flatMap((m) => [m.team_a, m.team_b]))
  const usedBases = new Set(matches.map((m) => m.base_id))
  const freeTeams = teams.filter((t) => !usedTeams.has(t.id))
  const freeBases = bases.filter((x) => !usedBases.has(x.id))

  // Rivals that team A has not faced yet (in any round).
  const played = new Set(
    allMatches.filter((m) => m.team_a === a || m.team_b === a).flatMap((m) => [m.team_a, m.team_b]),
  )
  const rivals = freeTeams.filter((t) => t.id !== a && !played.has(t.id))

  async function add() {
    if (!supabase || !baseId || !a || !b) return
    setBusy(true)
    setError(null)
    const { error: err } = await supabase
      .from('matches')
      .insert({ event_id: eventId, base_id: baseId, round_number: round, team_a: a, team_b: b })
    if (err) setError(matchErrorMessage(err.message))
    else {
      setBaseId('')
      setA('')
      setB('')
      await onChange()
    }
    setBusy(false)
  }

  async function notify(m: MatchRow) {
    const message = await promptDialog({ title: 'Avisar a los grupos y a la base', message: 'Les llega como notificación y les suena el teléfono.', label: 'Mensaje', defaultValue: DEFAULT_ALERT_MESSAGE, confirmLabel: 'Enviar aviso', icon: 'bell' })
    if (!message) return
    setError(null)
    setNotice(null)
    const err = await sendMatchAlert(eventId, m.id, message)
    if (err) setError(err)
    else setNotice('Aviso enviado a los grupos y a la base.')
  }

  async function remove(m: MatchRow) {
    if (!supabase) return
    if (m.status !== 'pending' && !(await confirmDialog({ title: '¿Borrar este cruce?', message: 'Ya tiene puntos registrados: se borran con él.', confirmLabel: 'Borrar cruce', tone: 'danger', icon: 'trash' }))) return
    setBusy(true)
    const { error: err } = await supabase.from('matches').delete().eq('id', m.id)
    if (err) setError('No se pudo borrar el cruce.')
    else await onChange()
    setBusy(false)
  }

  const disabled = busy || parentBusy

  return (
    <section className={`card round-card${capacity === undefined ? '' : matches.length >= capacity && capacity > 0 ? ' full' : ' short'}${live ? ' live' : ''}`}>
      <header className="seal-event-head">
        <h2>Ronda {round}</h2>
        <span className="badge">{capacity === undefined ? (matches.length === 1 ? '1 cruce' : `${matches.length} cruces`) : `${matches.length}/${capacity} cruces`}</span>
        {live && <span className="badge ok live">En juego</span>}
      </header>
      {matches.length === 0 && <p className="muted">Sin cruces todavía.</p>}
      <ul className="list">
        {matches.map((m) => (
          <li key={m.id}>
            <span className="grow">
              <strong>{baseName.get(m.base_id)}</strong>
              <span className="match-names">
                {teamName.get(m.team_a)} <span className="muted">vs</span> {teamName.get(m.team_b)}
              </span>
              {(m.status !== 'pending' || m.arrived_at) && (
                <span className="meta">
                  <span className={`badge ${m.status === 'finished' ? 'ok' : m.status === 'in_progress' ? 'ok live' : ''}`}>
                    {STATUS_LABEL[m.status]}
                  </span>
                  {m.arrived_at && <small className="muted">Llegaron a las {formatTime(m.arrived_at)}</small>}
                </span>
              )}
            </span>
            <button className="ghost icon-btn" disabled={disabled} onClick={() => void notify(m)} aria-label="Enviar aviso" title="Enviar aviso a los grupos y la base">
              <BellRing size={18} />
            </button>
            <button className="ghost danger icon-btn" disabled={disabled} onClick={() => void remove(m)} aria-label="Borrar cruce" title="Borrar cruce"><Trash2 size={18} /></button>
          </li>
        ))}
      </ul>

      {freeBases.length > 0 && freeTeams.length >= 2 && (
        <div className="form add-match">
          <select value={baseId} onChange={(e) => setBaseId(e.target.value)} aria-label="Base">
            <option value="">Base…</option>
            {freeBases.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <select value={a} onChange={(e) => { setA(e.target.value); setB('') }} aria-label="Grupo A">
            <option value="">Grupo A…</option>
            {freeTeams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={b} onChange={(e) => setB(e.target.value)} disabled={!a} aria-label="Grupo B">
            <option value="">{a && rivals.length === 0 ? 'Sin rivales nuevos' : 'Grupo B…'}</option>
            {rivals.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button disabled={disabled || !baseId || !a || !b} onClick={() => void add()}><Plus size={16} aria-hidden="true" /> Agregar cruce</button>
        </div>
      )}
      {notice && <p className="ok-text" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
