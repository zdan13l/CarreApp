import PageTitle from './PageTitle'
import { ArrowRight, CircleAlert, CircleCheck, Clock, Coffee, Swords, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Crest from '../../components/Crest'
import GroupRoutes from '../../components/GroupRoutes'
import InfoBox from '../../components/InfoBox'
import RingBuilder from '../../components/RingBuilder'
import Stamp from '../../components/Stamp'
import { loadBaseSeals, loadCustomSeals } from '../../lib/customSeals'
import { loadRestRounds } from '../../lib/rest'
import { ringProblem, ringSchedule, type Start } from '../../lib/rotation'
import { currentRound, formatTime, matchErrorMessage, routeOf } from '../../lib/schedule'
import { registerSealRoster } from '../../lib/seals'
import { useRealtimeReload } from '../../lib/realtime'
import { supabase } from '../../lib/supabase'
import { STATUS_LABEL, type MatchRow } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'
import StepGaps from '../../components/StepGaps'
import { gap, type Gap } from '../../lib/gaps'
import { TravelLegsView, useTravelLegs } from './TravelTimes'

interface Named {
  id: string
  name: string
  photo_path?: string | null // of a group
}

export default function Cruces() {
  const { event } = useAdmin()
  const travel = useTravelLegs(event?.id ?? '')
  const reloadLegs = travel.reload
  const [teams, setTeams] = useState<Named[]>([])
  const [bases, setBases] = useState<Named[]>([])
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [restRounds, setRestRounds] = useState<number[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eventId = event?.id

  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const [t, b, m] = await Promise.all([
      supabase.from('teams').select('id, name, photo_path').eq('event_id', eventId).order('sort_order').order('name'),
      supabase.from('bases').select('id, name').eq('event_id', eventId).order('sort_order').order('name'),
      supabase
        .from('matches')
        .select('id, round_number, base_id, team_a, team_b, status, arrived_at, finished_at')
        .eq('event_id', eventId)
        .order('round_number'),
    ])
    const [rest] = await Promise.all([loadRestRounds(eventId), loadBaseSeals(eventId), loadCustomSeals(), reloadLegs()]) // each base is shown with the seal it prints; the legs follow the schedule
    setRestRounds(rest)
    registerSealRoster((b.data ?? []).map((x) => x.id), eventId)
    setTeams(t.data ?? [])
    setBases(b.data ?? [])
    setMatches((m.data ?? []) as MatchRow[])
  }, [eventId, reloadLegs])

  useEffect(() => {
    void load()
  }, [load])

  useRealtimeReload(['matches', 'events'], load)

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
      if (restRounds?.length) await saveRest([]) // the rests belong to the schedule that is gone
      await load()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  async function saveRest(rounds: number[]) {
    if (!supabase || !eventId) return
    const { error: err } = await supabase.from('events').update({ rest_rounds: rounds }).eq('id', eventId)
    if (err) throw new Error(err.message.includes('ya tiene puntos') ? err.message : 'No se pudo guardar el descanso.')
  }

  /** Runs a change of the schedule, shows what failed and reads everything again. */
  async function change(run: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await run()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      await load()
      setBusy(false)
    }
  }

  const toggleRest = (round: number) => change(() => saveRest(restRounds?.includes(round) ? restRounds.filter((r) => r !== round) : [...(restRounds ?? []), round].sort((x, y) => x - y)))

  // the order of the circle is the order of the bases
  // With the schedule already written, moving a base makes it stale (the circle is the order of the bases): ask, and write it again from the circle.
  async function reorder(ids: string[]) {
    if (matches.length > 0) {
      const ok = await confirmDialog({ title: '¿Mover la base y borrar los cruces?', message: `El círculo cambia, así que los ${matches.length} cruces escritos ya no sirven: se borran y hay que volver a armarlos desde la ronda 1.`, confirmLabel: 'Mover y borrar los cruces', tone: 'danger', icon: 'trash' })
      if (!ok) return
    }
    await reorderBases(ids, matches.length > 0)
  }
  const reorderBases = (ids: string[], clear: boolean) =>
    change(async () => {
      if (!supabase) return
      if (clear && eventId) {
        const gone = await supabase.from('matches').delete().eq('event_id', eventId)
        if (gone.error) throw new Error('No se pudieron borrar los cruces.')
        if (restRounds?.length) await saveRest([]) // the rests belong to the schedule that is gone
      }
      const done = await Promise.all(ids.map((id, i) => supabase!.from('bases').update({ sort_order: i }).eq('id', id)))
      if (done.some((x) => x.error)) throw new Error('No se pudo guardar el orden de las bases.')
    })

  async function build(starts: Start[], rounds: number, rest: number[]) {
    if (!supabase || !eventId) return
    const planned = ringSchedule(starts, rounds)
    if (matches.length > 0 && !(await confirmDialog({ title: '¿Volver a armar el cronograma?', message: `Se borran los ${matches.length} cruces actuales y se escriben ${planned.length} nuevos.`, confirmLabel: 'Volver a armar', tone: 'danger', icon: 'trash' }))) return
    await change(async () => {
      if (!supabase) return
      const gone = await supabase.from('matches').delete().eq('event_id', eventId)
      if (gone.error) throw new Error('No se pudieron borrar los cruces.')
      const saved = await supabase.from('matches').insert(planned.map((m) => ({ ...m, event_id: eventId })))
      if (saved.error) throw new Error(matchErrorMessage(saved.error.message))
      if (restRounds !== null) await saveRest(rest)
    })
  }

  return (
    <CrucesView
      eventName={event.name}
      teams={teams}
      bases={bases}
      matches={matches}
      restRounds={restRounds}
      legs={<TravelLegsView {...travel} defaultMinutes={event.max_travel_minutes} />}
      busy={busy}
      error={error}
      started={event.phase === 'started' || event.phase === 'finished' || event.phase === 'archived'}
      onClearAll={() => void clearAll()}
      onToggleRest={(r) => void toggleRest(r)}
      onReorder={(ids) => void reorder(ids)}
      onBuild={(starts, rounds, rest) => void build(starts, rounds, rest)}
    />
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** How many cruces fit in one round: every group plays once and every base hosts one at most. */
export const roundCapacity = (teams: number, bases: number) => Math.min(Math.floor(teams / 2), bases)

/** «Aztecas», «Aztecas y Vikingos», «Aztecas, Vikingos y Faraones». */
const listOf = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names.join(''))

/** What is worth reviewing in a schedule, one line per kind of thing (none of it blocks the carrera). */
export function scheduleIssues(matches: MatchRow[], teams: Named[]): Gap[] {
  if (matches.length === 0) return [{ label: 'Todavía no hay cruces', hint: 'ármalos abajo desde la ronda 1' }]
  const rounds = matches.reduce((max, m) => Math.max(max, m.round_number), 0)
  const routes = teams.map((t) => ({ name: t.name, stops: routeOf(matches, t.id, rounds) }))
  const out: Gap[] = []
  const say = (list: typeof routes, one: string, many: string) => {
    if (list.length) out.push(gap(list.length, one, many, { names: list.map((x) => x.name) }))
  }
  const idle = (r: (typeof routes)[number]) => r.stops.filter((x) => !x.match).length
  say(routes.filter((r) => idle(r) === rounds), 'grupo no tiene ningún cruce', 'grupos no tienen ningún cruce')
  say(routes.filter((r) => idle(r) > 0 && idle(r) < rounds), 'grupo se queda sin cruce en alguna ronda', 'grupos se quedan sin cruce en alguna ronda')
  say(routes.filter((r) => r.stops.some((x) => x.repeated)), 'grupo repite base', 'grupos repiten base')
  return out
}

// The schedule of a carrera, drawn from its data: the summary on top (counts and what to review), the circle from whose round 1 the whole
// schedule is written, every round as a board with its cruces, and the route of each group through the rounds. Nothing is added by hand.
export function CrucesView({ eventName, teams, bases, matches, restRounds = null, legs, busy, error, started = false, onClearAll, onToggleRest, onReorder, onBuild }: {
  eventName: string
  teams: Named[]
  bases: Named[]
  matches: MatchRow[]
  restRounds?: number[] | null // null while migration 0067 is not applied
  legs?: ReactNode // the time of each leg (TravelLegsView): it is set here because the legs only exist once the schedule does
  busy: boolean
  error: string | null
  started?: boolean // the carrera is Iniciada (or later): the schedule is closed
  onClearAll: () => void
  onToggleRest?: (round: number) => void
  onReorder?: (baseIds: string[]) => void
  onBuild?: (starts: Start[], rounds: number, rest: number[]) => void
}) {
  const teamName = useMemo(() => new Map(teams.map((t) => [t.id, t.name])), [teams])
  const baseName = useMemo(() => new Map(bases.map((b) => [b.id, b.name])), [bases])

  const maxRound = matches.reduce((max, m) => Math.max(max, m.round_number), 0)
  const rounds = Array.from({ length: maxRound }, (_, i) => i + 1)
  const capacity = roundCapacity(teams.length, bases.length)
  const fullRounds = rounds.filter((r) => matches.filter((m) => m.round_number === r).length >= capacity && capacity > 0).length
  const live = matches.some((m) => m.status !== 'pending') ? currentRound(matches) : null
  const notEnough = teams.length < 2 || bases.length < 1
  const playing = new Set(matches.flatMap((m) => [m.team_a, m.team_b])).size

  const blocking: Gap[] = notEnough ? [{ label: 'Necesitas al menos 2 grupos y 1 base para armar cruces', hint: `hay ${plural(teams.length, 'grupo', 'grupos')} y ${plural(bases.length, 'base', 'bases')}`, blocking: true }] : []
  // the schedule is only written from round 1: while that is not possible, say why instead of asking for it
  const stuck = !notEnough && matches.length === 0 ? ringProblem(teams.length, bases.length) : null
  if (stuck) blocking.push({ label: stuck.replace(/\.$/, ''), blocking: true })
  const review = notEnough || stuck ? [] : scheduleIssues(matches, teams)
  const tone = blocking.length ? 'short' : review.length ? 'soft' : 'full'
  const starts: Start[] = matches.filter((m) => m.round_number === 1).map((m) => ({ baseId: m.base_id, clockwise: m.team_a, counter: m.team_b }))
  const locked = started || matches.some((m) => m.status !== 'pending' || m.arrived_at) // once the carrera starts, neither the order of the bases nor the cruces change

  return (
    <>
      <PageTitle step={6}>Cruces</PageTitle>
      <InfoBox icon={<Swords size={24} aria-hidden="true" />} title="¿Qué es un cruce?">
        <p>Un cruce es un enfrentamiento entre dos grupos en una base, dentro de una ronda. Las bases forman un círculo: de cada una salen dos grupos, uno en sentido horario y otro en antihorario, así que con la ronda 1 se arman las demás.</p>
        <p>En una ronda de descanso no hay barra ni minijuego: en todas las bases solo se juega la pregunta.</p>
        <p>Ningún par de grupos se enfrenta dos veces, cada grupo juega una vez por ronda y cada base atiende un cruce por ronda: el cronograma que arma la app ya lo cumple.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${tone}`} aria-label="El cronograma de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Cronograma de {eventName}</span>
          <strong className="step-hero-title">{plural(matches.length, 'cruce', 'cruces')} en {plural(maxRound, 'ronda', 'rondas')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Grupos que juegan</dt><dd>{playing}<small>/{teams.length}</small></dd></div>
          <div><dt>Rondas llenas</dt><dd>{fullRounds}<small>/{maxRound}</small></dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {blocking.length + review.length === 0 ? (
            <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Sin observaciones: todos juegan, no descansan y no repiten base.</p>
          ) : (
            <StepGaps gaps={[...blocking, ...review]} />
          )}
        </div>
      </section>

      {!notEnough && (
        <RingBuilder
          key={`${bases.map((b) => b.id).sort().join()}|${teams.length}|${starts.map((x) => `${x.baseId}${x.clockwise}${x.counter}`).sort().join()}|${maxRound}|${restRounds?.join()}`}
          teams={teams}
          bases={bases}
          initial={starts}
          initialRounds={maxRound}
          initialRest={restRounds ?? []}
          scheduled={matches.length}
          canRest={restRounds !== null}
          locked={locked}
          busy={busy}
          onReorder={(ids) => onReorder?.(ids)}
          onBuild={(at, rounds, rest) => onBuild?.(at, rounds, rest)}
        />
      )}

      {!notEnough && (
        <section className="config-section" aria-labelledby="cr-rounds">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Swords size={20} /></span>
            <h2 id="cr-rounds">Rondas</h2>
            <span className="badge">{maxRound}</span>
            {matches.length > 0 && !locked && (
              <button type="button" className="ghost cr-action wipe" disabled={busy} onClick={onClearAll}>
                <span aria-hidden="true"><Trash2 size={15} /></span> Borrar todos los cruces
              </button>
            )}
          </header>
          {restRounds === null && <p className="muted config-note">Para marcar rondas de descanso falta aplicar el SQL 0067.</p>}
          {matches.length === 0 ? (
            <p className="card round-empty">Todavía no hay rondas: ármalas arriba, en «Salida de cada base».</p>
          ) : (
            <ul className="round-grid">
              {rounds.map((r) => (
                <li key={r}>
                  <RoundCard
                    round={r}
                    matches={matches.filter((m) => m.round_number === r)}
                    teams={teams}
                    teamName={teamName}
                    baseName={baseName}
                    busy={busy}
                    capacity={capacity}
                    live={live === r}
                    rest={restRounds?.includes(r)}
                    onToggleRest={restRounds === null || locked ? undefined : () => onToggleRest?.(r)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {!notEnough && matches.length > 0 && <GroupRoutes teams={teams} matches={matches} rounds={maxRound} baseName={baseName} restRounds={restRounds ?? []} />}

      {!notEnough && matches.length > 0 && legs && (
        <section className="config-section" aria-labelledby="cr-legs">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Clock size={20} /></span>
            <h2 id="cr-legs">Alertas de demora</h2>
          </header>
          {legs}
        </section>
      )}

      <aside className="card seal-more">
        <span className="seal-more-icon" aria-hidden="true"><Swords size={22} /></span>
        <div className="seal-more-text">
          <strong>¿Falta un grupo o una base?</strong>
          <small>Los grupos y las bases de los cruces son los de los pasos 3 y 4. Agrégalos allá y vuelve a armar las rondas aquí.</small>
        </div>
        <div className="seal-more-links">
          <Link to="../grupos" className="btn-like">Ir a Grupos <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link to="../bases" className="btn-like">Ir a Bases <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </aside>
    </>
  )
}

/** One round of the schedule, only to be read (it is written from round 1): its cruces and, in the head, whether it is a rest. */
export function RoundCard({ round, matches, teams, teamName, baseName, busy = false, capacity, live = false, rest = false, onToggleRest }: {
  round: number
  matches: MatchRow[]
  teams: Named[]
  teamName: Map<string, string>
  baseName: Map<string, string>
  busy?: boolean
  capacity?: number // how many cruces fit in a round; none: not shown
  live?: boolean // the round being played now
  rest?: boolean // only the question is played in this round
  onToggleRest?: () => void // none while there is no such thing as a rest (0067 not applied)
}) {
  const used = new Set(matches.flatMap((m) => [m.team_a, m.team_b]))
  const without = teams.filter((t) => !used.has(t.id))
  const side = (id: string) => (
    <span className="match-side">
      <Crest name={teamName.get(id)} photoPath={teams.find((t) => t.id === id)?.photo_path} size="sm" />
      <span className="match-names">{teamName.get(id)}</span>
    </span>
  )

  return (
    <section className={`card round-card${capacity === undefined ? '' : matches.length >= capacity && capacity > 0 ? ' full' : ' short'}${live ? ' live' : ''}${rest ? ' rest' : ''}`}>
      <header className="round-head">
        <h2>Ronda {round}</h2>
        {live && <span className="badge ok live">En juego</span>}
        <span className="badge">{capacity === undefined ? plural(matches.length, 'cruce', 'cruces') : `${matches.length}/${capacity} cruces`}</span>
        {onToggleRest && (
          <button type="button" className="chip-btn round-rest-toggle" disabled={busy} aria-pressed={rest} onClick={onToggleRest}>
            <Coffee size={15} aria-hidden="true" /> {rest ? 'Descanso' : 'Marcar descanso'}
          </button>
        )}
      </header>
      {rest && <p className="round-pause">Ronda de descanso: en todas las bases solo se juega la pregunta.</p>}
      <ul className="match-grid">
        {matches.map((m) => (
          <li key={m.id} className={`match-ticket ${m.status}`}>
            <Stamp seed={m.base_id} name={baseName.get(m.base_id) ?? ''} round={0} state="stamped" size={40} straight />
            <div className="match-body">
              <strong className="match-base">{baseName.get(m.base_id)}</strong>
              <div className="match-versus">
                {side(m.team_a)}
                <b aria-label="contra">vs</b>
                {side(m.team_b)}
              </div>
              {(m.status !== 'pending' || m.arrived_at) && (
                <p className="match-state">
                  <span className={`badge ${m.status === 'finished' ? 'ok' : m.status === 'in_progress' ? 'ok live' : ''}`}>{STATUS_LABEL[m.status]}</span>
                  {m.arrived_at && <small className="muted">Llegaron a las {formatTime(m.arrived_at)}</small>}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {without.length > 0 && (
        <p className="round-rest">
          <CircleAlert size={15} aria-hidden="true" /> Sin cruce en esta ronda: {listOf(without.map((t) => t.name))}
        </p>
      )}
    </section>
  )
}
