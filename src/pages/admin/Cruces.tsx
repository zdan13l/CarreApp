import PageTitle from './PageTitle'
import { ArrowRight, CircleAlert, CircleCheck, Coffee, Plus, Route, Swords, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ChoicePicker from '../../components/ChoicePicker'
import Crest from '../../components/Crest'
import InfoBox from '../../components/InfoBox'
import RingBuilder from '../../components/RingBuilder'
import Stamp from '../../components/Stamp'
import { loadBaseSeals, loadCustomSeals } from '../../lib/customSeals'
import { loadRestRounds } from '../../lib/rest'
import { ringSchedule, type Start } from '../../lib/rotation'
import { currentRound, formatTime, matchErrorMessage, routeOf } from '../../lib/schedule'
import { registerSealRoster } from '../../lib/seals'
import { useRealtimeReload } from '../../lib/realtime'
import { supabase } from '../../lib/supabase'
import { STATUS_LABEL, type MatchRow } from '../../types'
import { errMsg, useAdmin } from './AdminContext'
import { confirmDialog } from '../../lib/dialog'

interface Named {
  id: string
  name: string
  photo_path?: string | null // of a group
}

export default function Cruces() {
  const { event } = useAdmin()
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
    const [rest] = await Promise.all([loadRestRounds(eventId), loadBaseSeals(eventId), loadCustomSeals()]) // each base is shown with the seal it prints
    setRestRounds(rest)
    registerSealRoster((b.data ?? []).map((x) => x.id), eventId)
    setTeams(t.data ?? [])
    setBases(b.data ?? [])
    setMatches((m.data ?? []) as MatchRow[])
  }, [eventId])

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
  const reorder = (ids: string[]) =>
    change(async () => {
      if (!supabase) return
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
      eventId={event.id}
      eventName={event.name}
      teams={teams}
      bases={bases}
      matches={matches}
      restRounds={restRounds}
      busy={busy}
      error={error}
      onChange={load}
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
export function scheduleIssues(matches: MatchRow[], teams: Named[]): string[] {
  if (matches.length === 0) return ['Todavía no hay cruces: ármalos abajo desde la ronda 1.']
  const rounds = matches.reduce((max, m) => Math.max(max, m.round_number), 0)
  const routes = teams.map((t) => ({ name: t.name, stops: routeOf(matches, t.id, rounds) }))
  const out: string[] = []
  const say = (list: typeof routes, one: string, many: string) => {
    if (list.length) out.push(`${listOf(list.map((x) => x.name))} ${list.length === 1 ? one : many}.`)
  }
  const idle = (r: (typeof routes)[number]) => r.stops.filter((x) => !x.match).length
  say(routes.filter((r) => idle(r) === rounds), 'no tiene ningún cruce', 'no tienen ningún cruce')
  say(routes.filter((r) => idle(r) > 0 && idle(r) < rounds), 'se queda sin cruce en alguna ronda', 'se quedan sin cruce en alguna ronda')
  say(routes.filter((r) => r.stops.some((x) => x.repeated)), 'repite base', 'repiten base')
  return out
}

// The schedule of a carrera, drawn from its data: the summary on top (counts and what to review), the circle from whose round 1 the whole
// schedule is written, every round as a board with its cruces (and the form to add one), and the route of each group through the rounds.
export function CrucesView({ eventId, eventName, teams, bases, matches, restRounds = null, busy, error, onChange, onClearAll, onToggleRest, onReorder, onBuild }: {
  eventId: string
  eventName: string
  teams: Named[]
  bases: Named[]
  matches: MatchRow[]
  restRounds?: number[] | null // null while migration 0067 is not applied
  busy: boolean
  error: string | null
  onChange: () => Promise<void>
  onClearAll: () => void
  onToggleRest?: (round: number) => void
  onReorder?: (baseIds: string[]) => void
  onBuild?: (starts: Start[], rounds: number, rest: number[]) => void
}) {
  const [extraRounds, setExtraRounds] = useState(0)
  const teamName = useMemo(() => new Map(teams.map((t) => [t.id, t.name])), [teams])
  const baseName = useMemo(() => new Map(bases.map((b) => [b.id, b.name])), [bases])

  const maxRound = matches.reduce((max, m) => Math.max(max, m.round_number), 0)
  const roundCount = Math.max(maxRound, extraRounds, 1)
  const rounds = Array.from({ length: roundCount }, (_, i) => i + 1)
  const capacity = roundCapacity(teams.length, bases.length)
  const fullRounds = rounds.filter((r) => matches.filter((m) => m.round_number === r).length >= capacity && capacity > 0).length
  const live = matches.some((m) => m.status !== 'pending') ? currentRound(matches) : null
  const notEnough = teams.length < 2 || bases.length < 1
  const playing = new Set(matches.flatMap((m) => [m.team_a, m.team_b])).size

  const blocking = notEnough ? [`Necesitas al menos 2 grupos y 1 base para armar cruces (hay ${plural(teams.length, 'grupo', 'grupos')} y ${plural(bases.length, 'base', 'bases')}).`] : []
  const review = notEnough ? [] : scheduleIssues(matches, teams)
  const tone = blocking.length ? 'short' : review.length ? 'soft' : 'full'
  const starts: Start[] = matches.filter((m) => m.round_number === 1).map((m) => ({ baseId: m.base_id, clockwise: m.team_a, counter: m.team_b }))
  const locked = matches.some((m) => m.status !== 'pending' || m.arrived_at)

  return (
    <>
      <PageTitle step={5}>Cruces</PageTitle>
      <InfoBox icon={<Swords size={24} aria-hidden="true" />} title="¿Qué es un cruce?">
        <p>Un cruce es un enfrentamiento entre dos grupos en una base, dentro de una ronda. Las bases forman un círculo: de cada una salen dos grupos, uno en sentido horario y otro en antihorario, así que con la ronda 1 se arman las demás.</p>
        <p>En una ronda de descanso no hay barra ni minijuego: en todas las bases solo se juega la pregunta.</p>
        <p>Cada pareja de grupos solo puede enfrentarse una vez, un grupo juega una sola vez por ronda y una base atiende un solo cruce por ronda: la app no deja romper estas reglas.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}

      <section className={`card step-hero ${tone}`} aria-label="El cronograma de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Cronograma de {eventName}</span>
          <strong className="step-hero-title">{plural(matches.length, 'cruce', 'cruces')} en {plural(maxRound, 'ronda', 'rondas')}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>Enfrentamientos posibles</dt><dd>{matches.length}<small>/{(teams.length * (teams.length - 1)) / 2}</small></dd></div>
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
            <span className="badge">{roundCount}</span>
            {matches.length > 0 && <button className="ghost danger config-head-action" disabled={busy} onClick={onClearAll}><Trash2 size={16} aria-hidden="true" /> Borrar todos los cruces</button>}
          </header>
          <p className="muted config-note">En cada ronda caben {plural(capacity, 'cruce', 'cruces')}: cada grupo juega una vez y cada base atiende uno.</p>
          {restRounds === null && <p className="muted config-note">Para marcar rondas de descanso falta aplicar el SQL 0067.</p>}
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
                  rest={restRounds?.includes(r)}
                  onToggleRest={restRounds === null ? undefined : () => onToggleRest?.(r)}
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

      {!notEnough && matches.length > 0 && (
        <section className="config-section" aria-labelledby="cr-routes">
          <header className="config-section-head">
            <span className="config-section-icon" aria-hidden="true"><Route size={20} /></span>
            <h2 id="cr-routes">Recorrido de cada grupo</h2>
            <span className="badge">{teams.length}</span>
          </header>
          <ul className="route-list">
            {teams.map((t) => (
              <li key={t.id} className="card route-card" aria-label={`Recorrido de ${t.name}`}>
                <div className="route-team">
                  <Crest name={t.name} photoPath={t.photo_path} />
                  <strong>{t.name}</strong>
                </div>
                <ol className="route-stops">
                  {routeOf(matches, t.id, maxRound).map((x) => (
                    <li key={x.round} className={`route-stop${x.match ? (x.repeated ? ' repeated' : '') : ' idle'}${restRounds?.includes(x.round) ? ' pause' : ''}`}>
                      <small>Ronda {x.round}{restRounds?.includes(x.round) ? ' · Descanso' : ''}</small>
                      {x.match ? (
                        <>
                          <strong>{baseName.get(x.match.base_id)}</strong>
                          <span>vs {teamName.get(x.rival!)}</span>
                          {x.repeated && <em>Repite base</em>}
                        </>
                      ) : (
                        <strong>Sin cruce</strong>
                      )}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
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
  rest = false,
  onToggleRest,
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
  rest?: boolean // only the question is played in this round
  onToggleRest?: () => void // none while there is no such thing as a rest (0067 not applied)
  onChange: () => Promise<void>
}) {
  const [baseId, setBaseId] = useState('')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const usedTeams = new Set(matches.flatMap((m) => [m.team_a, m.team_b]))
  const usedBases = new Set(matches.map((m) => m.base_id))
  const freeTeams = teams.filter((t) => !usedTeams.has(t.id))
  const freeBases = bases.filter((x) => !usedBases.has(x.id))

  // Rivals that team A has not faced yet (in any round).
  const played = new Set(
    allMatches.filter((m) => m.team_a === a || m.team_b === a).flatMap((m) => [m.team_a, m.team_b]),
  )
  const rivals = freeTeams.filter((t) => t.id !== a && !played.has(t.id))
  // who of the two chosen has already been at the chosen base (allowed, but worth knowing before adding it)
  const again = [a, b].filter((id) => id && baseId && allMatches.some((m) => m.base_id === baseId && (m.team_a === id || m.team_b === id)))
  const canAdd = freeBases.length > 0 && freeTeams.length >= 2
  const waiting = canAdd && matches.length > 0 // somebody still without a cruce, and a base free for them
  const photoOf = (id: string) => teams.find((t) => t.id === id)?.photo_path
  const seal = (id: string, name: string, size: number) => <Stamp seed={id} name={name} round={0} state="stamped" size={size} straight />
  const side = (id: string) => (
    <span className="match-side">
      <Crest name={teamName.get(id)} photoPath={photoOf(id)} size="lg" />
      <span className="match-names">{teamName.get(id)}</span>
    </span>
  )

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
    <section className={`card round-card${capacity === undefined ? '' : matches.length >= capacity && capacity > 0 ? ' full' : ' short'}${live ? ' live' : ''}${rest ? ' rest' : ''}`}>
      <header className="round-head">
        <h2>Ronda {round}</h2>
        {live && <span className="badge ok live">En juego</span>}
        <span className="badge">{capacity === undefined ? (matches.length === 1 ? '1 cruce' : `${matches.length} cruces`) : `${matches.length}/${capacity} cruces`}</span>
        {onToggleRest && (
          <button type="button" className="chip-btn round-rest-toggle" disabled={disabled} aria-pressed={rest} onClick={onToggleRest}>
            <Coffee size={15} aria-hidden="true" /> {rest ? 'Descanso' : 'Marcar descanso'}
          </button>
        )}
      </header>
      {rest && <p className="round-pause">Ronda de descanso: en todas las bases solo se juega la pregunta.</p>}
      <ul className="match-grid">
        {matches.map((m) => (
          <li key={m.id} className={`match-ticket ${m.status}`}>
            <div className="match-base">
              {seal(m.base_id, baseName.get(m.base_id) ?? '', 52)}
              <strong>{baseName.get(m.base_id)}</strong>
              <button className="ghost danger icon-btn" disabled={disabled} onClick={() => void remove(m)} aria-label="Borrar cruce" title="Borrar cruce"><Trash2 size={18} /></button>
            </div>
            <div className="match-versus">
              {side(m.team_a)}
              <b aria-label="contra">VS</b>
              {side(m.team_b)}
            </div>
            {(m.status !== 'pending' || m.arrived_at) && (
              <p className="match-state">
                <span className={`badge ${m.status === 'finished' ? 'ok' : m.status === 'in_progress' ? 'ok live' : ''}`}>{STATUS_LABEL[m.status]}</span>
                {m.arrived_at && <small className="muted">Llegaron a las {formatTime(m.arrived_at)}</small>}
              </p>
            )}
          </li>
        ))}
        {canAdd && (
          <li className="match-ticket new">
            <div className="add-match">
              <strong className="add-match-title">Nuevo cruce</strong>
              <ChoicePicker label="Base" eyebrow={`Ronda ${round}`} title="Nuevo cruce" value={baseId} empty="Elige la base" disabled={disabled} choices={freeBases.map((x) => ({ id: x.id, name: x.name, art: seal(x.id, x.name, 40) }))} onPick={setBaseId} />
              <ChoicePicker label="Primer grupo" eyebrow={`Ronda ${round}`} title="Nuevo cruce" value={a} empty="Elige el grupo" disabled={disabled} choices={freeTeams.map((t) => ({ id: t.id, name: t.name, art: <Crest name={t.name} photoPath={t.photo_path} /> }))} onPick={(id) => { setA(id); setB('') }} />
              <ChoicePicker label="Rival" eyebrow={`Ronda ${round}`} title="Nuevo cruce" value={b} empty={!a ? 'Primero el otro grupo' : rivals.length === 0 ? 'Sin rivales nuevos' : 'Elige el rival'} disabled={disabled || !a} choices={freeTeams.filter((t) => t.id !== a).map((t) => ({ id: t.id, name: t.name, art: <Crest name={t.name} photoPath={t.photo_path} />, note: played.has(t.id) ? 'Ya se enfrentaron' : undefined, disabled: played.has(t.id) }))} onPick={setB} />
              {again.length > 0 && <small className="add-match-again" role="status">{listOf(again.map((id) => teamName.get(id) ?? ''))} ya {again.length === 1 ? 'pasó' : 'pasaron'} por {baseName.get(baseId)}.</small>}
              <button disabled={disabled || !baseId || !a || !b} onClick={() => void add()}><Plus size={16} aria-hidden="true" /> Agregar cruce</button>
            </div>
          </li>
        )}
      </ul>
      {matches.length > 0 && freeTeams.length > 0 && (
        <p className="round-rest">
          <CircleAlert size={15} aria-hidden="true" /> {waiting ? 'Sin cruce todavía' : 'Sin cruce en esta ronda'}: {listOf(freeTeams.map((t) => t.name))}
          {waiting && <> · {freeBases.length === 1 ? 'Base libre' : 'Bases libres'}: {listOf(freeBases.map((x) => x.name))}</>}
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
