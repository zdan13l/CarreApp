import { Ban, BellRing, BookOpen, Check, CircleHelp, ClipboardCheck, Flag, MapPin, Send, Trophy, Users, UsersRound, Shuffle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import AppShell from '../components/AppShell'
import { AlertBanner } from '../components/Alerts'
import { sendMatchAlert } from '../components/DelaysPanel'
import BaseLocationEditor from '../components/BaseLocationEditor'
import BottomNav, { type NavTab } from '../components/BottomNav'
import Crest from '../components/Crest'
import Stamp from '../components/Stamp'
import PhotoField from '../components/PhotoField'
import NoActiveCarrera from '../components/NoActiveCarrera'
import LoadFailed from '../components/LoadFailed'
import BaseSealCard from '../components/BaseSealCard'
import TeamDialog from '../components/TeamDialog'
import TeamNames from '../components/TeamNames'
import { useAuth } from '../lib/auth'
import { serverNow } from '../lib/clock'
import { disableSound, useManualAlerts, useNow } from '../lib/alerts'
import { disablePush } from '../lib/push'
import { clockText, legInfo, legRemainingSec, type LegInfo, type TimedMatch } from '../lib/delays'
import { airportCode, flightCodes } from '../lib/flight'
import { itemsOf, loadRestRounds } from '../lib/rest'
import { registerSealRoster, sealInkVar } from '../lib/seals'
import { loadBaseSeals } from '../lib/customSeals'
import { useTravelTimes } from '../lib/travel'
import { useRealtimeReload } from '../lib/realtime'
import { photoUrl, uploadPhoto } from '../lib/storage'
import { supabase } from '../lib/supabase'
import {
  ITEM_LABEL,
  STATUS_LABEL,
  infoOf,
  type BaseQuestion,
  type InfoEmbed,
  type MatchScore,
  type MatchStatus,
  type ScoreItem,
} from '../types'
import { confirmDialog } from '../lib/dialog'
import PhaseBanner from '../components/PhaseBanner'
import Tutorial from '../components/Tutorial'
import { baseTutorial } from '../lib/tutorials'
import type { EventPhase } from '../types'

interface BaseEvent {
  max_travel_minutes: number
  phase: EventPhase
  started_at: string | null
}

interface MyBase {
  id: string
  name: string
  location_photo_path: string | null
  lat: number | null
  lng: number | null
  base_details: InfoEmbed
  event_id: string
  base_questions: BaseQuestion[]
  events: BaseEvent | BaseEvent[]
}

export interface BaseMatch {
  id: string
  round_number: number
  team_a: string
  team_b: string
  status: MatchStatus
  arrived_at: string | null
  match_scores: MatchScore[]
}

export interface Team {
  id: string
  name: string
  photo_path: string | null
}

type Tab = 'ronda' | 'resultados' | 'base'
const ICON = { size: 22, strokeWidth: 1.9, 'aria-hidden': true } as const
const TABS: NavTab<Tab>[] = [
  { id: 'ronda', label: 'Ronda', icon: <Flag {...ICON} /> },
  { id: 'resultados', label: 'Resultados', icon: <Trophy {...ICON} /> },
  { id: 'base', label: 'Mi base', icon: <MapPin {...ICON} /> },
]

// Every base prints its stamp in one ink (drawn from its id, like the stamp itself): that ink is the accent of the whole screen.
const inkStyle = (baseId: string) => ({ '--base-ink': sealInkVar(baseId) }) as CSSProperties

export default function BaseHome() {
  const { profile } = useAuth()
  const [tab, setTab] = useState<Tab>('ronda')
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd') // which way the page slides when the tab changes
  const [base, setBase] = useState<MyBase | null>(null)
  const [matches, setMatches] = useState<BaseMatch[]>([])
  const [teams, setTeams] = useState<Map<string, Team>>(new Map())
  const [eventMatches, setEventMatches] = useState<TimedMatch[]>([]) // every match, to know when teams left their previous base
  const [baseNames, setBaseNames] = useState<Map<string, string>>(new Map()) // where each group comes from
  const [loading, setLoading] = useState(true)
  const [viewTeam, setViewTeam] = useState<string | null>(null) // the group whose photo is open in big
  const [rotations, setRotations] = useState<{ id: string; round_number: number; created_at: string }[]>([]) // rounds the coordinator said can rotate (0029)
  const [rotated, setRotated] = useState<Set<string>>(new Set()) // the rotations this base already confirmed
  const [restRounds, setRestRounds] = useState<number[]>([]) // rounds where only the question is played (0067)
  const [rotating, setRotating] = useState(false)
  const [justReleased, setJustReleased] = useState<string | null>(null) // the rotation just confirmed: its card stays a moment with the three steps complete
  const [tour, setTour] = useState<{ from: Tab } | null>(null) // the tutorial is open (and the tab to come back to)
  const [rotationError, setRotationError] = useState<string | null>(null)
  const [loadFailed, setLoadFailed] = useState(false) // the last request failed (network), which is not the same as having no Carrera

  const userId = profile?.id

  const loadSeq = useRef(0) // only the newest load may touch the screen: bursts of realtime reloads can answer out of order
  const load = useCallback(async () => {
    if (!supabase || !userId) return
    const seq = ++loadSeq.current
    // The base this inductor staffs in the ACTIVE Carrera.
    const sb = supabase
    const readBase = (withAnswers: boolean) =>
      withAnswers
        ? sb
            .from('bases')
            .select(
              'id, name, location_photo_path, lat, lng, event_id, base_details(info), base_questions(position, question, answer), base_staff!inner(user_id), events!inner(is_active, max_travel_minutes, phase, started_at)',
            )
            .eq('base_staff.user_id', userId)
            .eq('events.is_active', true)
            .maybeSingle()
        : sb
            .from('bases')
            .select(
              'id, name, location_photo_path, lat, lng, event_id, base_details(info), base_questions(position, question), base_staff!inner(user_id), events!inner(is_active, max_travel_minutes, phase, started_at)',
            )
            .eq('base_staff.user_id', userId)
            .eq('events.is_active', true)
            .maybeSingle()
    let { data: b, error: baseErr } = await readBase(true)
    if (baseErr && /answer|column|schema cache/i.test(baseErr.message)) ({ data: b, error: baseErr } = await readBase(false)) // migration 0030 is not applied yet
    if (seq !== loadSeq.current) return
    if (baseErr) {
      setLoadFailed(true) // a network error is not "no active Carrera": say so (or keep what is on screen) until the next refresh
      return
    }
    if (!b) {
      setLoadFailed(false)
      setBase(null)
      return
    }
    const [m, t, all, bs, rot, ack, , rests] = await Promise.all([
      supabase
        .from('matches')
        .select('id, round_number, team_a, team_b, status, arrived_at, match_scores(item, winner_team_id, voided)')
        .eq('base_id', b.id)
        .order('round_number'),
      supabase.from('teams').select('id, name, photo_path').eq('event_id', b.event_id),
      supabase
        .from('matches')
        .select('id, round_number, base_id, team_a, team_b, status, arrived_at, finished_at')
        .eq('event_id', b.event_id),
      supabase.from('bases').select('id, name').eq('event_id', b.event_id),
      supabase.from('round_rotations').select('id, round_number, created_at').eq('event_id', b.event_id),
      supabase.from('rotation_acks').select('rotation_id').eq('base_id', b.id),
      loadBaseSeals(b.event_id), // the seal each base prints (0060)
      loadRestRounds(b.event_id),
    ])
    if (seq !== loadSeq.current) return
    if (m.error || t.error || all.error) return // keep what is on screen on a failed request
    // everything is applied in one go, so the screen never shows a half-updated state (scored but no rotation yet, and so on)
    setLoadFailed(false)
    setBase(b as MyBase)
    setRestRounds(rests ?? [])
    setEventMatches((all.data ?? []) as TimedMatch[])
    if (!bs.error) registerSealRoster((bs.data ?? []).map((x) => x.id as string), b.event_id)
    if (!bs.error) setBaseNames(new Map((bs.data ?? []).map((x) => [x.id as string, x.name as string])))
    setMatches((m.data ?? []) as BaseMatch[])
    setTeams(new Map((t.data ?? []).map((x) => [x.id, x])))
    if (!rot.error) {
      setRotations((rot.data ?? []) as { id: string; round_number: number; created_at: string }[])
      if (!ack.error) setRotated(new Set((ack.data ?? []).map((x) => x.rotation_id as string)))
    }
  }, [userId])

  useEffect(() => {
    void load().finally(() => setLoading(false))
  }, [load])

  // Live refresh when scores change (another inductor of the same base, or a correction).
  // `matches` is followed through two filters instead of whole: the cruces of THIS base, and every cruce that FINISHES (the groups that walk here start their
  // clock when their previous match, at another base, ends). A change in a cruce of another base that is not its end no longer reaches this phone (the
  // 20 s refresh covers it); a filter takes one column, so one entry each.
  useRealtimeReload(['match_scores', 'bases', 'events', 'round_rotations', 'rotation_acks', ...(base ? [{ table: 'matches', filter: `base_id=eq.${base.id}` }, { table: 'matches', filter: 'status=eq.finished' }] : [])], load, 1500)

  const current = useMemo(() => matches.find((m) => m.status !== 'finished'), [matches])
  const finished = matches.filter((m) => m.status === 'finished')
  // After scoring a match the groups rotate to their next base: it waits for the coordinator's word, then the base confirms it let them go.
  const lastFinished = finished[finished.length - 1]
  const rotation = lastFinished ? rotations.find((r) => r.round_number === lastFinished.round_number) : undefined
  // only once the three stages of that match are scored (a voided one counts: the coordinator decided it was not played)
  const showRotation = Boolean(lastFinished && lastFinished.match_scores.length >= itemsOf(restRounds.includes(lastFinished.round_number)).length && current && current.arrived_at === null)
  // the groups are let go once: until then the rotation button is the ONLY thing on the Ronda tab; right after, the next match starts with its clock
  const rotationPending = showRotation && (!(rotation && rotated.has(rotation.id)) || (rotation !== undefined && justReleased === rotation.id))
  // who plays here next: while the groups are being let go it is the match about to start, otherwise the one after the current
  const upcoming = rotationPending ? current : current ? matches.find((m) => m.round_number > current.round_number && m.status !== 'finished') : undefined
  const codes = useMemo(() => flightCodes([...teams.values()]), [teams]) // the "flight" of each group, as the runners see it

  const events = base?.events
  const ev = Array.isArray(events) ? events[0] : events
  const maxMinutes = ev?.max_travel_minutes ?? 10
  const phase: EventPhase = ev?.phase ?? 'started'
  const startedAt = ev?.started_at ? new Date(ev.started_at).getTime() : null
  const locked = phase !== 'started'
  // when the Carrera is over the sound and the notifications of this phone are turned off (nothing odd rings afterwards)
  useEffect(() => {
    if (phase !== 'finished') return
    disableSound()
    void disablePush().catch(() => {})
  }, [phase]) // the buttons only work while the Carrera is Iniciada (the database says the same)
  const rotationTimes = useMemo(() => new Map(rotations.map((r) => [r.round_number, new Date(r.created_at).getTime()])), [rotations])
  const travel = useTravelTimes(base?.event_id)
  const fromCoordinator = useManualAlerts(matches.map((m) => m.id), 'base', undefined, phase === 'started') // rings the phone while it is fresh

  // Where each group of the match comes from and how long it still has to get here (its own leg time, or the Carrera's maximum).
  const legsOf = (m: BaseMatch): Record<string, LegInfo> => ({
    [m.team_a]: legInfo(eventMatches, m.id, m.team_a, maxMinutes, travel, rotationTimes, phase === 'started' ? startedAt : null),
    [m.team_b]: legInfo(eventMatches, m.id, m.team_b, maxMinutes, travel, rotationTimes, phase === 'started' ? startedAt : null),
  })

  const goTab = (t: Tab) => {
    setDir(TABS.findIndex((x) => x.id === t) >= TABS.findIndex((x) => x.id === tab) ? 'fwd' : 'back')
    setTab(t)
  }

  async function confirmRotation() {
    if (!supabase || !base || !rotation || !lastFinished) return
    const names = [teams.get(lastFinished.team_a)?.name, teams.get(lastFinished.team_b)?.name].filter((n): n is string => Boolean(n))
    if (!(await confirmDialog({ title: '¿Ya dejaste ir a los dos grupos?', details: names, confirmLabel: 'Sí, ya se fueron', icon: 'check' }))) return
    setRotating(true)
    setRotationError(null)
    const { error: err } = await supabase.from('rotation_acks').insert({ rotation_id: rotation.id, base_id: base.id })
    if (err && !/duplicate|unique/i.test(err.message)) setRotationError(friendlyError(err.message, 'No se pudo confirmar. Revisa tu conexión e inténtalo de nuevo.'))
    await load()
    if (!err || /duplicate|unique/i.test(err.message)) {
      setJustReleased(rotation.id)
      window.setTimeout(() => setJustReleased(null), 2600)
    }
    setRotating(false)
  }

  return (
    <AppShell
      title={tab === 'ronda' ? 'Mi base' : TABS.find((t) => t.id === tab)?.label ?? 'Mi base'}
      showTitle={tab === 'ronda'}
      alerts={Boolean(base)}
    >
      {loading ? (
        <p className="loading">Cargando…</p>
      ) : !base ? (
        loadFailed ? <LoadFailed onRetry={() => void load()} /> : <NoActiveCarrera role="base" />
      ) : (
        <div className="base-view" style={inkStyle(base.id)}>
          <PhaseBanner phase={phase} onTutorial={tab === 'ronda' ? () => setTour({ from: tab }) : undefined} compact={tab !== 'ronda'} />
          {fromCoordinator.alerts.map((a) => (
            <AlertBanner key={a.id} title="Aviso del coordi" dismissLabel="Entendido" onDismiss={() => fromCoordinator.dismiss(a.id)}>
              {a.message}
            </AlertBanner>
          ))}
          <div key={tab} className={`tab-view ${dir}`}>
            {tab === 'ronda' && (
              <>
                <BaseTicket name={base.name} photoPath={base.location_photo_path} sealed={finished.length} />
                {matches.length === 0 && <p className="warn">El coordi aún no ha programado cruces para tu base.</p>}
                {rotationPending && lastFinished ? (
                  <RotationCard
                    state={rotation && rotated.has(rotation.id) ? 'done' : rotation ? 'ready' : 'waiting'}
                    names={[teams.get(lastFinished.team_a)?.name, teams.get(lastFinished.team_b)?.name].filter((n): n is string => Boolean(n))}
                    busy={rotating}
                    locked={locked}
                    error={rotationError}
                    onConfirm={() => void confirmRotation()}
                    rest={restRounds.includes(lastFinished.round_number)}
                  />
                ) : (
                  current && <MatchCard key={current.id} match={current} teams={teams} onSent={load} eventId={base.event_id} base={base} codes={codes} legs={legsOf(current)} baseNames={baseNames} locked={locked} rest={restRounds.includes(current.round_number)} />
                )}
                {upcoming && <NextRound match={upcoming} teams={teams} rest={restRounds.includes(upcoming.round_number)} />}
                {current === undefined && matches.length > 0 && <ClosedDesk name={base.name} sealed={finished.length} />}
              </>
            )}

            {tab === 'resultados' && (
              <>
                <BaseTicket name={base.name} photoPath={base.location_photo_path} sealed={finished.length} />
                <section className="top-others" aria-label="Equipos de la carrera">
                  <h2 className="title-tag">
                    <Users size={18} aria-hidden="true" />
                    Equipos de la carrera
                    <b className="num">{teams.size}</b>
                  </h2>
                  <div className="card">
                    <TeamNames teams={[...teams.values()]} onSelect={setViewTeam} />
                  </div>
                </section>
                <section className="top-others" aria-label="Cruces de tu base">
                  <h2 className="title-tag">
                    <ClipboardCheck size={18} aria-hidden="true" />
                    Cruces de tu base
                    <b className="num">{finished.length}</b>
                  </h2>
                  <div className="card">
                    {finished.length === 0 && <p className="muted">Todavía no has terminado ningún cruce.</p>}
                    <CrucesList finished={finished} teams={teams} restRounds={restRounds} />
                  </div>
                </section>
              </>
            )}

            {tab === 'base' && <MyBaseTab base={base} onChanged={load} locked={phase === 'finished'} />}
          </div>

          {viewTeam && teams.get(viewTeam) && <TeamDialog name={teams.get(viewTeam)!.name} photoPath={teams.get(viewTeam)!.photo_path} usernames={[]} onClose={() => setViewTeam(null)} />}

          <BottomNav
            tabs={TABS}
            active={tab}
            transition={false}
            onChange={goTab}
          />
          {tour && (
            <Tutorial
              steps={baseTutorial()}
              onTab={(t) => goTab(t as Tab)}
              onClose={() => {
                goTab(tour.from)
                setTour(null)
              }}
            />
          )}
        </div>
      )}
    </AppShell>
  )
}

// The inductor is the immigration officer of the Carrera: this is the counter. A boarding pass in the navy blue (the same as the runners'
// passenger ticket) with the photo and name of the base; on the stub, how many visas it has stamped so far.
export function BaseTicket({ name, photoPath, sealed }: { name: string; photoPath: string | null; sealed: number }) {
  const url = photoUrl(photoPath)
  return (
    <div className="tc-wrap">
      <section className="tc base-ticket" role="status" aria-label={`Ventanilla ${name}`}>
        <div className="tc-main">
          <p className="tc-kicker">Inductor base</p>
          <div className="tc-row">
            {url ? (
              <img className="tc-photo" src={url} alt={`Dónde queda ${name}`} decoding="async" />
            ) : (
              <span className="tc-photo empty" aria-hidden="true">
                <MapPin size={28} />
              </span>
            )}
            <div className="tc-info">
              <strong className="tc-name">{name}</strong>
              <span className="tc-chips">
                <span className="live-label">En servicio</span>
                <span className="flight-chip">{airportCode(name)}</span>
              </span>
            </div>
          </div>
        </div>
        <div className="tc-stub" aria-label={`${sealed} ${sealed === 1 ? 'visado sellado' : 'visados sellados'}`}>
          <span className="tc-code num">{sealed}</span>
          <small>{sealed === 1 ? 'sellado' : 'sellados'}</small>
        </div>
      </section>
    </div>
  )
}

// What comes after the match in front of the officer: the two groups of the next round, as a ticket.
export function NextRound({ match, teams, rest = false }: { match: BaseMatch; teams: Map<string, Team>; rest?: boolean }) {
  return (
    <div className="tc-wrap">
      <section className="tc next-ticket" aria-label={`Próxima ronda: ${match.round_number}`}>
        <div className="tc-main">
          <p className="tc-kicker">Próxima ronda · Puerta {match.round_number}{rest ? ' · Descanso' : ''}</p>
          <div className="nt-rival both">
            {[match.team_a, match.team_b].map((id) => (
              <span key={id}>
                <Crest name={teams.get(id)?.name} photoPath={teams.get(id)?.photo_path} size="sm" />
                <strong>{teams.get(id)?.name ?? '—'}</strong>
              </span>
            ))}
          </div>
        </div>
        <div className="tc-stub" aria-hidden="true">
          <span className="tc-code">R{match.round_number}</span>
          <small>Siguiente</small>
        </div>
      </section>
    </div>
  )
}

// Every crossing of the base is stamped: the counter closes.
export function ClosedDesk({ name, sealed }: { name: string; sealed: number }) {
  return (
    <section className="finish" aria-label="Ventanilla cerrada">
      <Trophy className="finish-trophy" size={34} aria-hidden="true" />
      <p className="finish-kicker">{name}</p>
      <h2>Ventanilla cerrada</h2>
      <p className="finish-sub">Todos los cruces de tu base terminaron. ¡Gracias!</p>
      <p className="finish-count num">
        {sealed}
        <small>{sealed === 1 ? 'visado sellado' : 'visados sellados'}</small>
      </p>
    </section>
  )
}

// "Mi base": the informative space of the inductor. What is explained and the possible questions (to have at hand while
// running the match), then where the base is: the photo and the saved location. The map only opens when the inductor
// wants to change the location (or when none is saved yet).
function MyBaseTab({ base, onChanged, locked }: { base: MyBase; onChanged: () => Promise<void>; locked: boolean }) {
  return (
    <>
      <BaseSealCard id={base.id} name={base.name} />
      <BaseGuide info={infoOf(base.base_details)} questions={base.base_questions} />
      <BaseWhere base={base} onChanged={onChanged} locked={locked} />
    </>
  )
}

export function BaseWhere({ base, onChanged, locked = false }: {
  locked?: boolean // the Carrera is over: photo and place stay as they are
 base: { id: string; name: string; location_photo_path: string | null; lat: number | null; lng: number | null }; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const hasLocation = base.lat !== null && base.lng !== null

  // The base can move (e.g. because of rain): the inductor updates the photo of where it is now.
  async function changePhoto(file: File) {
    if (!supabase) return
    setBusy(true)
    setError(null)
    try {
      const path = await uploadPhoto('bases', file)
      const { error: err } = await supabase.from('bases').update({ location_photo_path: path }).eq('id', base.id)
      if (err) throw new Error('No se pudo guardar la foto.')
      await onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar la foto.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="top-others" aria-label="Dónde queda">
      <h2 className="title-tag">
        <MapPin size={18} aria-hidden="true" />
        Dónde queda
      </h2>
      <div className="card">
        <PhotoField path={base.location_photo_path} label={`Dónde queda ${base.name}`} busy={busy} locked={locked} onPick={(f) => void changePhoto(f)} />
        {error && <p className="error">{error}</p>}
        {hasLocation && !editing ? (
          <div className="location-saved">
            <button className="ghost" type="button" disabled={locked} onClick={() => setEditing(true)}>Cambiar ubicación</button>
            <p className="ok-text"><MapPin size={16} aria-hidden="true" /> Ubicación guardada en el mapa.</p>
          </div>
        ) : (
          <>
            <BaseLocationEditor
              baseId={base.id}
              name={base.name}
              lat={base.lat}
              lng={base.lng}
              onSaved={async () => {
                await onChanged()
                setEditing(false)
              }}
              onCancel={hasLocation ? () => setEditing(false) : undefined}
            />
          </>
        )}
      </div>
    </section>
  )
}

// What the inductor needs at hand while running the match: what to explain and the possible questions.
export function BaseGuide({ info, questions: raw }: { info: string | null; questions: BaseQuestion[] }) {
  const questions = [...raw].sort((a, b) => a.position - b.position)
  return (
    <>
      <section className="top-others" aria-label="Lo que se explica en la base">
        <h2 className="title-tag">
          <BookOpen size={18} aria-hidden="true" />
          Lo que se explica
        </h2>
        <div className="card guide">
          <p className="pre">{info ?? 'Sin información.'}</p>
        </div>
      </section>
      <section className="top-others" aria-label="Posibles preguntas">
        <h2 className="title-tag">
          <CircleHelp size={18} aria-hidden="true" />
          Posibles preguntas
          {questions.length > 0 && <b className="num">{questions.length}</b>}
        </h2>
        <div className="card guide">
          {questions.length === 0 ? (
            <p className="muted">Sin preguntas.</p>
          ) : (
            <ol className="questions">
              {questions.map((q) => (
                <li key={q.position}>
                  {q.question}
                  {q.answer?.trim() && <p className="q-answer"><b>Respuesta:</b> {q.answer.trim()}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </>
  )
}

// Who won each item of a finished match (what this base scored): "Barra: Dioses Griegos".
// "Cruces de tu base": one card per finished match with the score, who won and who won each stage.
export function CrucesList({ finished, teams, restRounds = [] }: { finished: BaseMatch[]; teams: Map<string, Team>; restRounds?: number[] }) {
  return (
    <ul className="cruces">
      {finished.map((m) => {
        const pa = m.match_scores.filter((x) => x.winner_team_id === m.team_a).length
        const pb = m.match_scores.filter((x) => x.winner_team_id === m.team_b).length
        return (
          <li key={m.id} className="cruce">
            <div className="cruce-head">
              <span className="round-tag">R{m.round_number}</span>
              <span className="cruce-score num" aria-label={`Marcador ${pa} a ${pb}`}>{pa}–{pb}</span>
            </div>
            <div className="cruce-teams">
              {[[m.team_a, pa, pb], [m.team_b, pb, pa]].map(([id, mine, other]) => (
                <span key={id as string} className={`cruce-team${(mine as number) > (other as number) ? ' win' : ''}`}>
                  <Crest name={teams.get(id as string)?.name} photoPath={teams.get(id as string)?.photo_path} size="sm" />
                  <strong>{teams.get(id as string)?.name}</strong>
                </span>
              ))}
            </div>
            <WonItems match={m} teams={teams} rest={restRounds.includes(m.round_number)} />
          </li>
        )
      })}
    </ul>
  )
}

export function WonItems({ match, teams, rest = false }: { match: BaseMatch; teams: Map<string, Team>; rest?: boolean }) {
  return (
    <ul className="won-items">
      {itemsOf(rest).map((item) => {
        const row = match.match_scores.find((x) => x.item === item)
        return (
          <li key={item}>
            <span>{ITEM_LABEL[item]}</span>
            <b>{!row ? '—' : row.voided ? 'Invalidado' : (teams.get(row.winner_team_id ?? '')?.name ?? '—')}</b>
          </li>
        )
      })}
    </ul>
  )
}

// A group at the counter: its crest, its name and its flight code (the same the runners and the coordinator see).
export function TeamFace({ team, code, state }: { team?: Team; code?: string; state?: string }) {
  return (
    <div className="face">
      <Crest name={team?.name} photoPath={team?.photo_path} size="lg" />
      <strong>{team?.name ?? '—'}</strong>
      {code && <span className="pax-code">{code}</span>}
      {state && <span className="pax-state">{state}</span>}
    </div>
  )
}

type Pick = string // team id

// The database refuses a base that acts while its Carrera is not active (row-level security): say it in plain words.
const NOT_ACTIVE = 'La Carrera no está iniciada para tu usuario (aún no empieza, ya terminó o no está activa), así que no puedes registrar nada ahora. Avísale al coordi.'
export const friendlyError = (message: string, fallback: string) => (/row-level security|permission denied|no está asignado/i.test(message) ? NOT_ACTIVE : fallback)

const HURRY_REST_S = 16 // seconds a base waits between two hurry alerts (the database allows one every 15 s, 0033)
const HURRY_MESSAGE = 'Apúrense: la base los está esperando.'

// Asks to confirm and alerts the groups of a match with a fixed message: both, or only `teamId` (the other may already be here).
// `warning` tells the base that the group still has travel time left before it asks to confirm.
export async function hurryGroups(
  eventId: string,
  matchId: string,
  names: string[] = [],
  opts: { teamId?: string; warning?: string } = {},
): Promise<{ sent: boolean; error?: string }> {
  const ok = await confirmDialog({
    title: opts.teamId ? '¿Apurar a este grupo?' : '¿Apurar a los grupos?',
    message: opts.warning,
    details: names,
    confirmLabel: opts.warning ? 'Apurar de todos modos' : 'Enviar aviso',
    icon: opts.warning ? 'warning' : 'bell',
  })
  if (!ok) return { sent: false } // cancelled
  const error = await sendMatchAlert(eventId, matchId, HURRY_MESSAGE, 'groups', opts.teamId)
  return error ? { sent: false, error } : { sent: true }
}

// The groups walking to this base: where each one comes from, a clock with the time it still has (the allowed time is the one the
// coordinator set for that leg), and a button per group plus one for both, because one of them may already be here.
function WalkingGroups({
  match,
  teams,
  legs,
  baseNames,
  codes,
  busy,
  canHurry,
  started,
  coolUntil,
  onCooling,
  onHurry,
}: {
  match: BaseMatch
  teams: Map<string, Team>
  legs: Record<string, LegInfo>
  baseNames?: Map<string, string>
  codes?: Map<string, string>
  busy: boolean
  canHurry: boolean
  started: boolean // the Carrera is Iniciada: before that the clock waits
  coolUntil: number // after a hurry alert the buttons rest until this moment
  onCooling: (secondsLeft: number) => void
  onHurry: (teamId?: string) => void
}) {
  const now = useNow(1000)
  const coolLeft = Math.max(0, Math.ceil((coolUntil - now) / 1000))
  const press = (teamId?: string) => (coolLeft > 0 ? onCooling(coolLeft) : onHurry(teamId))
  return (
    <div className="walking" aria-label="Grupos en camino">
      {[match.team_a, match.team_b].map((id) => {
        const info: LegInfo = legs[id] ?? { kind: 'none' }
        const name = teams.get(id)?.name ?? '?'
        const from = 'fromBaseId' in info && info.fromBaseId ? baseNames?.get(info.fromBaseId) : undefined
        const left = info.kind === 'walking' ? legRemainingSec(info, now) : null
        const blocked = info.kind === 'stay' || info.kind === 'waiting'
        return (
          <div key={id} className="walk-row">
            <Crest name={teams.get(id)?.name} photoPath={teams.get(id)?.photo_path} size="sm" />
            <div className="walk-who">
              <strong>{name}{codes?.get(id) && <span className="pax-code">{codes.get(id)}</span>}</strong>
              <small>
                {info.kind === 'stay' && 'Ya está en tu base'}
                {info.kind === 'waiting' && `Aún juega su cruce anterior${from ? ` en ${from}` : ''}`}
                {info.kind === 'walking' && `Viene de ${info.fromBaseId === null ? 'la salida' : (from ?? 'otra base')} · máximo ${info.allowedMin} min`}
                {info.kind === 'none' && (started ? 'Sin tiempo de traslado definido' : 'El reloj arranca cuando inicie la carrera')}
              </small>
            </div>
            {left !== null && (
              <span className={`walk-clock num${left <= 0 ? ' over' : ''}`} role="timer" aria-label={left > 0 ? `Faltan ${clockText(left)}` : `Se pasó por ${clockText(left)}`}>
                {left > 0 ? clockText(left) : `+${clockText(left)}`}
                <small>{left > 0 ? 'faltan' : 'de más'}</small>
              </span>
            )}
            {canHurry && (
              <button type="button" className={`ghost walk-hurry${coolLeft > 0 ? ' cooling' : ''}`} disabled={busy || blocked} aria-disabled={coolLeft > 0 || undefined} onClick={() => press(id)} aria-label={`Apurar a ${name}`}>
                <BellRing size={17} aria-hidden="true" />
                {coolLeft > 0 ? `${coolLeft} s` : 'Apurar'}
              </button>
            )}
          </div>
        )
      })}
      {canHurry && (
        <button className={`ghost btn-block hurry${coolLeft > 0 ? ' cooling' : ''}`} disabled={busy} aria-disabled={coolLeft > 0 || undefined} onClick={() => press()}>
          <BellRing size={19} aria-hidden="true" />
          {coolLeft > 0 ? `Espera ${coolLeft} s para apurar de nuevo` : 'Apurar a los grupos'}
        </button>
      )}
    </div>
  )
}

// "Equipos en rotación": once a match is scored, the groups wait for the coordinator to say every base can rotate; then the base confirms it let them go.
export function RotationCard({ state, names, busy, locked, error, onConfirm, rest = false }: { state: 'waiting' | 'ready' | 'done'; names: string[]; busy?: boolean; locked?: boolean; error?: string | null; onConfirm: () => void; rest?: boolean }) {
  const items = itemsOf(rest)
  return (
    <section className={`card rotation-card ${state}`} aria-label="Equipos en rotación">
      <DeskFlow arrived scored={items.length} total={items.length} released={state === 'done'} />
      <h2>
        Equipos en rotación
      </h2>
      {names.length > 0 && <p className="muted">{names.join(' y ')}</p>}
      {state === 'waiting' && <p className="rotation-waiting">Esperando el aviso del coordi.</p>}
      {state === 'ready' && <p><strong>Ya pueden rotar.</strong></p>}
      {state === 'done' && <p className="ok-text"><Check size={16} aria-hidden="true" /> Confirmado: los grupos ya salieron.</p>}
      {error && <p className="error">{error}</p>}
      {state !== 'done' && (
        <button type="button" className="btn-block" disabled={state === 'waiting' || busy || locked} onClick={onConfirm}>
          <Shuffle size={19} aria-hidden="true" />
          {busy ? 'Confirmando…' : 'Ya los dejé ir'}
        </button>
      )}
    </section>
  )
}

// The three steps of the counter: both groups arrive, the three stages are scored, the visa is stamped.
// The third step, Sello, is stamped when the base LETS THE GROUPS GO (`released`): then the three steps are complete.
function DeskFlow({ arrived, scored, total, released = false }: { arrived: boolean; scored: number; total: number; released?: boolean }) {
  const staged = scored === total
  const steps = [
    { label: 'Llegada', state: arrived ? 'done' : 'active', note: arrived ? 'Lista' : 'Falta' },
    { label: 'Etapas', state: staged ? 'done' : arrived ? 'active' : 'todo', note: `${scored} de ${total}` },
    { label: 'Sello', state: released ? 'done' : staged ? 'active' : 'todo', note: released ? 'Puesto' : staged ? 'Falta' : 'Luego' },
  ]
  return (
    <ol className="desk-flow" aria-label="Pasos de la ventanilla">
      {steps.map((s, i) => (
        <li key={s.label} className={s.state}>
          <span className="desk-dot" aria-hidden="true">{s.state === 'done' ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
          <span className="desk-step">
            <b>{s.label}</b>
            <small>{s.note}</small>
          </span>
        </li>
      ))}
    </ol>
  )
}

export function MatchCard({
  match,
  teams,
  onSent,
  eventId,
  base,
  codes,
  legs,
  baseNames,
  locked = false,
  rest = false,
}: {
  match: BaseMatch
  teams: Map<string, Team>
  onSent: () => Promise<void>
  eventId?: string // when given, the base can send an alert to the groups of this match
  base?: { id: string; name: string; location_photo_path: string | null } // when given, the card carries the stamp of the base
  codes?: Map<string, string> // flight code of each group
  legs?: Record<string, LegInfo> // how each group walks to this base (origin and clock); without it the card offers one button for both
  baseNames?: Map<string, string>
  locked?: boolean // the Carrera is not Iniciada: the card shows everything but its buttons are off
  rest?: boolean // a rest round: only the question is played and scored
}) {
  const items = itemsOf(rest)
  const [picks, setPicks] = useState<Partial<Record<ScoreItem, Pick>>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [coolUntil, setCoolUntil] = useState(0) // a hurry alert was just sent: the hurry buttons rest for HURRY_REST_S seconds

  const a = teams.get(match.team_a)
  const b = teams.get(match.team_b)
  const scored = new Map(match.match_scores.map((s) => [s.item, s]))
  const pendingItems = items.filter((i) => !scored.has(i))
  const toSend = pendingItems.filter((i) => picks[i])
  const arrived = match.arrived_at !== null // the database refuses a score from the base before the arrival is confirmed (0022)
  const points = (teamId: string) => match.match_scores.filter((s) => s.winner_team_id === teamId).length

  const label = (id: string | null | undefined) => (id ? (teams.get(id)?.name ?? '?') : '')
  const paxState = arrived ? 'En la puerta' : 'En camino'

  async function confirmArrival() {
    if (!supabase) return
    if (!(await confirmDialog({ title: '¿Ya llegaron los dos grupos?', details: [a?.name ?? '', b?.name ?? ''].filter(Boolean), confirmLabel: 'Sí, ya llegaron', icon: 'check' }))) return
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.rpc('confirm_arrival', { p_match: match.id })
    if (err) setError(friendlyError(err.message, 'No se pudo confirmar. Revisa tu conexión e inténtalo de nuevo.'))
    await onSent()
    setBusy(false)
  }

  // The base can hurry the groups: they get the message (and a notification) on their phones.
  async function tooSoon(secs: number) {
    await confirmDialog({
      title: 'Espera un momento',
      message: `No puedes apurar todavía: espera ${secs} ${secs === 1 ? 'segundo' : 'segundos'}.`,
      confirmLabel: 'Entendido',
      cancelLabel: 'Cerrar',
      icon: 'warning',
    })
  }

  async function hurry(teamId?: string) {
    if (!eventId) return
    setError(null)
    setNotice(null)
    const chosen = teamId ? [teamId] : [match.team_a, match.team_b]
    // a group that still has travel time left: say so before the alert goes (the base may send it anyway)
    // one line per group: "NAME, falta 3:20" (or that its time is over)
    const lines = legs
      ? chosen.flatMap((id) => {
          const info = legs[id]
          if (info?.kind !== 'walking') return []
          const left = legRemainingSec(info, serverNow())
          return [{ left, text: left > 0 ? `${label(id)}, falta ${clockText(left)}` : `${label(id)}, ya pasó su tiempo` }]
        })
      : []
    const stillWalking = lines.some((l) => l.left > 0)
    const result = await hurryGroups(eventId, match.id, chosen.map(label).filter(Boolean), {
      teamId,
      warning: stillWalking ? `Todavía les queda tiempo de traslado:\n${lines.map((l) => l.text).join('\n')}` : undefined,
    })
    if (result.error) setError(result.error)
    else if (result.sent) {
      setCoolUntil(serverNow() + HURRY_REST_S * 1000)
      setNotice(teamId ? `Aviso enviado a ${label(teamId)}.` : 'Aviso enviado a los dos grupos.')
    }
  }

  async function send() {
    if (!supabase || toSend.length === 0) return
    const summary = toSend.map((i) => `${ITEM_LABEL[i]}: ${label(picks[i])}`)
    if (!(await confirmDialog({ title: '¿Enviar los resultados?', message: 'Una vez enviados solo el coordi puede corregirlos.', details: summary, confirmLabel: 'Enviar resultados', icon: 'send' }))) return
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.from('match_scores').insert(
      toSend.map((i) => ({ match_id: match.id, item: i, winner_team_id: picks[i] as string })),
    )
    if (err) {
      setError(
        /llegaron los dos grupos/i.test(err.message)
          ? 'Primero confirma que llegaron los dos grupos.'
          : /ronda anterior/i.test(err.message)
          ? 'Primero termina de calificar la ronda anterior.'
          : /duplicate|unique/i.test(err.message)
            ? 'Alguien ya registró uno de esos ítems. Se actualizó la pantalla.'
            : friendlyError(err.message, 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.'),
      )
    } else {
      setPicks({})
    }
    await onSent()
    setBusy(false)
  }

  return (
    <section className="card match desk">
      <div className="match-head desk-head">
        <span className="gate-tag">
          <small>Puerta</small>
          <b className="num">{String(match.round_number).padStart(2, '0')}</b>
        </span>
        {arrived && (
          <span className={`badge ${match.status === 'in_progress' ? 'ok live' : match.status === 'finished' ? 'ok' : ''}`}>
            {STATUS_LABEL[match.status]}
          </span>
        )}
        {base && (
          <span className="desk-seal" aria-hidden="true">
            <Stamp seed={base.id} name={base.name} photoPath={base.location_photo_path} round={0} state="stamped" size={58} straight />
          </span>
        )}
      </div>
      {rest && <p className="round-pause">Ronda de descanso: no hay barra ni minijuego, solo la pregunta.</p>}

      {!arrived ? (
        <>
          <DeskFlow arrived={false} scored={0} total={items.length} />
          <WalkingGroups match={match} teams={teams} legs={legs ?? {}} baseNames={baseNames} codes={codes} busy={busy || locked} started={!locked} coolUntil={coolUntil} onCooling={(n) => void tooSoon(n)} canHurry={Boolean(eventId)} onHurry={(id) => void hurry(id)} />
          {notice && <p className="ok-text">{notice}</p>}
          {error && <p className="error">{error}</p>}
          <button className="btn-block" disabled={busy || locked} onClick={() => void confirmArrival()}>
            <UsersRound size={20} aria-hidden="true" />
            {busy ? 'Confirmando…' : 'Ya llegaron ambos grupos'}
          </button>
        </>
      ) : (
        <>
          <DeskFlow arrived={arrived} scored={scored.size} total={items.length} />
          <div className="versus">
            <TeamFace team={a} code={codes?.get(match.team_a)} state={paxState} />
            <span className="vs num">{points(match.team_a)}–{points(match.team_b)}</span>
            <TeamFace team={b} code={codes?.get(match.team_b)} state={paxState} />
          </div>
        </>
      )}

      {arrived &&
        items.map((item, index) => {
          const row = scored.get(item)
          return (
            <div key={item} className="item">
              <h3>
                <span className="item-no num" aria-hidden="true">{index + 1}</span>
                {ITEM_LABEL[item]}
              </h3>
              {row ? (
                row.voided ? (
                  <p className="result voided">
                    <Ban size={18} aria-hidden="true" /> Invalidado por el coordi
                  </p>
                ) : (
                  <p className="result">
                    <Check size={18} aria-hidden="true" /> {label(row.winner_team_id)}
                  </p>
                )
              ) : (
                <div className="choices">
                  {[match.team_a, match.team_b].map((id) => {
                    const on = picks[item] === id
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`choice${on ? ' on' : ''}`}
                        aria-pressed={on}
                        disabled={busy || locked}
                        onClick={() => setPicks({ ...picks, [item]: on ? undefined : id })}
                      >
                        <Crest name={teams.get(id)?.name} photoPath={teams.get(id)?.photo_path} size="sm" />
                        <span className="name">{teams.get(id)?.name}</span>
                        {on && (
                          <span className="tick" aria-hidden="true">
                            <Check size={14} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}

      {arrived && error && <p className="error">{error}</p>}
      {arrived && pendingItems.length > 0 && (
        <button className="btn-block" disabled={busy || locked || toSend.length === 0} onClick={() => void send()}>
          <Send size={19} aria-hidden="true" />
          {busy ? 'Enviando…' : toSend.length ? `Enviar ${toSend.length} ${toSend.length === 1 ? 'ítem' : 'ítems'}` : 'Elige un ganador'}
        </button>
      )}
    </section>
  )
}
