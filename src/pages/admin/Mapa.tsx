import { BellRing, CircleCheck, CircleDashed, Map as MapIcon, Maximize2, Minimize2, Radar, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import LazyMap, { type MapMarker } from '../../components/LazyMap'
import RadarRing from '../../components/RadarRing'
import StepGaps from '../../components/StepGaps'
import { sendMatchAlert } from '../../components/DelaysPanel'
import { DEFAULT_ALERT_MESSAGE, lateTeams, type LateTeam, type TimedMatch } from '../../lib/delays'
import { promptDialog } from '../../lib/dialog'
import { airportCode, flightCodes, FLIGHT_LABEL } from '../../lib/flight'
import { gap, type Gap } from '../../lib/gaps'
import { isLocationFresh } from '../../lib/geo'
import { formatDistance } from '../../lib/mapbox'
import { filterCounts, listedTeams, radarBases, radarConcerns, radarMarkers, radarTeams, type Focus, type RadarBase, type RadarFilter, type RadarMarker, type RadarTeam } from '../../lib/radar'
import { useRealtimeReload } from '../../lib/realtime'
import { useRotationTimes } from '../../lib/rotations'
import { loadBaseSeals } from '../../lib/customSeals'
import { registerSealRoster } from '../../lib/seals'
import { photoUrl } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { useTravelTimes } from '../../lib/travel'
import { serverNow } from '../../lib/clock'
import { useAdmin } from './AdminContext'
import PageTitle from './PageTitle'

interface BasePoint {
  id: string
  name: string
  lat: number | null
  lng: number | null
}

interface TeamInfo {
  id: string
  name: string
  photo_path: string | null
}

interface TeamLocation {
  team_id: string
  lat: number
  lng: number
  accuracy: number | null
  updated_at: string
}

export type RadarViewMode = 'circulo' | 'mapa'

const FILTERS: { value: RadarFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'demora', label: 'En demora' },
  { value: 'sin-senal', label: 'Sin señal' },
  { value: 'en-ruta', label: 'En ruta' },
  { value: 'en-puerta', label: 'En puerta' },
]

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const sameFocus = (a: Focus, b: Focus) => a?.kind === b?.kind && a?.id === b?.id

/** What is worth the coordinator's eyes: the groups in demora and the ones that send no position, and the bases that are not on the map. */
export function radarGaps(teams: RadarTeam[], withoutLocation: string[]): Gap[] {
  const { late, noSignal } = radarConcerns(teams)
  const out: Gap[] = []
  if (late.length) out.push(gap(late.length, 'grupo en demora', 'grupos en demora', { names: late.map((t) => `${t.code} ${t.name} (${t.lateMin} min)`), blocking: true }))
  if (noSignal.length) out.push(gap(noSignal.length, 'grupo sin señal', 'grupos sin señal', { names: noSignal.map((t) => `${t.code} ${t.name}`), hint: 'su corredor del GPS no está compartiendo la ubicación' }))
  if (withoutLocation.length) out.push(gap(withoutLocation.length, 'base sin ubicación en el mapa', 'bases sin ubicación en el mapa', { names: withoutLocation, hint: 'se marca en Bases' }))
  return out
}

// The map is a slot so this view can be drawn without Mapbox; in the full-screen window it is asked to fill it (`full`).
type MapSlot = ReactNode | ((full: boolean) => ReactNode)
const slot = (m: MapSlot, full: boolean) => (typeof m === 'function' ? m(full) : m)

function stateChip(t: RadarTeam): { text: string; tone: '' | 'win' | 'lose' } {
  if (t.state === 'late') return { text: `Demora · ${t.lateMin} min`, tone: 'lose' }
  if (t.state === 'aterrizado' || t.state === 'sin-itinerario') return { text: FLIGHT_LABEL[t.state], tone: '' }
  if (t.signal === 'none') return { text: 'Sin señal', tone: 'lose' }
  if (t.signal === 'stale') return { text: `Sin señal · ${t.ago}`, tone: 'lose' }
  return { text: t.state === 'en-puerta' ? 'En puerta' : 'En ruta', tone: 'win' }
}

// The Radar drawn from its data: the summary on top (how many groups, how many in demora or without signal, and who), then ONE side with the
// groups ordered by urgency (filters, a strip of bases and a row per group) next to the map. A group or a base can be chosen: the map then shows
// only it, so 22 pins never have to be read at once. `map` is the map itself (it is a slot so this view can be drawn without Mapbox).
export function RadarView({ eventName, teams, bases, filter, onFilter, focus, onFocus, map, view = 'circulo', onView, onAlert, notices, withoutLocation = [], startFull = false }: {
  eventName: string
  teams: RadarTeam[]
  bases: RadarBase[]
  filter: RadarFilter
  onFilter: (f: RadarFilter) => void
  focus: Focus
  onFocus: (f: Focus) => void
  map: MapSlot
  startFull?: boolean // opens already in the full-screen window (the preview)
  view?: RadarViewMode // the circle of the bases (default) or the real map
  onView?: (v: RadarViewMode) => void
  onAlert?: (t: RadarTeam) => void
  notices?: ReactNode // what happened to the last notice sent
  withoutLocation?: string[]
}) {
  const counts = filterCounts(teams)
  const issues = radarGaps(teams, withoutLocation)
  const withGps = teams.filter((t) => t.signal === 'ok').length
  const rows = listedTeams(teams, filter, focus, bases)
  const focusBase = focus?.kind === 'base' ? bases.find((b) => b.id === focus.id) : null
  const focusTeam = focus?.kind === 'team' ? teams.find((t) => t.id === focus.id) : null
  const destOf = (t: RadarTeam) => bases.find((b) => b.id === t.destId)
  const busyBases = bases.filter((b) => b.heading.length > 0)
  const [full, setFull] = useState(startFull)
  const [listOpen, setListOpen] = useState(true) // the list of groups beside the map in the full-screen window
  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false)
    window.addEventListener('keydown', onKey)
    document.body.classList.add('radar-lock')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('radar-lock')
    }
  }, [full])
  const side = (
  <aside className="card radar-side" aria-label="Los grupos">
    <div className="radar-filters" role="group" aria-label="Filtrar los grupos">
      {FILTERS.map((f) => (
        <button key={f.value} type="button" className={`chip-btn${filter === f.value && !focusBase ? ' active' : ''}`} aria-pressed={filter === f.value && !focusBase} disabled={Boolean(focusBase)} onClick={() => onFilter(f.value)}>
          {f.label} <b>{counts[f.value]}</b>
        </button>
      ))}
    </div>

    {busyBases.length > 0 && (
      <div className="radar-bases" role="group" aria-label="Ver una base">
        <span className="radar-bases-label">Ver una base</span>
        {busyBases.map((b) => (
          <button key={b.id} type="button" className={`chip-btn mono${focusBase?.id === b.id ? ' active' : ''}`} aria-pressed={focusBase?.id === b.id} title={b.name} onClick={() => onFocus(focusBase?.id === b.id ? null : { kind: 'base', id: b.id })}>
            {b.code} <b>{b.heading.length}</b>
          </button>
        ))}
      </div>
    )}

    {rows.length === 0 ? (
      <p className="muted radar-empty">{teams.length === 0 ? 'Todavía no hay grupos.' : 'Ningún grupo en este filtro.'}</p>
    ) : (
      <ul className="radar-teams">
        {rows.map((t) => {
          const chip = stateChip(t)
          const dest = destOf(t)
          const selected = focus?.kind === 'team' && focus.id === t.id
          const needsAlert = (t.state === 'late' || (t.signal !== 'ok' && (t.state === 'en-ruta' || t.state === 'en-puerta'))) && t.matchId
          return (
            <li key={t.id} className={`radar-row ${t.state}${selected ? ' selected' : ''}`}>
              <button type="button" className="radar-row-main" aria-pressed={selected} onClick={() => onFocus(selected ? null : { kind: 'team', id: t.id })}>
                <span className="radar-code mono">{t.code}</span>
                <span className="radar-row-text">
                  <strong>{t.name}</strong>
                  <span className="radar-row-meta">
                  <span className={`chip ${chip.tone}`}>{chip.text}</span>
                  <small>
                    {dest ? <>{t.state === 'en-puerta' ? 'En' : 'Hacia'} <b className="mono">{dest.code}</b> {dest.name}{t.meters !== null && t.state !== 'en-puerta' ? ` · a ${formatDistance(t.meters)}` : ''}</> : t.state === 'aterrizado' ? 'Terminó todos sus cruces' : 'Sin itinerario'}
                  </small>
                  </span>
                </span>
              </button>
              {onAlert && needsAlert && (
                <button type="button" className="ghost icon-btn radar-alert" onClick={() => onAlert(t)} aria-label={`Avisar a ${t.name}`} title={`Avisar a ${t.name}`}>
                  <BellRing size={18} aria-hidden="true" />
                </button>
              )}
            </li>
          )
        })}
      </ul>
    )}
  </aside>
  )
  const mapPanel = (full: boolean) => (
  <section className={`card map-card radar-map${full ? ' radar-map-full' : ''}`} aria-label="El mapa">
    {(focusBase || focusTeam) && (
      <div className="radar-focus" role="status">
        <Radar size={16} aria-hidden="true" />
        <span>
          {focusBase ? <>Solo <b>{focusBase.code} · {focusBase.name}</b>: {plural(focusBase.heading.length, 'grupo va', 'grupos van')} para allá</> : <>Solo <b>{focusTeam!.code} · {focusTeam!.name}</b> y su base</>}
        </span>
        <button type="button" className="ghost radar-focus-x" onClick={() => onFocus(null)}><X size={16} aria-hidden="true" /> Ver todos</button>
      </div>
    )}
    <div className="radar-views" role="group" aria-label="Cómo ver los grupos">
      <button type="button" className={`chip-btn${view === 'circulo' ? ' active' : ''}`} aria-pressed={view === 'circulo'} onClick={() => onView?.('circulo')}><CircleDashed size={16} aria-hidden="true" /> Círculo</button>
      <button type="button" className={`chip-btn${view === 'mapa' ? ' active' : ''}`} aria-pressed={view === 'mapa'} onClick={() => onView?.('mapa')}><MapIcon size={16} aria-hidden="true" /> Mapa</button>
      {!full && <button type="button" className="chip-btn radar-expand" aria-expanded={false} onClick={() => setFull(true)}><Maximize2 size={16} aria-hidden="true" /> Pantalla completa</button>}
          <small>{view === 'circulo' ? 'Las bases en su orden; cada grupo, en su tramo, según su GPS en vivo' : 'El campus real, con el GPS en vivo'}</small>
    </div>
    {view === 'circulo' ? (
      <RadarRing teams={teams} bases={bases} filter={filter} focus={focus} onFocus={onFocus} />
    ) : (
      <div className="radar-frame">
        {slot(map, full)}
        <div className="radar-sweep" aria-hidden="true" />
      </div>
    )}
    <ul className="radar-legend" aria-label="Qué significa cada color">
      <li className="ok">En ruta</li>
      <li className="gate">En puerta</li>
      <li className="stale">Posición vieja</li>
      <li className="late">En demora</li>
    </ul>
  </section>
  )
  if (full) {
    return (
      <div className="radar-full" role="dialog" aria-modal="true" aria-label="Radar en pantalla completa">
        <header className="radar-full-head">
          <Radar size={20} aria-hidden="true" />
          <strong>Radar · {eventName}</strong>
          <span className="radar-full-stats"><b>{counts.demora}</b> en demora · <b>{counts['sin-senal']}</b> sin señal · <b>{counts['en-ruta']}</b> en ruta · <b>{counts['en-puerta']}</b> en puerta</span>
          <button type="button" className="ghost radar-full-list" aria-pressed={listOpen} onClick={() => setListOpen((v) => !v)}>{listOpen ? 'Ocultar lista' : 'Ver lista'}</button>
          <button type="button" className="ghost radar-full-close" onClick={() => setFull(false)}><Minimize2 size={17} aria-hidden="true" /> Cerrar</button>
        </header>
        <div className={`radar-full-body${listOpen ? '' : ' no-list'}`}>
          {listOpen && side}
          {mapPanel(true)}
        </div>
      </div>
    )
  }
  return (
    <>
      <PageTitle>Radar</PageTitle>
      {notices}

      <section className={`card step-hero ${issues.length ? 'soft' : 'full'}`} aria-label="El radar de esta carrera">
        <div className="step-hero-name">
          <span className="step-hero-kicker">Radar de {eventName}</span>
          <strong className="step-hero-title">{teams.length === 0 ? 'Todavía no hay grupos' : `${withGps} de ${plural(teams.length, 'grupo', 'grupos')} con GPS`}</strong>
        </div>
        <dl className="step-hero-stats">
          <div><dt>En demora</dt><dd>{counts.demora}</dd></div>
          <div><dt>Sin señal</dt><dd>{counts['sin-senal']}</dd></div>
          <div><dt>En ruta</dt><dd>{counts['en-ruta']}</dd></div>
          <div><dt>En puerta</dt><dd>{counts['en-puerta']}</dd></div>
        </dl>
        <div className="step-hero-status" role="status">
          {issues.length === 0 ? <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Todo en orden: ningún grupo en demora y todos mandan su ubicación.</p> : <StepGaps gaps={issues} titles={{ block: 'Hay que avisarles ya', soft: 'Para revisar', softAlone: 'Para revisar' }} />}
        </div>
      </section>

      <div className="radar-board">
        {side}
        {mapPanel(false)}
      </div>
    </>
  )
}

/** The Radar with its state (the group or base in focus and the filter) and its map, from the raw data. The screen and the preview use it. */
export function RadarScreen({ eventName, teams, bases, matches, locations, late, now, onAlert, notices, startFocus = null, startFilter = 'todos', startView = 'circulo', startFull = false }: {
  eventName: string
  teams: TeamInfo[]
  bases: BasePoint[]
  matches: TimedMatch[]
  locations: Map<string, { lat: number; lng: number; updated_at: string }>
  late: LateTeam[]
  now: number
  onAlert?: (t: RadarTeam) => void
  notices?: ReactNode
  startFocus?: Focus
  startFilter?: RadarFilter
  startView?: RadarViewMode
  startFull?: boolean
}) {
  const [focus, setFocus] = useState<Focus>(startFocus)
  const [filter, setFilter] = useState<RadarFilter>(startFilter)
  const [view, setView] = useState<RadarViewMode>(startView)
  const codes = useMemo(() => flightCodes(teams), [teams])
  const rows = useMemo(() => radarTeams({ teams, matches, bases, locations, late, codes, now, photoUrl }), [teams, matches, bases, locations, late, codes, now])
  const radarBasesList = useMemo(() => radarBases(bases, rows), [bases, rows])
  const { markers, route } = useMemo(() => radarMarkers({ teams: rows, bases: radarBasesList, filter, focus }), [rows, radarBasesList, filter, focus])
  const mapMarkers = useMemo<MapMarker[]>(() => markers.map((m: RadarMarker) => ({ ...m, onClick: m.focus ? () => setFocus((cur) => (sameFocus(cur, m.focus!) ? null : m.focus!)) : undefined })), [markers])
  const withoutLocation = bases.filter((b) => b.lat === null || b.lng === null).map((b) => `${airportCode(b.name)} ${b.name}`)
  return (
    <RadarView
      eventName={eventName}
      teams={rows}
      bases={radarBasesList}
      filter={filter}
      onFilter={setFilter}
      focus={focus}
      onFocus={setFocus}
      view={view}
      onView={setView}
      startFull={startFull}
      onAlert={onAlert}
      notices={notices}
      withoutLocation={withoutLocation}
      map={(full) => <LazyMap markers={mapMarkers} route={route} height={full ? 'calc(100dvh - 8.5rem)' : 'clamp(340px, 66vh, 680px)'} lightPreset="night" recenter startFlat />}
    />
  )
}

export default function Mapa() {
  const { event } = useAdmin()
  const [bases, setBases] = useState<BasePoint[]>([])
  const [teams, setTeams] = useState<TeamInfo[]>([])
  const [locations, setLocations] = useState<TeamLocation[]>([])
  const [matches, setMatches] = useState<TimedMatch[]>([])
  const [now, setNow] = useState(() => serverNow())
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const eventId = event?.id
  const travel = useTravelTimes(eventId)
  const rotations = useRotationTimes(eventId)

  const load = useCallback(async () => {
    if (!supabase || !eventId) return
    const [b, t, m] = await Promise.all([
      supabase.from('bases').select('id, name, lat, lng').eq('event_id', eventId).order('sort_order'),
      supabase.from('teams').select('id, name, photo_path').eq('event_id', eventId).order('sort_order'),
      supabase.from('matches').select('id, round_number, base_id, team_a, team_b, status, arrived_at, finished_at').eq('event_id', eventId),
    ])
    setMatches((m.data ?? []) as TimedMatch[])
    await loadBaseSeals(eventId) // the seal each base prints (0060)
    registerSealRoster((b.data ?? []).map((x) => x.id), eventId)
    setBases(b.data ?? [])
    setTeams(t.data ?? [])
  }, [eventId])

  // Positions arrive every few seconds: they have their own light reload instead of the whole screen.
  const loadPositions = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('team_locations').select('team_id, lat, lng, accuracy, updated_at')
    setLocations(data ?? [])
  }, [])

  useEffect(() => {
    void load()
    void loadPositions()
  }, [load, loadPositions])

  // Live: every position update from the runners moves the marker.
  useRealtimeReload(['bases', 'matches'], load)
  useRealtimeReload(['team_locations'], loadPositions)

  // Re-evaluate "no signal", "x min ago" and the delays every 15 s.
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 15000)
    return () => clearInterval(id)
  }, [])

  // Positions older than an hour are not shown at all: the group reads "Sin señal".
  const freshLocations = useMemo(() => new Map(locations.filter((l) => isLocationFresh(l.updated_at, now)).map((l) => [l.team_id, l])), [locations, now])
  const late = useMemo(() => (event?.phase === 'started' ? lateTeams(matches, event.max_travel_minutes, now, travel, rotations) : []), [matches, event?.phase, event?.max_travel_minutes, now, travel, rotations])

  async function alertTeam(t: RadarTeam) {
    if (!eventId || !t.matchId) return
    const message = await promptDialog({
      title: `Avisar a ${t.name}`,
      message: 'Le llega a su corredor como notificación y le suena el teléfono.',
      label: 'Mensaje',
      defaultValue: t.state === 'late' ? DEFAULT_ALERT_MESSAGE : 'No vemos su ubicación: abran la app y activen el GPS.',
      confirmLabel: 'Enviar aviso',
      icon: 'bell',
    })
    if (!message) return
    setError(null)
    setNotice(null)
    const err = await sendMatchAlert(eventId, t.matchId, message, 'groups', t.id)
    if (err) setError(err)
    else setNotice(`Aviso enviado a ${t.name}.`)
  }

  if (!event) return <p className="warn">Primero crea una carrera en la pestaña "Carrera".</p>

  return (
    <RadarScreen
      key={event.id}
      eventName={event.name}
      teams={teams}
      bases={bases}
      matches={matches}
      locations={freshLocations}
      late={late}
      now={now}
      onAlert={(t) => void alertTeam(t)}
      notices={<>{error && <p className="error" role="alert">{error}</p>}{notice && <p className="ok-text" role="status">{notice}</p>}</>}
    />
  )
}
