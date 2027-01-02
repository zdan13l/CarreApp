// Design preview (development only): renders the real components with sample data so the
// look can be reviewed without signing in. Not included in the production build.
//   /preview/runner  /preview/runner-ruta  /preview/runner-top  /preview/runner-fin
//   /preview/base    /preview/base-info    /preview/admin    /preview/admin-forms
import { useEffect, useState, type CSSProperties } from 'react'
import { Clock, Upload, BookMarked, BellRing, HeartHandshake, ChevronRight, ClipboardCheck, FileSpreadsheet, LocateFixed, Search, Flag, MapPin, Stamp as StampIcon, Trophy, UserPlus, Users } from 'lucide-react'
import { useParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import PageTitle from './admin/PageTitle'
import BottomNav from '../components/BottomNav'
import Crest from '../components/Crest'
import Kpi from '../components/Kpi'
import FlightBoard from '../components/FlightBoard'
import OpsLog, { buildOpEvents } from '../components/OpsLog'
import PassportMatrix from '../components/PassportMatrix'
import Passport from '../components/Passport'
import { airportCode, flightCodes, type JourneyMatch } from '../lib/flight'
import Stamp from '../components/Stamp'
import StampMoment from '../components/StampMoment'
import LazyMap from '../components/LazyMap'
import Ranking from '../components/Ranking'
import RoundPager from '../components/RoundPager'
import AdminNav, { AdminTopbar } from './admin/AdminNav'
import CarreraTicket from '../components/CarreraTicket'
import { INSIGNIA_KEYS, MedallaBadge } from '../components/Insignia'
import PrepSteps, { PrepBoard } from '../components/PrepSteps'
import { GruposView, TeamCard } from './admin/Grupos'
import { BaseCard, BasesView } from './admin/Bases'
import { CrucesView, RoundCard } from './admin/Cruces'
import { ringSchedule } from '../lib/rotation'
import { CarreraComitesView } from './admin/CarreraComites'
import BaseSealCard from '../components/BaseSealCard'
import { CrucesList, BaseGuide, BaseTicket, BaseWhere, ClosedDesk, MatchCard, NextRound, RotationCard, type BaseMatch, type Team } from './BaseHome'
import { HistorialView, type Archive } from './admin/Historial'
import { GENERATIONS, SEAL_ORDER, sealForSeed, sealInkVar, setBaseSeals } from '../lib/seals'
import { AfterCard, CurrentRound, FinishedCard, ItemResults, StatusBar, TopTab, type RouteMatch } from './RunnerHome'
import { AlertBanner } from '../components/Alerts'
import type { LegInfo } from '../lib/delays'
import PhaseBanner from '../components/PhaseBanner'
import PhaseControl from './admin/PhaseControl'
import { AppErrorView } from '../components/AppErrorBoundary'
import Sellos, { SellosView, type SealBlock } from './admin/Sellos'
import { MissingSealsNotice } from '../components/BaseSealPicker'
import type { SealSection } from '../lib/sealElements'
import type { EventSeal } from '../lib/eventSeals'
import { committeeLogoSvg, hexOfColour } from '../lib/committeeLogo'
import { bakedLogoUrl } from '../lib/committees'
import Comites from './admin/Comites'
import { GeneracionesView } from './admin/Generaciones'
import Carreras, { CarrerasView } from './admin/Carreras'
import { ProgramasView } from './admin/Programas'
import { ComitesView } from './admin/Comites'
import CommitteeLogo from '../components/CommitteeLogo'
import Insignias, { InsigniasView } from './admin/Insignias'
import { badgeItems } from '../lib/badges'
import EventSealView from '../components/EventSealView'
import { SHAPES } from '../lib/eventSeals'
import { hslToHex } from '../lib/color'
import CarreraShell from './admin/CarreraShell'
import { AdminContext } from './admin/AdminContext'
import BulkImport from './admin/BulkImport'
import { ConfigHero, TravelSetting } from './admin/Carrera'
import { RadarScreen } from './admin/Mapa'
import { NoticePanel } from '../components/NoticeCenter'
import ClosurePanel from '../components/ClosurePanel'
import { UnconfirmedView } from '../components/UnconfirmedBanner'
import type { UnconfirmedBase } from '../lib/unconfirmed'
import { closureReport, type ClosureMatch } from '../lib/closure'
import type { NoticeRow } from '../lib/notices'
import type { RadarFilter } from '../lib/radar'
import { lateTeams, type TimedMatch } from '../lib/delays'
import { CAMPUS_CENTER } from '../lib/mapbox'
import { TravelLegsView } from './admin/TravelTimes'
import { TematicaView } from './admin/CarreraTematica'
import type { EventRow } from '../types'
import Tutorial from '../components/Tutorial'
import { baseTutorial } from '../lib/tutorials'
import LoadFailed from '../components/LoadFailed'
import TeamDialog from '../components/TeamDialog'
import NoActiveCarrera from '../components/NoActiveCarrera'
import { confirmDialog, promptDialog } from '../lib/dialog'
import TeamNames from '../components/TeamNames'
import type { BaseRow, MatchRow, Profile, StandingRow, TeamRow, UserRole } from '../types'
import CultureEmblem from '../components/CultureEmblem'
import { COMMITTEES, allCommittees } from '../lib/committees'
import MemberPage from '../components/MemberPage'
import type { MemberPassportData } from '../components/MemberPassport'
import { PersonItem, type PersonRow } from './admin/Inductores'
import { CarreraInductoresView } from './admin/CarreraInductoresView'
import type { PassportWord } from '../lib/passportWords'
import { CarreraPasaporteView } from './admin/CarreraPasaporte'
import { committeePatch } from '../lib/inductors'
import { UsuariosView } from './admin/Usuarios'
import FilterBar from '../components/FilterBar'
import InductorsBulk from '../components/InductorsBulk'
import NewInductorForm from '../components/NewInductorForm'
import type { InductorIn } from '../lib/inductors'
import type { PassportRole, PassportStampRow } from '../lib/passports'

// a real preview from the catalogue, only for this screen of the design preview
const SAMPLE_SONG = {
  id: 1600575365,
  title: 'Mujeriego',
  artist: 'Ryan Castro',
  preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4b/ff/c2/4bffc253-aeac-7720-6efb-e1e6478cd73b/mzaf_2682995031984083368.plus.aac.p.m4a',
  cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/29/73/62/297362c0-f0ff-1462-ef63-24ede5d642f9/886449817276.jpg/100x100bb.jpg',
  url: 'https://music.apple.com/co/album/mujeriego/1600575035?i=1600575365&uo=4',
}

const user = { full_name: 'Daniel Rodríguez', username: 'daniel' }
const names = ['Dioses Griegos', 'Dioses Nórdicos', 'Samuráis', 'Guerreros Aztecas']
const standings: StandingRow[] = names.map((name, i) => ({ team_id: `t${i}`, name, photo_path: null, points: [7, 5, 5, 2][i] }))
const teamById = new Map(standings.map((r) => [r.team_id, r]))
const teams = new Map<string, Team>(standings.map((r) => [r.team_id, { id: r.team_id, name: r.name, photo_path: null }]))
const base = { name: 'Atrio', location_photo_path: '/campus-800.jpg', lat: 4.6286, lng: -74.0647 }
const at = (name: string, lat: number, lng: number) => ({ ...base, name, lat, lng }) // an app-relative path works as a photo in the preview

const routeMatches: RouteMatch[] = [
  { id: 'm1', round_number: 1, base_id: 'x1', finished_at: '2026-01-20T10:24:00Z', team_a: 't0', team_b: 't1', status: 'finished', arrived_at: '2026-01-20T10:00:00Z', bases: at('Atrio', 4.6286, -74.0647),
    match_scores: [{ item: 'barra', winner_team_id: 't0', voided: false }, { item: 'pregunta', winner_team_id: 't1', voided: false }, { item: 'minijuego', winner_team_id: 't0', voided: false }] },
  { id: 'm2', round_number: 2, base_id: 'x2', finished_at: null, team_a: 't0', team_b: 't2', status: 'in_progress', arrived_at: '2026-01-20T10:30:00Z', bases: at('Biblioteca Alfonso Borrero', 4.6272, -74.0636),
    match_scores: [{ item: 'barra', winner_team_id: 't2', voided: false }, { item: 'pregunta', winner_team_id: null, voided: true }] },
  { id: 'm3', round_number: 4, base_id: 'x3', finished_at: null, team_a: 't3', team_b: 't0', status: 'pending', arrived_at: null, bases: at('Cancha de Fútbol', 4.6262, -74.0652), match_scores: [] },
  { id: 'm4', round_number: 5, base_id: 'x4', finished_at: null, team_a: 't0', team_b: 't1', status: 'pending', arrived_at: null, bases: at('Claustro', 4.6279, -74.0665), match_scores: [] },
]

const towerTeams = [
  { id: 't0', name: 'Dioses Griegos' }, { id: 't1', name: 'Dioses Nórdicos' }, { id: 't2', name: 'Samuráis' }, { id: 't3', name: 'Guerreros Aztecas' }, { id: 't4', name: 'Gladiadores' },
]
const towerBases = new Map([['x1', 'Atrio'], ['x2', 'Biblioteca'], ['x3', 'Cancha de Fútbol']])
const done3 = (a: string, b: string) => [{ item: 'barra' as const, winner_team_id: a, voided: false }, { item: 'pregunta' as const, winner_team_id: b, voided: false }, { item: 'minijuego' as const, winner_team_id: a, voided: false }]
const towerMatches: JourneyMatch[] = [
  { id: 'a1', round_number: 1, base_id: 'x1', team_a: 't0', team_b: 't1', status: 'finished', arrived_at: '2026-01-20T15:02:00Z', finished_at: '2026-01-20T15:24:00Z', match_scores: done3('t0', 't1') },
  { id: 'a2', round_number: 1, base_id: 'x2', team_a: 't2', team_b: 't3', status: 'finished', arrived_at: '2026-01-20T15:03:00Z', finished_at: '2026-01-20T15:27:00Z', match_scores: done3('t2', 't2') },
  { id: 'a3', round_number: 2, base_id: 'x1', team_a: 't0', team_b: 't2', status: 'in_progress', arrived_at: '2026-01-20T15:38:00Z', finished_at: null, match_scores: [{ item: 'barra', winner_team_id: 't0', voided: false }] },
  { id: 'a4', round_number: 2, base_id: 'x3', team_a: 't1', team_b: 't3', status: 'pending', arrived_at: null, finished_at: null, match_scores: [] },
]
const towerCodes = flightCodes(towerTeams)
const towerNames = new Map(towerTeams.map((t) => [t.id, t.name]))
const towerOps = buildOpEvents({ matches: towerMatches, alerts: [{ id: 'n1', match_id: 'a4', message: 'Apúrense: la base los está esperando.', created_at: '2026-01-20T15:41:00Z' }], baseName: towerBases, teamName: towerNames, codes: towerCodes })

// sample legs for the arrival screen: one group still has time, the other is over its limit
const previewLegs: Record<string, LegInfo> = {
  t0: { kind: 'walking', fromBaseId: 'bx', since: Date.now() - 6 * 60_000, allowedMin: 10 },
  t3: { kind: 'walking', fromBaseId: 'by', since: Date.now() - 12 * 60_000, allowedMin: 10 },
}
const previewBaseNames = new Map([['bx', 'Atrio'], ['by', 'Biblioteca']])
const baseMatchFinished1: BaseMatch = {
  id: 'f1', round_number: 1, team_a: 't0', team_b: 't2', status: 'finished', arrived_at: '2026-01-20T10:00:00Z',
  match_scores: [{ item: 'barra', winner_team_id: 't0', voided: false }, { item: 'pregunta', winner_team_id: 't2', voided: false }, { item: 'minijuego', winner_team_id: 't0', voided: false }],
}
const baseMatchFinished2: BaseMatch = {
  id: 'f2', round_number: 2, team_a: 't1', team_b: 't3', status: 'finished', arrived_at: '2026-01-20T10:30:00Z',
  match_scores: [{ item: 'barra', winner_team_id: 't3', voided: false }, { item: 'pregunta', winner_team_id: null, voided: true }, { item: 'minijuego', winner_team_id: 't1', voided: false }],
}
const baseMatchPending: BaseMatch = { id: 'b1', round_number: 3, team_a: 't0', team_b: 't3', status: 'pending', arrived_at: null, match_scores: [] }
const baseMatchPlaying: BaseMatch = {
  id: 'b2', round_number: 2, team_a: 't0', team_b: 't2', status: 'in_progress', arrived_at: '2026-01-20T10:30:00Z',
  match_scores: [{ item: 'barra', winner_team_id: 't0', voided: false }],
}

const baseRowA: BaseRow = {
  id: 'ba', name: 'Atrio', location_photo_path: '/campus-800.jpg', lat: 4.6286, lng: -74.0647, sort_order: 1,
  base_details: { info: 'Punto de encuentro histórico de la Universidad.' } as BaseRow['base_details'],
  base_questions: [1, 2, 3, 4, 5].map((n) => ({ id: `q${n}`, base_id: 'ba', position: n, question: `Pregunta ${n}`, answer: n < 5 ? `Respuesta ${n}` : null })) as BaseRow['base_questions'],
  base_staff: [{ user_id: 'u1' }],
}
const teamRow: TeamRow = {
  id: 't0', name: 'Dioses Griegos', photo_path: null, sort_order: 0,
  team_runners: [{ user_id: 'u1', is_gps_tracker: true }, { user_id: 'u2', is_gps_tracker: false }],
}
const profiles = [
  { id: 'u1', username: 'daniel', full_name: 'Daniel Rodríguez', role: 'runner' as const },
  { id: 'u2', username: 'vanesa', full_name: 'Vanesa Gómez', role: 'runner' as const },
  { id: 'u3', username: 'nico', full_name: 'Nicolás Pérez', role: 'runner' as const },
]
const adminMatches: MatchRow[] = [
  { id: 'a1', round_number: 1, base_id: 'x1', team_a: 't0', team_b: 't1', status: 'finished', arrived_at: '2026-01-20T10:05:00Z', finished_at: '2026-01-20T10:20:00Z' },
  { id: 'a2', round_number: 1, base_id: 'x2', team_a: 't2', team_b: 't3', status: 'in_progress', arrived_at: '2026-01-20T10:08:00Z', finished_at: null },
]

const ic = { size: 22, strokeWidth: 1.9 } as const
const runnerTabs = [
  { id: 'ronda', label: 'Visado', icon: <StampIcon {...ic} /> },
  { id: 'ubicacion', label: 'Ubicación', icon: <LocateFixed {...ic} /> },
  { id: 'ruta', label: 'Pasaporte', icon: <BookMarked {...ic} /> },
  { id: 'top', label: 'Top', icon: <Trophy {...ic} /> },
]
const baseTabs = [
  { id: 'ronda', label: 'Ronda', icon: <Flag {...ic} /> },
  { id: 'resultados', label: 'Resultados', icon: <Trophy {...ic} /> },
  { id: 'base', label: 'Mi base', icon: <MapPin {...ic} /> },
]
const noop = () => {}
const noopAsync = async () => {}
// The base screen: the inductor, the stamp ink of the base (as BaseHome sets it) and the flight codes of the groups.
const inspector = { full_name: 'Vanesa Gómez', username: 'vanesa' }
const previewBase = { id: 'x1', name: 'Atrio', location_photo_path: '/campus-800.jpg' }
const baseInk = { '--base-ink': sealInkVar('x1') } as CSSProperties
const baseCodes = flightCodes(towerTeams)

// Top with the team card that opens when a group is tapped (sample @ users).
function PreviewTop({ teams }: { teams: { team_id: string; name: string; photo_path: string | null }[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const t = teams.find((x) => x.team_id === open)
  return (
    <>
      <TopTab teamId="t0" points={7} teams={teams} onSelect={setOpen} />
      {t && <TeamDialog name={t.name} photoPath={t.photo_path} usernames={['vanesa', 'nico']} onClose={() => setOpen(null)} />}
    </>
  )
}


// The personal passport of an inductor (three versions) and the coordinator's list of inductors.
const mTerm = { id: 'tm2', name: '2710', theme: 'mitologias', is_current: true, welcome: 'Gracias por darle vida a la inducción. Cada sello que reparten es el primer recuerdo de alguien que llega: háganlo con el corazón.' }
const mOld = { id: 'tm1', name: '2700', theme: 'casas-de-harry-potter', is_current: false, welcome: null } // a theme this version does not know: falls back
const mStamp = (record: string, kind: PassportStampRow['kind'], base: string, round: number, event = 'Carrera 2026-2'): PassportStampRow => ({
  record_id: record, event_id: `ev-${event}`, event_name: event, kind, base_name: kind === 'coordinated' ? null : base, base_key: kind === 'coordinated' ? null : `b-${base}`, round_number: round, stamped_at: `2026-11-1${round}T1${round}:20:00Z`,
})
const SAMPLE_GAMES: [string, string, 'won' | 'lost'][] = [['Atrio', 'Titanes', 'won'], ['Biblioteca', 'Fénix', 'won'], ['Cafetería', 'Olímpicos', 'lost'], ['Capilla', 'Aztecas', 'won'], ['Mirador', 'Dragones', 'lost'], ['Ágora', 'Faraones', 'won'], ['Parque Central', 'Atlantes', 'won'], ['Coliseo', 'Titanes', 'won']]
function memberData(role: PassportRole, culture: string, career: string, query: URLSearchParams): MemberPassportData {
  const rec = { id: 'rec2', passport_id: 'p1', term_id: mTerm.id, role, career, culture, team_id: role === 'runner' ? 'tm' : null, base_id: role === 'base' ? 'bs' : null, committee: role === 'coordinator' ? 'caos' : ['clausura', 'meraki', 'conzumo', 'carrera', 'caos'][career.length % 5], committee_lead: role === 'coordinator', extra_committees: role === 'coordinator' || query.has('comites') ? ['meraki', 'bienvenida'] : [], extra_leads: role === 'coordinator' ? ['meraki'] : [], term: mTerm }
  const old = { ...rec, id: 'rec1', term_id: mOld.id, role: (role === 'coordinator' ? 'coordinator' : 'base') as PassportRole, base_id: null, team_id: null, term: mOld }
  const stamps: PassportStampRow[] =
    role === 'runner'
      ? [mStamp('rec2', 'visited', 'Atrio', 1), mStamp('rec2', 'visited', 'Biblioteca', 2), mStamp('rec2', 'visited', 'Cafetería', 3), mStamp('rec2', 'visited', 'Capilla', 4)]
      : role === 'base'
        ? Array.from({ length: query.get('llegada') === 'empate' ? 11 : 8 }, (_, i) => mStamp('rec2', 'hosted', 'Atrio', i + 1))
        : []
  // while the results are a secret the closing page draws the route from these stamps: all eight bases here
  if (role === 'runner' && query.get('llegada') === 'pendiente') stamps.push(...SAMPLE_GAMES.slice(stamps.length).map(([base], i) => mStamp('rec2', 'visited', base, stamps.length + i + 1)))
  if (role === 'coordinator') stamps.push(mStamp('rec1', 'coordinated', '', 0, 'Carrera 2026-1'))
  else stamps.push(mStamp('rec1', 'hosted', 'Mirador', 1, 'Carrera 2026-1'), mStamp('rec1', 'hosted', 'Mirador', 2, 'Carrera 2026-1'))
  return {
    person: { id: 'p1', username: 'daniel.rodriguez', full_name: query.get('nombre') ?? 'Daniel Arturo Rodríguez Peña', photo_path: query.get('foto'), nickname: 'Dani', song: SAMPLE_SONG, generation: query.has('sin') ? null : query.get('gen') ?? 'Peluches', joined_term: query.has('sin') ? null : '2024-2', career: query.get('carrera') ?? career, second_career: query.get('otra'), birth_date: query.has('sin') ? null : '2005-03-15', inductions: query.has('sin') ? 0 : Number(query.get('ind') ?? 2) },
    records: [rec, old],
    careers: { groups: [{ id: 'g2', name: 'Sistemas' }], list: [{ name: career, group_id: 'g2' }] },
    // ?llegada=pendiente · base · larga · empate · sin-grupo draw the closing page in its other states; ?puesto=1 · 2 · 7 change the place and the metal
    results: query.get('llegada') === 'pendiente' || query.get('llegada') === 'sin-grupo' ? [{ record_id: 'rec2', announced: false }] : query.get('llegada') === 'empate' ? [{ record_id: 'rec2', announced: true, place: null, teams: 12, matches: [], podium: [{ place: 1, team: 'Fénix' }, { place: 2, team: 'Extraordinarios Guerreros del Valhalla' }, { place: 3, team: 'Titanes' }, { place: 3, team: 'Quetzalcóatl' }, { place: 3, team: 'Guardianes del Olimpo' }] }] : [
      query.get('llegada') === 'base' || role !== 'runner'
        ? { record_id: 'rec2', announced: true, place: null, teams: 12, matches: [], awards: role === 'base' ? ['express', 'intense', 'judge', 'woken'] : [], podium: [{ place: 1, team: 'Fénix' }, { place: 2, team: 'Dioses Nórdicos' }, { place: 3, team: 'Titanes' }] }
        : { record_id: 'rec2', announced: true, team: 'Dioses Nórdicos', place: Number(query.get('puesto') ?? 3), teams: 12, matches: (query.get('llegada') === 'larga' ? [...SAMPLE_GAMES, ...SAMPLE_GAMES.slice(0, 3)] : SAMPLE_GAMES).map(([base, rival, outcome], i) => ({ round: i + 1, base, rival, outcome })), podium: [], awards: ['barra', 'sweep', 'punctual', 'lost-pregunta', 'swept', 'late'] },
    ],
    // ?carta=sellada · ?carta=abierta draw the letter to the future self in its other states
    future: { next: '2730', letters: query.get('carta') === 'sellada' ? [{ opens_in: '2730', written_at: '2026-11-20T12:00:00', opened: false, message: null }] : query.get('carta') === 'abierta' ? [{ opens_in: '2710', written_at: '2026-05-08T12:00:00', opened: true, message: 'Hola, yo del futuro:\n\nHoy fue mi primer día de comité y todavía me tiemblan las manos. [b]No olvides a la gente que te recibió.[/b]\n\nOjalá en la próxima inducción seas [i]tú[/i] quien reciba así a [u]alguien[/u].' }] : [] },
    stamps,
    context: [{ record_id: 'rec2', team_id: 'tm', team_name: query.get('llegada') === 'sin-grupo' ? null : 'Dioses Nórdicos', team_photo_path: '/campus-800.jpg', partners: ['Sara Lucía Montes'], base_id: 'bs', base_name: query.get('llegada') === 'empate' ? 'Plazoleta de los Fundadores' : 'Atrio', base_photo_path: '/campus-800.jpg', event_id: 'ev', event_name: 'Carrera 2710', event_active: true }],
    people: [
      { kind: 'partner', record_id: 'rec2', committee: null, person_id: 'x1', full_name: 'Sara Lucía Montes', nickname: 'Sarita', photo_path: '/campus-800.jpg', is_lead: false, career: 'Ingeniería Industrial' },
      ...(role === 'coordinator' ? [] : [{ kind: 'partner' as const, record_id: 'rec2', committee: null, person_id: 'x2', full_name: 'Mateo Andrés Cuervo', nickname: 'Mateo', photo_path: null, is_lead: false, career: 'Ingeniería Civil' }]),
      ...[rec.committee, ...rec.extra_committees].flatMap((key) => [
        { kind: 'committee' as const, record_id: 'rec2', committee: key, person_id: `l-${key}`, full_name: 'Laura Camila Ortiz', nickname: 'Lau', photo_path: '/campus-800.jpg', is_lead: true, career: 'Ingeniería Industrial' },
        { kind: 'committee' as const, record_id: 'rec2', committee: key, person_id: `m-${key}`, full_name: 'Nicolás Rey', nickname: 'Nico', photo_path: null, is_lead: false, career: 'Ingeniería de Sistemas' },
        { kind: 'committee' as const, record_id: 'rec2', committee: key, person_id: `n-${key}`, full_name: 'Valentina Gómez', nickname: 'Vane', photo_path: null, is_lead: false, career: 'Bioingeniería' },
        { kind: 'committee' as const, record_id: 'rec2', committee: key, person_id: `o-${key}`, full_name: 'Camilo Mora', nickname: null, photo_path: null, is_lead: false, career: 'Ingeniería Civil' },
      ]),
      // the coordi of their career, who has not written yet (migration 0078)
      { kind: 'career' as const, record_id: 'rec2', committee: null, person_id: 'coordi-carrera', full_name: 'Sara Lucía Montes', nickname: 'Sara', photo_path: null, is_lead: true, career: 'Ingeniería de Sistemas' },
      ...['Cami', 'Jorchi', 'Dianita', 'Luchi', 'Pablo', 'Santi', 'Isa', 'Tomás'].map((nick, i) => ({ kind: 'generation' as const, record_id: null, committee: null, person_id: `g${i}`, full_name: `${nick} Apellido`, nickname: nick, photo_path: i % 3 === 0 ? '/campus-800.jpg' : null, is_lead: false, career: ['Bioingeniería', 'Ingeniería de Sistemas', 'Ingeniería Electrónica', 'Ingeniería Civil', 'Ingeniería Industrial', 'Microbiología'][i % 6] })),
    ],
    words: [
      { term_id: 'tm2', kind: 'coordis', committee: null, message: mTerm.welcome, author_name: 'Dani · Vane · Nico' },
      { term_id: 'tm2', kind: 'committee', committee: role === 'coordinator' ? 'caos' : 'clausura', message: 'Gracias por quedarse hasta el último abrazo: sin ustedes la inducción no tendría final.', author_name: 'Lau' },
      { term_id: 'tm2', kind: 'to_group', committee: null, coordi_id: 'otro', message: 'Los de Sistemas: aquí me tienen para lo que necesiten.', author_name: 'Lau' },
      { term_id: 'tm2', kind: 'from_inductors', committee: null, message: 'Gracias por confiar en nosotros y por cada trasnochada: [b]la inducción fue posible por ustedes[/b].', author_name: 'Sofi' },
      { term_id: 'tm2', kind: 'from_neos', committee: 'bienvenida', coordi_id: 'p1', message: 'Gracias por recibirnos como si nos conocieran de siempre.', author_name: null },
      { term_id: 'tm2', kind: 'to_lead', committee: 'caos', message: 'Gracias por enseñarnos que el desorden también se prepara con cariño.', author_name: 'Cami' },
    ],
  }
}
const sampleCareers: Record<string, [string, string]> = { nordica: ['nordica', 'Ingeniería de Sistemas'], griega: ['griega', 'Mecatrónica'], mexicana: ['mexicana', 'Ingeniería Industrial'], china: ['china', 'Bioingeniería'], egipcia: ['egipcia', 'Ingeniería Civil'] }
const samplePeople: PersonRow[] = [
  { passport: { id: 'a', username: 'camila.rojas', full_name: 'Camila Andrea Rojas Prieto', photo_path: null, nickname: 'Cami', generation: 'Minichips', joined_term: '2710', career: 'Ingeniería de Sistemas', second_career: 'Diseño Industrial', prior_inductions: 2, birth_date: '2005-03-15', inductions: 3, song: SAMPLE_SONG }, record: { id: 'r1', passport_id: 'a', term_id: 't', role: 'runner', career: 'Ingeniería de Sistemas', culture: 'nordica', team_id: 'g1', base_id: null } },
  { passport: { id: 'b', username: 'ana.ruiz', full_name: 'Ana Pardo Ruiz', photo_path: null, generation: 'Barbies', joined_term: '2630', career: 'Ingeniería de Sistemas', second_career: 'Ingeniería Industrial', prior_inductions: 0, inductions: 2 }, record: { id: 'r2', passport_id: 'b', term_id: 't', role: 'base', career: 'Ingeniería de Sistemas', culture: 'nordica', team_id: null, base_id: 'b1' } },
  { passport: { id: 'c', username: 'diana.pardo', full_name: 'Diana Carolina Pardo', photo_path: null, nickname: 'Dianita', generation: 'Peluches / Barbies', joined_term: '2610', career: 'Mecatrónica', status: 'ancestor', disable_at: '2027-05-30T00:00:00Z', inductions: 5 }, record: { id: 'r3', passport_id: 'c', term_id: 't', role: 'coordinator', career: 'Mecatrónica', culture: 'griega', team_id: null, base_id: null } },
  { passport: { id: 'e', username: 'jorge.mena', full_name: 'Jorge Esteban Mena', photo_path: null, nickname: 'Jorchi', generation: 'Barbies', joined_term: '2630', career: 'Ingeniería Civil', status: 'disabled', inductions: 2 }, record: null },
  { passport: { id: 'd', username: 'lucia.ortega', full_name: 'Lucía Marcela Ortega Páez', photo_path: null, generation: 'Minichips', joined_term: '2710', career: 'Ingeniería Civil', inductions: 1 }, record: null },
]
const sampleRows: InductorIn[] = [
  { line: 2, fullName: 'Camilo José Mora Ibáñez', careerWritten: 'Bioingeniería', career: 'Bioingeniería', secondWritten: 'Mecatrónica', secondCareer: 'Mecatrónica', prior: 4, birth: '', generation: 'Minichips', nickname: 'Camilo', songWritten: 'Mujeriego - Ryan Castro', username: 'camilo.mora', existing: false, errors: [] },
  { line: 3, fullName: 'Miguel Ángel Vera Soto', careerWritten: 'Civil', career: 'Ingeniería Civil', secondWritten: '', secondCareer: null, prior: 0, birth: '', generation: 'Minichips', nickname: '', songWritten: 'https://open.spotify.com/track/2K9vpqu9', username: 'miguel.vera', existing: false, errors: [] },
  { line: 4, fullName: 'Laura Camila Pinto', careerWritten: 'Ingeniería Ambiental', career: null, secondWritten: 'Medicina Veterinaria', secondCareer: null, prior: 0, birth: '', generation: '', nickname: '', songWritten: '', username: 'laura.pinto', existing: false, errors: [] },
  { line: 5, fullName: 'Sara Nelly Beltrán', careerWritten: 'Ingeniería Industrial', career: 'Ingeniería Industrial', secondWritten: '', secondCareer: null, prior: 0, birth: '', generation: 'Minichips', nickname: '', songWritten: 'Comernos - bad gyal', username: 'sara.beltran', existing: true, errors: [] },
  { line: 6, fullName: 'Sara Nelly Beltrán', careerWritten: 'Ingeniería Industrial', career: 'Ingeniería Industrial', secondWritten: '', secondCareer: null, prior: 0, birth: '', generation: 'Minichips', nickname: '', songWritten: '', username: 'sara.beltran', existing: true, errors: ['Esta persona está repetida en el archivo.'] },
]

// The pages of the PDF of the passport as pictures, and a button that builds the whole PDF (development only).
function PdfPreview({ data }: { data: MemberPassportData }) {
  const [pages, setPages] = useState<string[]>([])
  const [info, setInfo] = useState('')
  const [pdfUrl, setPdfUrl] = useState('')
  useEffect(() => {
    let urls: string[] = []
    void (async () => {
      const [{ renderToStaticMarkup }, font, pdf, script] = await Promise.all([
        import('react-dom/server'),
        import('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?inline'),
        import('../lib/passportPdf'),
        import('@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?inline'),
      ])
      const [logos, stampArt] = await Promise.all([pdf.loadLogos(data), pdf.loadStampArt(data)])
      const svgs = pdf.passportPageSvgs({ data, assets: { photo: null, logos, stampArt, font: font.default, script: script.default }, render: (el) => renderToStaticMarkup(el) })
      urls = svgs.map((s) => URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })))
      setPages(urls)
    })()
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [data])
  return (
    <main className="page">
      <h1>PDF del pasaporte</h1>
      <button
        onClick={() =>
          void import('../lib/passportPdf').then(async (m) => {
            const blob = await m.buildPassportPdf(data, 1.2)
            const head = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()).slice(0, 8))
            const text = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()))
            setPdfUrl(URL.createObjectURL(blob))
            setInfo(`${head.trim()} · ${(blob.size / 1024).toFixed(0)} KB · ${(text.match(/\/Type \/Page /g) ?? []).length} páginas`)
          })
        }
      >
        Armar el PDF
      </button>
      <p id="pdf-info">{info}</p>
      {pdfUrl && <iframe title="PDF" src={pdfUrl} style={{ width: '100%', height: 640, border: '1px solid var(--border-strong)' }} />}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '.6rem' }}>
        {pages.map((u) => (
          <img key={u} src={u} alt="" style={{ width: '100%', border: '1px solid var(--border-strong)' }} />
        ))}
      </div>
    </main>
  )
}

function HabilitadaPreview({ user }: { user: { full_name: string; username: string; photo_path?: string | null } }) {
  const [tour, setTour] = useState(false)
  const [tab, setTab] = useState<'ronda' | 'resultados' | 'base'>('ronda')
  const tabs = [
    { id: 'ronda' as const, label: 'Ronda', icon: <Flag size={22} aria-hidden="true" /> },
    { id: 'resultados' as const, label: 'Resultados', icon: <Trophy size={22} aria-hidden="true" /> },
    { id: 'base' as const, label: 'Mi base', icon: <MapPin size={22} aria-hidden="true" /> },
  ]
  return (
    <AppShell title="Mi base" showTitle={tab === 'ronda'} user={user} alerts>
      <div className="base-view">
        <PhaseBanner phase="enabled" onTutorial={tab === 'ronda' ? () => setTour(true) : undefined} compact={tab !== 'ronda'} />
        <BaseTicket name="Atrio" photoPath="/campus-800.jpg" sealed={0} />
        <MatchCard match={baseMatchPending} teams={teams} onSent={noopAsync} eventId="e1" base={previewBase} codes={baseCodes} legs={{}} locked />
        <BottomNav tabs={tabs} active={tab} transition={false} onChange={setTab} />
        {tour && <Tutorial steps={baseTutorial()} onTab={(t) => setTab(t as typeof tab)} onClose={() => setTour(false)} />}
      </div>
    </AppShell>
  )
}

export default function Preview() {
  const { screen } = useParams()

  if (screen === 'pasaporte-pdf') {
    const query = new URLSearchParams(window.location.search)
    const [culture, career] = sampleCareers[query.get('cultura') ?? 'nordica'] ?? sampleCareers.nordica
    return <PdfPreview data={memberData((query.get('rol') ?? 'runner') as PassportRole, culture, career, query)} />
  }

  if (screen === 'comites') {
    // the logos of the committees, in the colour of each one and golden (for who coordinates it), and the mark of each culture
    return (
      <main className="page">
        <h1>Logos de los comités</h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
          {COMMITTEES.map((c) => (
            <CommitteeLogo key={c.key} committee={c.key} size={170} />
          ))}
        </div>
        <h2>Coordis (dorado)</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
          {COMMITTEES.map((c) => (
            <CommitteeLogo key={c.key} committee={c.key} gold size={170} />
          ))}
        </div>
        <h2>La cultura que te tocó</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
          {(['nordica', 'griega', 'mexicana', 'china', 'egipcia'] as const).map((k) => (
            <span key={k} className={`culture-${k}`} style={{ '--culture-ink': `var(--ink-${{ nordica: 4, griega: 1, mexicana: 3, china: 2, egipcia: 5 }[k]})` } as CSSProperties}>
              <CultureEmblem culture={k} size={170} />
            </span>
          ))}
        </div>
      </main>
    )
  }

  if (screen?.startsWith('pasaporte-')) {
    // pasaporte-corredor, pasaporte-base, pasaporte-coordi, plus ?cultura=griega (nordica by default) and ?portada (closed cover)
    const query = new URLSearchParams(window.location.search)
    const [culture, career] = sampleCareers[query.get('cultura') ?? 'nordica'] ?? sampleCareers.nordica
    const role: PassportRole = screen === 'pasaporte-base' ? 'base' : screen === 'pasaporte-coordi' ? 'coordinator' : 'runner'
    return <MemberPage data={memberData(role, culture, career, query)} user={{ full_name: 'Daniel Rodríguez', username: 'daniel.rodriguez' }} startOpen={!query.has('portada')} startPage={Number(query.get('pagina') ?? 0)} startTab={query.get('tab') === 'perfil' ? 'perfil' : 'pasaporte'} />
  }

  if (screen === 'inductores') {
    const query = new URLSearchParams(window.location.search)
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'e1', name: 'Carrera 2710', code: '2710', phase: 'started' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <div className="title-row"><h1>Inductores</h1></div>
          <details className="card info-box" open={query.has('info')}>
            <summary><HeartHandshake size={24} aria-hidden="true" /><span>¿Qué es un inductor?</span></summary>
            <blockquote>
              <p>Ser inductor es abrirle la puerta a alguien que llega con ilusión y con susto, y hacer que se sienta en casa desde el primer día.</p>
              <p>No se trata de saber más, sino de acompañar: escuchar, orientar, esperar a quien se queda atrás y celebrar con quien llega.</p>
              <p>Es devolver, sirviendo, lo que alguna vez nos dieron a nosotros.</p>
              <footer>Amar y servir</footer>
            </blockquote>
          </details>
          <div className="inductor-actions" role="group" aria-label="Agregar inductores">
            <button type="button" className={`action-tab${query.get('panel') === 'new' ? ' on' : ''}`}><UserPlus size={20} aria-hidden="true" /><span><strong>Registrar inductor/a nuevo</strong></span></button>
            <button type="button" className={`action-tab${query.get('panel') === 'bulk' ? ' on' : ''}`}><FileSpreadsheet size={20} aria-hidden="true" /><span><strong>Carga masiva con Excel</strong></span></button>
          </div>
          {query.get('panel') === 'new' && (
            <section className="card panel-card">
              <h2>Registrar inductor/a nuevo</h2>
              <NewInductorForm careers={['Bioingeniería', 'Ingeniería Civil', 'Ingeniería de Sistemas', 'Mecatrónica']} people={[]} usernames={new Set()} busy={false} run={async () => undefined} onError={noop} onCreated={noop} />
            </section>
          )}
          {query.get('panel') === 'bulk' && (
            <section className="card panel-card">
              <h2>Carga masiva con Excel</h2>
              <InductorsBulk careers={['Bioingeniería', 'Ingeniería Civil', 'Ingeniería Industrial', 'Ingeniería de Sistemas', 'Mecatrónica']} people={[{ id: 's', username: 'sara.beltran', full_name: 'Sara Nelly Beltrán', photo_path: null }]} usernames={new Set()} onDone={async () => undefined} startRows={sampleRows} />
            </section>
          )}
          <section className="card people-card">
            <div className="people-head"><h2 className="grow">Todos los inductores</h2><span className="badge">{samplePeople.length} inductores</span></div>
            <FilterBar
              groups={[
                { id: 'career', label: 'Carrera', options: [{ value: 'Sistemas', label: 'Sistemas', count: 2 }, { value: 'Mecatrónica', label: 'Mecatrónica', count: 1 }, { value: 'Civil', label: 'Civil', count: 1 }], selected: query.has('filtro') ? ['Sistemas', 'Civil'] : [], onChange: noop },
                { id: 'generation', label: 'Generación', options: [{ value: 'textiles', label: 'Textiles', count: 0 }, { value: 'minichips', label: 'Minichips', count: 2 }, { value: 'barbies', label: 'Barbies', count: 1 }, { value: 'peluches', label: 'Peluches', count: 1 }], selected: query.has('filtro') ? ['barbies'] : [], onChange: noop },
                { id: 'state', label: 'Estado', options: [{ value: 'active', label: 'Activos', count: 3 }, { value: 'ancestor', label: 'Ancestros', count: 1 }], selected: [], onChange: noop },
              ]}
              onClear={noop}
            >
              <label className="search"><Search size={16} aria-hidden="true" /><input defaultValue={query.get('q') ?? ''} placeholder="Buscar inductor, carrera o @" aria-label="Buscar" /></label>
            </FilterBar>
            <ul className="list people">
              {samplePeople.map((p, i) => (
                <PersonItem key={p.passport.id} person={p} career={p.passport.career} careers={['Bioingeniería', 'Ingeniería Civil', 'Ingeniería de Sistemas', 'Mecatrónica']} usernames={new Set(['camila.rojas'])} startEditing={query.has('editar') && i === 0} busy={false} onIdentity={noop} onPhoto={noop} onReset={noop} onDelete={noop} onAncestor={noop} onReactivate={noop} onDisable={noop} />
              ))}
            </ul>
          </section>
        </main>
      </div>
    )
  }

  if (screen === 'dialogs') {
    return (
      <AppShell title="Ventanas" user={user}>
        <section className="card">
          <h2>Ventanas emergentes</h2>
          <p className="muted">Toca cada botón para ver cómo se ve.</p>
          <div className="row">
            <button onClick={() => void promptDialog({ title: 'Avisar a la base', message: 'Les llega como notificación y les suena el teléfono.', label: 'Mensaje', defaultValue: 'Apúrense con el juego: el siguiente cruce está esperando.', confirmLabel: 'Enviar aviso', icon: 'bell' })}>Mensaje</button>
            <button className="ghost" onClick={() => void confirmDialog({ title: '¿Enviar los resultados?', message: 'Una vez enviados solo el coordi puede corregirlos.', details: ['Barra: Dioses Griegos', 'Pregunta: Samuráis', 'Minijuego: Dioses Griegos'], confirmLabel: 'Enviar resultados', icon: 'send' })}>Resultados</button>
            <button className="ghost danger" onClick={() => void confirmDialog({ title: '¿Eliminar la base "Atrio"?', message: 'Se borran también sus cruces y los puntos registrados.', confirmLabel: 'Eliminar base', tone: 'danger', icon: 'trash' })}>Eliminar</button>
            <button className="ghost" onClick={() => void confirmDialog({ title: '¿Cerrar sesión?', message: 'Este teléfono dejará de recibir los avisos de la carrera.', confirmLabel: 'Cerrar sesión', icon: 'logout' })}>Salir</button>
          </div>
        </section>
      </AppShell>
    )
  }

  // the first request failed (bad signal): not the same as having no Carrera
  if (screen === 'carga-fallida') {
    return (
      <AppShell title="Mi base" user={inspector}>
        <LoadFailed onRetry={noop} />
      </AppShell>
    )
  }

  // a group is late for the NEXT round: the banner carries its own button to hurry the groups
  if (screen === 'base-demora') {
    return (
      <AppShell title="Mi base" showTitle={false} user={inspector} alerts>
        <div className="base-view" style={baseInk}>
          <AlertBanner
            title="Ronda 3: grupos en demora"
            action={<button type="button" className="ghost banner-action">Apurar a los grupos</button>}
          >
            Dioses Griegos llevan 14 min en el traslado (máximo 10 min).
          </AlertBanner>
          <div className="tab-view fwd">
            <BaseTicket name="Atrio" photoPath="/campus-800.jpg" sealed={1} />
            <MatchCard match={baseMatchPlaying} teams={teams} onSent={noopAsync} eventId="e1" base={previewBase} codes={baseCodes} />
          </div>
          <BottomNav tabs={baseTabs} active="ronda" transition={false} onChange={noop} />
        </div>
      </AppShell>
    )
  }

  // what replaces a blank page when the app cannot draw
  if (screen === 'error-app') return <AppErrorView message="Failed to fetch dynamically imported module" onReload={noop} onRepair={noop} />

  if (screen === 'sin-carrera' || screen === 'sin-carrera-base') {
    return (
      <AppShell title={screen === 'sin-carrera' ? 'Mi grupo' : 'Mi base'} user={user}>
        <NoActiveCarrera role={screen === 'sin-carrera' ? 'runner' : 'base'} />
      </AppShell>
    )
  }

  if (screen === 'runner-alertas') {
    return (
      <AppShell title="Mi grupo" user={user}>
        <StatusBar name="Dioses Griegos" photoPath={null} />
        <section className="card">
          <h2>Alertas</h2>
          <p className="muted">Para que te avisemos cuando vayas tarde a la siguiente base: con el sonido activado suena cada 30 segundos mientras dure la demora; con las notificaciones te llega aunque el teléfono esté bloqueado.</p>
          <button className="ghost sound-toggle asleep">Toca aquí para reactivar el sonido</button>
          <button className="ghost sound-toggle on">Notificaciones activadas</button>
        </section>
        <div className="alert-banner" role="alert">
          <BellRing size={24} aria-hidden="true" />
          <div className="grow"><strong>Llevas 12 min en el traslado</strong><p>El máximo para este tramo es 10 min. ¡Apúrate hacia Cancha de Fútbol! Si ya llegaste, avísale a la base.</p></div>
        </div>
        <BottomNav tabs={runnerTabs} active="ronda" onChange={noop} />
      </AppShell>
    )
  }

  if (screen === 'runner-sello') {
    return (
      <AppShell title="Mi grupo" user={user}>
        <StatusBar name="Dioses Griegos" photoPath={null} points={3} />
        <CurrentRound match={routeMatches[1]} myId="t0" teams={teamById} totalRounds={5} rest={new URLSearchParams(window.location.search).has('descanso')} />
        <StampMoment seed="x2" name="Biblioteca Alfonso Borrero" photoPath="/campus-800.jpg" round={2} time="12:04" onClose={noop} />
      </AppShell>
    )
  }

  if (screen === 'historial') {
    const items = ['barra', 'pregunta', 'minijuego']
    const mk = (id: string, name: string, at: string, standings: { team: string; points: number }[], rounds: number): Archive => ({
      id, event_name: name, term_name: name.slice(-4), archived_at: at, matches_played: rounds * 2, standings,
      results: Array.from({ length: rounds }, (_, r) => r + 1).flatMap((round) => items.map((item, i) => ({ round, base: round === 1 ? 'Atrio' : 'Biblioteca', team_a: standings[0].team, team_b: standings[round % standings.length || 1].team, item, winner: i === 2 && round === 2 ? null : (i % 2 ? standings[0].team : standings[round % standings.length || 1].team), voided: i === 2 && round === 2 }))),
    })
    const archives = [
      mk('h1', 'Carrera 2710', '2027-01-22T20:30:00Z', [{ team: 'Fénix', points: 9 }, { team: 'Quimeras', points: 8 }, { team: 'Titanes', points: 6 }, { team: 'Sirenas', points: 5 }, { team: 'Dioses Griegos', points: 2 }], 2),
      mk('h2', 'Carrera 2630', '2026-08-14T18:10:00Z', [{ team: 'Valkirias', points: 7 }, { team: 'Sirenas', points: 7 }, { team: 'Faraones', points: 4 }], 1),
    ]
    return (
      <div className="admin tower">
        <AdminNav event={null} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <HistorialView archives={new URLSearchParams(window.location.search).has('vacio') ? [] : archives} loading={false} missing={false} error={null} onRemove={noop} />
        </main>
      </div>
    )
  }

  if (screen === 'carreras-lista') {
    // every carrera as a ticket: the permanent test one, two open and two finished; and a theme still free to create another
    const base = { is_active: false, started_at: null, term_id: null, coordinator_id: null, max_travel_minutes: 10 }
    const events = [
      { ...base, id: 'e0', name: 'Carrera de prueba', code: null, phase: 'enabled' as const, is_test: true },
      { ...base, id: 'e3', name: 'Carrera 2710', code: '2710', phase: 'started' as const, is_test: false, is_active: true },
      { ...base, id: 'e2', name: 'Carrera 2630', code: '2630', phase: 'archived' as const, is_test: false },
      { ...base, id: 'e1', name: 'Carrera 2610', code: '2610', phase: 'archived' as const, is_test: false },
    ]
    const counts = { e0: { teams: 4, bases: 5, matches: 10 }, e3: { teams: 8, bases: 12, matches: 40 }, e2: { teams: 8, bases: 12, matches: 40 } }
    const templates = [{ key: 'mitologias', name: 'Mitologías', usedBy: 'Carrera 2710' }, { key: 'zodiaco', name: 'Zodiaco', usedBy: null }]
    return (
      <div className="admin tower">
        <AdminNav event={null} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <CarrerasView events={events} counts={counts} next="2730" templates={templates as never} free={templates.filter((t) => !t.usedBy) as never} template="zodiaco" onTemplate={noop} busy={false} error={null} onCreate={noop} />
        </main>
      </div>
    )
  }

  if (screen === 'base-rotacion') {
    return (
      <AppShell title="Mi base" user={user}>
        <RotationCard state="waiting" names={['Fénix', 'Titanes']} onConfirm={noop} />
        <RotationCard state="ready" names={['Fénix', 'Titanes']} onConfirm={noop} />
        <RotationCard state="done" names={['Fénix', 'Titanes']} onConfirm={noop} />
      </AppShell>
    )
  }

  if (screen === 'sellos-15') {
    // one seed for each of the fifteen mythology seals, so every one can be reviewed
    const seeds = SEAL_ORDER.map((key) => {
      for (let n = 0; n < 5000; n++) if (sealForSeed(`s${n}`).key === key) return `s${n}`
      return 's0'
    })
    return (
      <AppShell title="Sellos" user={user}>
        <section className="card">
          <h2>Los quince sellos de las bases</h2>
          <div className="row" style={{ gap: '1rem' }}>
            {seeds.map((seed, i) => (
              <Stamp key={seed} seed={seed} name={['Atrio', 'Biblioteca', 'Cancha de Fútbol', 'Claustro', 'Laboratorio', 'Cafetería', 'Auditorio', 'Plaza', 'Mirador', 'Jardín', 'Coliseo', 'Capilla', 'Torre', 'Museo', 'Portería'][i]} round={i + 1} time="12:04" state="stamped" size={150} straight />
            ))}
          </div>
        </section>
      </AppShell>
    )
  }

  if (screen === 'sellos') {
    const seeds = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7', 'x8']
    return (
      <AppShell title="Sellos" user={user}>
        <section className="card">
          <h2>Un sello por base</h2>
          <p className="muted">La forma y la tinta salen del identificador de cada base.</p>
          <div className="row" style={{ gap: '1rem' }}>
            {seeds.map((seed, i) => (
              <Stamp key={seed} seed={seed} name={['Atrio', 'Biblioteca', 'Cancha de Fútbol', 'Claustro', 'Laboratorio', 'Cafetería', 'Auditorio', 'Plaza'][i]} photoPath="/campus-800.jpg" round={i + 1} time="12:0" state={i === 7 ? 'done' : 'stamped'} size={130} />
            ))}
            <Stamp seed="y1" name="Atrio" round={3} state="current" size={130} photoPath="/campus-800.jpg" />
            <Stamp seed="y2" name="Atrio" round={4} state="pending" size={130} />
            <Stamp seed="y3" name="Atrio" round={5} state="rest" size={130} />
          </div>
        </section>
      </AppShell>
    )
  }

  if (screen === 'runner-fin') {
    return (
      <AppShell title="Mi grupo" user={user} alerts>
        <div className="tab-view fwd">
          <FinishedCard team="Dioses Griegos" matches={routeMatches.filter((m) => m.round_number !== 3)} onPassport={noop} />
        </div>
        <BottomNav tabs={runnerTabs} active="ronda" onChange={noop} />
      </AppShell>
    )
  }

  if (screen === 'runner' || screen === 'runner-ruta' || screen === 'runner-top') {
    const tab = screen === 'runner' ? 'ronda' : screen === 'runner-ruta' ? 'ruta' : 'top'
    return (
      <AppShell
        title="Mi grupo"
        showTitle={tab === 'ronda'}
        user={user}
        alerts
      >
        <div className="tab-view fwd">
        {tab === 'ronda' && (
          <>
            <StatusBar name="Dioses Griegos" photoPath={null} points={7} />
            <CurrentRound match={routeMatches[1]} myId="t0" teams={teamById} totalRounds={5} rest={new URLSearchParams(window.location.search).has('descanso')} />
            <AfterCard match={routeMatches.find((m) => m.round_number === 4)!} myId="t0" teams={teamById} />
          </>
        )}
        {tab === 'ruta' && (
          <Passport
            team="Dioses Griegos"
            flight="JV 213"
            mine={routeMatches}
            totalRounds={5}
            nextId="m2"
            detail={(m) => <ItemResults match={routeMatches.find((x) => x.id === m.id) ?? routeMatches[0]} teams={teamById} />}
          />
        )}
        {tab === 'top' && <PreviewTop teams={standings.map((r) => ({ team_id: r.team_id, name: r.name, photo_path: r.photo_path }))} />}
        </div>
        <BottomNav tabs={runnerTabs} active={tab} onChange={noop} />
      </AppShell>
    )
  }

  if (screen === 'base-resultados') {
    return (
      <AppShell title="Resultados" showTitle={false} user={inspector} alerts>
       <div className="base-view" style={baseInk}>
        <div className="tab-view fwd">
        <BaseTicket name="Atrio" photoPath="/campus-800.jpg" sealed={2} />
        <section className="top-others">
         <h2 className="title-tag"><Users size={18} aria-hidden="true" />Equipos de la carrera<b className="num">{teams.size}</b></h2>
         <div className="card"><TeamNames teams={[...teams.values()]} onSelect={() => {}} /></div>
        </section>
        <section className="top-others">
         <h2 className="title-tag"><ClipboardCheck size={18} aria-hidden="true" />Cruces de tu base<b className="num">2</b></h2>
         <div className="card">
          <CrucesList finished={[baseMatchFinished1, baseMatchFinished2]} teams={teams} />
         </div>
        </section>
        </div>
        <BottomNav tabs={baseTabs} active="resultados" transition={false} onChange={noop} />
       </div>
      </AppShell>
    )
  }

  if (screen === 'admin-carreras' || screen === 'admin-carrera-shell') {
    const mk = (id: string, name: string, code: string | null, phase: EventRow['phase'], is_test = false): EventRow => ({ id, name, code, is_test, phase, is_active: phase !== 'disabled' && phase !== 'archived', started_at: null, max_travel_minutes: 10 })
    const events = [mk('t', 'Carrera de prueba', null, 'enabled', true), mk('a', 'Carrera 2710', '2710', 'disabled'), mk('h', 'Carrera 2610', '2610', 'archived')]
    const ctx = { events, event: events[1], mode: 'live' as const, running: true, setMode: noop, selectEvent: noop, reload: noopAsync }
    return (
      <div className="admin tower">
        <AdminNav event={events[1]} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminContext.Provider value={ctx}>{screen === 'admin-carreras' ? <Carreras /> : <CarreraShell />}</AdminContext.Provider>
        </main>
      </div>
    )
  }
  if (screen === 'event-seals') {
    return (
      <div className="admin tower"><main className="admin-main"><section className="card"><h2>Sellos de una carrera</h2>
        <div className="seal-grid">
          {SHAPES.map((shape, i) => <figure key={shape} className="seal-item"><EventSealView shape={shape} color={hslToHex((i * 47 + 20) % 360, 62, 55)} initial={shape} size={88} /><figcaption>{shape}</figcaption></figure>)}
          <figure className="seal-item"><EventSealView shape="circle" color="currentColor" gold initial="Coordi" size={88} /><figcaption>coordi (dorado)</figcaption></figure>
        </div>
      </section></main></div>
    )
  }
  if (screen === 'insignias-opciones') {
    return (
      <main className="page insignia-options">
        <h1>Insignias de la Javeriana</h1>
        <p className="muted">La insignia de cada grupo de carreras: medalla dorada de ocho brazos (Cruz San Pedro Claver), colgada de un pasador por una cinta con los colores de la bandera de la Javeriana. El centro es el azul de la bandera con el dibujo de la carrera; el nombre va grabado en el aro.</p>
        <section className="card insignia-option">
          <h2>Con cinta (la insignia grande: pasaporte y ficha de la carrera)</h2>
          <div className="insignia-row">
            {INSIGNIA_KEYS.map((k) => <MedallaBadge key={k} career={k} size={200} />)}
            <MedallaBadge career="general" label="Derecho" size={200} />
            <MedallaBadge career="general" label="Medicina Veterinaria" size={200} />
          </div>
        </section>
        <section className="card insignia-option">
          <h2>Detalle</h2>
          <div className="insignia-row">
            {INSIGNIA_KEYS.map((k) => <MedallaBadge key={k} career={k} size={330} ribbon={false} />)}
            <MedallaBadge career="general" label="Derecho" size={330} ribbon={false} />
          </div>
        </section>
        <section className="card insignia-option">
          <h2>Solo la medalla (listas y avatares)</h2>
          <div className="insignia-row">
            {INSIGNIA_KEYS.map((k) => <MedallaBadge key={k} career={k} size={120} ribbon={false} />)}
            <MedallaBadge career="general" label="Psicología" size={120} ribbon={false} />
          </div>
          <div className="insignia-row small">
            {INSIGNIA_KEYS.map((k) => <MedallaBadge key={k} career={k} size={56} ribbon={false} />)}
            {INSIGNIA_KEYS.map((k) => <MedallaBadge key={`r${k}`} career={k} size={40} />)}
          </div>
        </section>
      </main>
    )
  }
  if (screen === 'admin-insignias') return <div className="admin tower"><main className="admin-main"><Insignias /></main></div>
  if (screen === 'admin-comites') return <div className="admin tower"><main className="admin-main"><Comites /></main></div>
  if (screen === 'sellos-taller') {
    // the seal workshop with sample data: every section, ALL the inducciones by default, and one chosen
    return <SellosPreview user={user} />
  }
  if (screen === 'admin-sellos') return <div className="admin tower"><main className="admin-main"><Sellos /></main></div>

  // Usuarios (step 9): the summary, a card per user and the new one last (?listos = nothing missing)
  if (screen === 'carrera-usuarios') {
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main"><SampleUsuarios ready={new URLSearchParams(window.location.search).has('listos')} /></main>
      </div>
    )
  }

  // Inductores (step 6): the summary and a compact card per person (?vacio = nobody yet, ?listos = nothing missing)
  if (screen === 'carrera-inductores') {
    const q = new URLSearchParams(window.location.search)
    const ready = q.has('listos')
    const teams = ['Dioses Griegos', 'Vikingos', 'Aztecas'].map((name, i) => ({ id: `t${i}`, name }))
    const bases = ['Atrio', 'Biblioteca'].map((name, i) => ({ id: `b${i}`, name }))
    // nickname, role, group, base, committees («*» = coordinates it)
    const plan: [string, string, PassportRole, string | null, string | null, string[]][] = [
      ['Daniel Rodríguez', 'Dani', 'coordinator', null, null, ['carrera*', 'bienvenida*']],
      ['Vanesa Gómez', 'Vane', 'runner', 't0', null, ['meraki*', 'caos*']],
      ['Nicolás Pérez', '', 'runner', 't0', null, ['carrera']],
      ['Laura Martínez', 'Lau', 'runner', 't0', null, ['caos']],
      ['Santiago Ruiz', 'Santi', 'runner', ready ? 't1' : null, null, ready ? ['meraki'] : []],
      ['Camila Torres', '', 'base', null, 'b0', ['clausura*']],
      ['Andrés Castro', 'Andy', 'runner', ready ? 't2' : null, null, ['conzumo']],
      ['María José Díaz', 'Majo', 'base', null, ready ? 'b1' : 'b0', ['conzumo*', 'meraki']],
    ]
    const people: PersonRow[] = q.has('vacio') ? [] : plan.map(([full_name, nickname, role, team_id, base_id, committees], i) => {
      const all = committees.map((c) => ({ key: c.replace('*', ''), lead: c.endsWith('*') }))
      return {
        passport: { id: `p${i}`, username: full_name.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), full_name, photo_path: null, nickname: nickname || null },
        record: { id: `r${i}`, passport_id: `p${i}`, term_id: 't', role, career: i % 2 ? 'Mecatrónica' : 'Ingeniería de Sistemas', culture: 'nordica', team_id, base_id, ...committeePatch({}, all), disabled: !ready && i === 6 },
      }
    })
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <CarreraInductoresView eventName="Carrera 2710" people={people} teams={teams} bases={bases} leftOut={ready ? [] : ['Lucho']} busy={false} onRole={noop} onLink={noop} onCommittees={noop} onToggleDisabled={noop} />
        </main>
      </div>
    )
  }

  // Pasaporte (step 8): the words of the coordis and of each committee (?listos = the coordis already wrote)
  if (screen === 'carrera-pasaporte') {
    const ready = new URLSearchParams(window.location.search).has('listos')
    const who = (passport_id: string, full_name: string, nickname: string, committee: string, committee_lead: boolean, career: string, joined_term = '2510') =>
      ({ passport_id, career, committee, committee_lead, extra_committees: [], extra_leads: [], passports: { full_name, username: nickname.toLowerCase(), nickname, joined_term } })
    const people = [
      who('p1', 'Daniel Rodríguez', 'Dani', 'carrera', true, 'Ingeniería de Sistemas'),
      who('p2', 'Laura Martínez', 'Lau', 'bienvenida', true, 'Mecatrónica'),
      who('p3', 'Andrés Peña', 'Andresito', 'bienvenida', true, 'Ingeniería Industrial'),
      who('p4', 'Camila Torres', 'Cami', 'bienvenida', false, 'Redes', '2710'),
      who('p5', 'Mario Gómez', 'Mayo', 'caos', true, 'Ingeniería Civil'),
      who('p6', 'Sofía Rojas', 'Sofi', 'caos', false, 'Sistemas'),
    ]
    const careers = {
      groups: [{ id: 'g1', name: 'Tronicas', badgeKey: 'tronicas' }, { id: 'g2', name: 'Sistemas', badgeKey: 'sistemas' }, { id: 'g3', name: 'Industrial', badgeKey: 'industrial' }, { id: 'g4', name: 'Biomec', badgeKey: 'biomec' }, { id: 'g5', name: 'Civil', badgeKey: 'civil' }],
      list: [{ name: 'Mecatrónica', group_id: 'g1' }, { name: 'Redes', group_id: 'g1' }, { name: 'Sistemas', group_id: 'g2' }, { name: 'Industrial', group_id: 'g3' }, { name: 'Bioingeniería', group_id: 'g4' }, { name: 'Civil', group_id: 'g5' }],
    }
    const words: PassportWord[] = ready
      ? [
          { term_id: 't1', kind: 'coordis', committee: null, message: 'Gracias por darle vida a la inducción. Háganlo con el corazón.', author_name: 'Dani · Andresito · Lau · Mayo' },
          { term_id: 't1', kind: 'from_inductors', committee: null, message: 'Gracias por confiar en nosotros y por cada trasnochada.', author_id: 'p6', author_name: 'Sofi' },
          { term_id: 't1', kind: 'committee', committee: 'bienvenida', coordi_id: 'p2', message: 'Son la primera cara que ven: que sea la mejor.', author_id: 'p2', author_name: 'Lau' },
          { term_id: 't1', kind: 'to_lead', committee: 'caos', coordi_id: 'p5', message: 'Gracias por enseñarnos que el desorden también se prepara.', author_id: 'p6', author_name: 'Sofi' },
          { term_id: 't1', kind: 'from_group', committee: null, coordi_id: 'p1', message: 'Los de Sistemas te agradecemos cada trasnochada.', author_id: 'p6', author_name: 'Sofi' },
        ]
      : []
    const done = () => Promise.resolve(true)
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main"><CarreraPasaporteView eventName="Carrera 2710" termId="t1" termName="2710" words={words} people={people} careers={careers} committees={COMMITTEES} busy={false} onSave={done} onRemove={done} /></main>
      </div>
    )
  }

  // Coordis y comités (step 7): the summary, the coordi of the carrera (whoever coordinates the committee Carrera) and a card per committee (?completo = nothing missing, ?sincoordi = nobody coordinates Carrera)
  if (screen === 'carrera-comites') {
    const q = new URLSearchParams(window.location.search)
    const done = q.has('completo')
    const names = ['Daniel Rodríguez', 'Vanesa Gómez', 'Nicolás Pérez', 'Laura Martínez', 'Santiago Ruiz', 'Camila Torres', 'Andrés Castro', 'María José Pérez Villamizar']
    const people = names.map((full_name, i) => ({ id: `p${i}`, full_name, username: full_name.split(' ')[0].toLowerCase(), nickname: i === 7 ? null : ['Dani', 'Vane', 'Nico', 'Lau', 'Santi', 'Cami', 'Andresito'][i] }))
    const plan: [string | null, boolean][] = [['carrera', !q.has('sincoordi')], ['carrera', false], ['meraki', true], ['meraki', false], ['caos', false], ['clausura', done], ['conzumo', done], [done ? 'caos' : null, false]]
    const records = plan.map(([committee, lead], i) => ({ id: `r${i}`, passport_id: `p${i}`, role: 'runner', committee, committee_lead: lead, extra_committees: i === 0 ? ['bienvenida'] : [], extra_leads: i === 0 && done ? ['bienvenida'] : [], passports: { full_name: people[i].full_name, username: people[i].username, nickname: people[i].nickname } }))
    const assigned = new Set(done ? ['carrera', 'meraki', 'caos', 'clausura', 'conzumo', 'bienvenida'] : ['carrera', 'meraki', 'caos', 'clausura', 'bienvenida'])
    if (done) { records[4].committee_lead = true; records[3].committee_lead = true } // Meraki with two coordis
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <CarreraComitesView eventName="Carrera 2710" records={records} committees={allCommittees()} assigned={assigned} embedded={q.has('embebido')} />
        </main>
      </div>
    )
  }

  // Cruces (step 5): the circle written from round 1, with round 2 as a rest (?mano = a hand-made schedule with things to review,
  // ?vacio = no cruces yet, ?jugando = the carrera is running)
  if (screen === 'carrera-cruces') {
    const q = new URLSearchParams(window.location.search)
    const big = q.has('grande') // 11 bases and 22 groups, like a real carrera
    const pics = ['cerezas', 'fresas', 'limones', 'mangos', 'papayas', 'pinas', 'uvas']
    const names = ['Dioses Griegos', 'Vikingos', 'Aztecas', 'Faraones', 'Dragones de Jade', 'Samuráis', 'Mayas', 'Incas', 'Espartanos', 'Celtas', 'Romanos', 'Fenicios', 'Persas', 'Muiscas', 'Olmecas', 'Sumerios', 'Mongoles', 'Troyanos', 'Atlantes', 'Amazonas', 'Titanes', 'Argonautas']
    const places = ['Atrio', 'Cancha de Fútbol', 'Biblioteca', 'Capilla', 'Coliseo', 'Cafetería Central', 'Plazoleta Barón', 'Edificio de Artes', 'Jardín Botánico', 'Parqueadero Norte', 'Fuente']
    const teams = names.slice(0, big ? 22 : 6).map((name, i) => ({ id: `t${i}`, name, photo_path: i % 8 === 5 ? null : `/prueba/grupos/${pics[i % 7]}.svg` }))
    const bases = places.slice(0, big ? 11 : 3).map((name, i) => ({ id: `b${i}`, name }))
    const plan: [number, number, number, number][] = [[1, 0, 0, 1], [1, 1, 2, 3], [1, 2, 4, 5], [2, 1, 0, 2], [2, 2, 1, 4], [2, 0, 3, 5], [3, 2, 0, 3], [3, 0, 1, 5]]
    const playing = q.has('jugando')
    const slots = q.has('mano')
      ? plan.map(([round, base, a, b]) => ({ round_number: round, base_id: `b${base}`, team_a: `t${a}`, team_b: `t${b}` }))
      : ringSchedule(bases.map((x, i) => ({ baseId: x.id, clockwise: `t${i * 2}`, counter: `t${i * 2 + 1}` })), bases.length)
    const matches: MatchRow[] = q.has('vacio') ? [] : slots.map((m, i) => {
      const first = m.round_number === 1
      const now = m.round_number === 2 && m.base_id === 'b1'
      return { ...m, id: `m${i}`, status: playing && first ? 'finished' : playing && now ? 'in_progress' : 'pending', arrived_at: playing && (first || now) ? '2026-01-20T10:05:00Z' : null, finished_at: null }
    })
    const pb = bases.map((x, i) => ({ ...x, lat: x.name === 'Fuente' ? null : 4.6, lng: x.name === 'Fuente' ? null : -74.06, sort_order: i }))
    const legs = pb.flatMap((x, i) => [pb[(i + 1) % pb.length]].map((y) => ({ key: `${x.id}>${y.id}`, from: x, to: y })))
    const legStored: Record<string, number> = Object.fromEntries(legs.filter((_, i) => i % 2 === 0).map((l, i) => [l.key, 6 + (i % 4)]))
    const legValues = Object.fromEntries(legs.map((l) => [l.key, legStored[l.key] !== undefined ? String(legStored[l.key]) : '']))
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: playing ? 'started' : 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <CrucesView eventName="Carrera 2710" teams={teams} bases={bases} matches={matches} restRounds={q.has('vacio') ? [] : [2]} legs={<TravelLegsView legs={legs} values={legValues} stored={legStored} walking={{}} defaultMinutes={10} missingCoords={['Fuente']} busy={false} mapReady message={null} error={null} onChange={noop} onDiscard={noop} onFromMap={noop} onSave={noop} />} busy={false} error={null} onClearAll={noop} />
        </main>
      </div>
    )
  }

  // Bases (step 4): the summary, a card per base with its photo, what it lacks and its seal, and the new one last (?listas = nothing missing,
  // ?sinsellos = a carrera that has not loaded seals yet)
  if (screen === 'carrera-bases') {
    const ready = new URLSearchParams(window.location.search).has('listas')
    const staffPeople = ['Daniel Rodríguez', 'Vanesa Gómez', 'Nicolás Pérez', 'Laura Martínez', 'Santiago Ruiz', 'Camila Torres']
      .map((full_name, i) => ({ id: `s${i}`, username: full_name.split(' ')[0].toLowerCase(), full_name, role: 'base' as const }))
    const full = (id: string, name: string, staff: number, over: Partial<BaseRow> = {}): BaseRow => ({
      ...baseRowA, id, name, base_questions: [1, 2, 3, 4, 5].map((n) => ({ id: `${id}q${n}`, base_id: id, position: n, question: `Pregunta ${n}`, answer: `Respuesta ${n}` })) as BaseRow['base_questions'],
      base_staff: [{ user_id: `s${staff}` }], ...over,
    })
    const bases: BaseRow[] = [
      full('b1', 'Atrio', 0),
      full('b2', 'Cancha de Fútbol', 1, ready ? {} : { lat: null, lng: null }),
      full('b3', 'Biblioteca', 2, ready ? {} : { base_questions: baseRowA.base_questions }),
      full('b4', 'Capilla', 3, ready ? {} : { location_photo_path: null, base_details: null }),
      full('b5', 'Plazoleta', 4, ready ? {} : { base_staff: [] }),
    ]
    const noSeals = new URLSearchParams(window.location.search).has('sinsellos')
    const keys = noSeals ? [] : ready ? ['horus', 'zeus', 'dragon', 'jaguar', 'loki'] : ['horus', 'zeus', 'dragon']
    const sealBases = bases.map((b, i) => ({ id: b.id, name: b.name, sealKey: keys[i] ?? null }))
    setBaseSeals(sealBases.map((b) => ({ id: b.id, event_id: noSeals ? 'sin' : 'pe', name: b.name, seal_key: b.sealKey })))
    const generic = sealBases.filter((b) => !b.sealKey).length
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <BasesView eventName="Carrera 2710" bases={bases} staff={ready ? staffPeople.slice(0, 5) : staffPeople} people={new Map([['b1', [{ id: 'i1', alias: 'Dani', username: 'daniel', photo_path: null }, { id: 'i2', alias: 'Vane', username: 'vanesa', photo_path: null }]], ['b2', [{ id: 'i3', alias: 'Nico', username: 'nicolás', photo_path: null }]]])} sealed={bases.length - generic} seals={{ eventId: noSeals ? 'sin' : 'pe', bases: sealBases, loaded: noSeals ? 0 : 15 }} notice={<MissingSealsNotice eventId="pe" poolSize={noSeals ? 0 : 15} generic={generic} unused={noSeals ? 0 : 15 - (bases.length - generic)} />} busy={false} error={null} onAdd={async () => false} onChange={noopAsync} />
        </main>
      </div>
    )
  }

  // Grupos (step 3): the summary, the groups as cards and the new one last (?listos = nothing missing)
  if (screen === 'carrera-grupos') {
    const ready = new URLSearchParams(window.location.search).has('listos')
    const people = ['Daniel Rodríguez', 'Vanesa Gómez', 'Nicolás Pérez', 'Laura Martínez', 'Santiago Ruiz', 'Camila Torres', 'Andrés Castro', 'María José Díaz', 'Felipe Herrera', 'Juliana Ríos']
      .map((full_name, i) => ({ id: `u${i}`, username: full_name.split(' ')[0].toLowerCase(), full_name, role: 'runner' as const }))
    const photo = (n: string) => `/prueba/grupos/${n}.svg`
    const teams: TeamRow[] = [
      { id: 't1', name: 'Dioses Griegos', photo_path: photo('cerezas'), sort_order: 0, team_runners: [{ user_id: 'u0', is_gps_tracker: true }, { user_id: 'u1', is_gps_tracker: false }] },
      { id: 't2', name: 'Vikingos', photo_path: photo('fresas'), sort_order: 1, team_runners: [{ user_id: 'u2', is_gps_tracker: true }, { user_id: 'u3', is_gps_tracker: false }] },
      { id: 't3', name: 'Aztecas', photo_path: ready ? photo('fresas') : null, sort_order: 2, team_runners: [{ user_id: 'u4', is_gps_tracker: !ready ? false : true }, { user_id: 'u5', is_gps_tracker: false }] },
      { id: 't4', name: 'Faraones', photo_path: photo('limones'), sort_order: 3, team_runners: ready ? [{ user_id: 'u6', is_gps_tracker: true }] : [] },
      { id: 't5', name: 'Dragones de Jade', photo_path: photo('cerezas'), sort_order: 4, team_runners: [{ user_id: 'u7', is_gps_tracker: true }, { user_id: 'u8', is_gps_tracker: false }] },
    ]
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <GruposView eventName="Carrera 2710" teams={teams} runners={ready ? people.slice(0, 9) : people} people={new Map([['t1', [{ id: 'i1', alias: 'Dani', username: 'daniel', photo_path: null }, { id: 'i2', alias: 'Vane', username: 'vanesa', photo_path: null }]], ['t2', [{ id: 'i3', alias: 'Nico', username: 'nicolás', photo_path: null }]]])} busy={false} error={null} onAdd={async () => false} onChange={noopAsync} />
        </main>
      </div>
    )
  }

  // Temática (step 2): the summary, the subthemes as cards and the subtheme of each group of careers (?completa = nothing missing)
  if (screen === 'carrera-tematica') {
    const full = new URLSearchParams(window.location.search).has('completa')
    const subs = [
      { key: 'nordica', name: 'Nórdica', myth: 'Runas, cuervos y el martillo del trueno', ink: 1, ornament: 'runes' as const, sort_order: 1 },
      { key: 'griega', name: 'Griega', myth: 'El Olimpo, sus dioses y sus héroes', ink: 2, ornament: 'meander' as const, sort_order: 2 },
      { key: 'mexicana', name: 'Mexicana', myth: 'El jaguar, el águila y el Mictlán', ink: 3, ornament: 'steps' as const, sort_order: 3 },
      { key: 'china', name: 'China', myth: 'El dragón, la perla y el Rey Mono', ink: 4, ornament: 'clouds' as const, sort_order: 4 },
      { key: 'egipcia', name: 'Egipcia', myth: 'El ojo de Horus y el escarabajo del sol', ink: 5, ornament: 'lotus' as const, sort_order: 5 },
    ]
    const groups = [{ id: 'g1', name: 'Sistemas' }, { id: 'g2', name: 'Mecatrónica, Redes y Electrónica' }, { id: 'g3', name: 'Industrial' }, { id: 'g4', name: 'Bioingeniería y Mecánica' }, { id: 'g5', name: 'Civil' }]
    const map: Record<string, string> = full ? { g1: 'nordica', g2: 'griega', g3: 'mexicana', g4: 'china', g5: 'egipcia' } : { g1: 'nordica', g2: 'griega', g3: 'griega', g4: 'china' }
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <TematicaView eventId="a" theme={{ key: 'mitologias', name: 'Mitologías' }} subs={subs} groups={groups} map={map} busy={false} error={null} onRename={noop} onAdd={async () => true} onSave={async () => null} onRemove={async () => null} onAssign={noop} />
        </main>
      </div>
    )
  }

  // Configuración (step 1): the general time and the loader (the time of each leg is in Cruces)
  if (screen === 'carrera-config') {
    const events: EventRow[] = [{ id: 'a', name: 'Carrera 2710', code: '2710', is_test: false, phase: 'disabled', is_active: false, started_at: null, max_travel_minutes: 10 }]
    const ctx = { events, event: events[0], mode: 'live' as const, running: false, setMode: noop, selectEvent: noop, reload: noopAsync }
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'disabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminContext.Provider value={ctx}>
            <PageTitle step={1}>Configuración</PageTitle>
            <ConfigHero name="Carrera 2710" minutes={10} />
            <section className="config-section">
              <header className="config-section-head"><span className="config-section-icon" aria-hidden="true"><Clock size={20} /></span><h2>Alertas de demora</h2></header>
              <TravelSetting eventId="a" minutes={10} onSaved={noopAsync} />
            </section>
            <section className="config-section">
              <header className="config-section-head"><span className="config-section-icon" aria-hidden="true"><Upload size={20} /></span><h2>Cargar desde un archivo</h2></header>
              <BulkImport />
            </section>
          </AdminContext.Provider>
        </main>
      </div>
    )
  }

  // Resumen y control of a carrera being prepared: what is missing at hand, then the eight steps (?listo = nothing missing, ?habilitada)
  if (screen === 'carrera-resumen') {
    const q = new URLSearchParams(window.location.search)
    const done = q.has('listo')
    const phase = q.has('habilitada') ? 'enabled' : 'disabled'
    const counts = done
      ? { teams: 8, bases: 12, users: 30, matches: 40, warnings: [], theme: { name: 'Mitologías', subthemes: 5 }, sealed: 12, coordinator: true, committees: 6, inductors: 41 }
      : { teams: 8, bases: 12, users: 26, matches: 0, warnings: ['El grupo "Samuráis" no tiene corredor designado para el GPS.', 'La base "Cancha de Fútbol" no tiene ubicación en el mapa.', 'La base "Atrio" no tiene inductores asignados.'], theme: { name: 'Mitologías', subthemes: 5 }, sealed: 10, coordinator: false, committees: 6, inductors: 41 }
    const problems = done ? [] : ['El grupo "Samuráis" no tiene foto.', 'El grupo "Vikingos" no tiene ningún corredor (usuario) asignado.', 'La base "Atrio" tiene 3 de 5 preguntas con su respuesta (mínimo).', 'La base "Biblioteca" no tiene la información que se da.']
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'e1', name: 'Carrera 2710', code: '2710', phase }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <CarreraTicket name="Carrera 2710" code="2710" isTest={false} phase={phase} line={`Preparación · ${counts.teams} grupos · ${counts.bases} bases`} />
          <PrepBoard eventId="e1" counts={counts} problems={problems} phase={phase} />
          <PhaseControl event={{ id: 'e1', name: 'Carrera 2710', is_active: phase !== 'disabled', phase, started_at: null, code: '2710', is_test: false, max_travel_minutes: 10 }} canEnable={problems.length === 0} onChanged={noopAsync} />
          <PrepSteps eventId="e1" counts={counts} problems={problems} />
        </main>
      </div>
    )
  }

  // the coordinator's control in each of the four states
  if (screen === 'admin-estado') {
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'e1', name: 'Carrera 2710', code: '2710', phase: 'enabled' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          {(['disabled', 'enabled', 'started', 'finished', 'archived'] as const).map((phase) => (
            <PhaseControl key={phase} event={{ id: 'e1', name: 'Carrera 2710', is_active: phase !== 'disabled', phase, started_at: null, code: '2710', is_test: false, max_travel_minutes: 10 }} onChanged={noopAsync} />
          ))}
        </main>
      </div>
    )
  }

  // Carrera Habilitada: the base sees its screen with the buttons off, and can open the tutorial
  if (screen === 'base-habilitada') return <HabilitadaPreview user={inspector} />

  // ronda (jugando) / base-llegada (esperando a los grupos) / base-fin (ventanilla cerrada) / base-info (Mi base)
  if (screen === 'base' || screen === 'base-llegada' || screen === 'base-fin' || screen === 'base-info') {
    const onRound = screen !== 'base-info'
    return (
      <AppShell title={onRound ? 'Mi base' : 'Mi base'} showTitle={onRound} user={inspector} alerts>
       <div className="base-view" style={baseInk}>
        <div className="tab-view fwd">
        {screen === 'base-info' ? (
          <>
            <BaseSealCard id="x1" name="Atrio" />
            <BaseGuide
              info="Aquí se explica la historia de la Universidad."
              questions={[{ position: 1, question: '¿En qué año se fundó la Javeriana?', answer: 'En 1623.' }, { position: 2, question: '¿Quién es el patrono de la Universidad?', answer: 'San Francisco Javier.' }, { position: 3, question: '¿Cuántas facultades hay?', answer: 'Depende del año: revisa la lista oficial.' }, { position: 4, question: '¿Cómo se llama el lema de la Universidad?', answer: 'Veritas et Vita.' }, { position: 5, question: '¿Dónde queda la Biblioteca?', answer: 'En el edificio Alfonso Borrero.' }]}
            />
            <BaseWhere base={{ id: 'x1', name: 'Atrio', location_photo_path: '/campus-800.jpg', lat: 4.6286, lng: -74.0647 }} onChanged={noopAsync} />
          </>
        ) : (
          <>
            <BaseTicket name="Atrio" photoPath="/campus-800.jpg" sealed={screen === 'base-fin' ? 5 : 1} />
            {screen === 'base' && <MatchCard match={baseMatchPlaying} teams={teams} onSent={noopAsync} eventId="e1" base={previewBase} codes={baseCodes} rest={new URLSearchParams(window.location.search).has('descanso')} />}
            {screen === 'base-llegada' && <MatchCard match={baseMatchPending} teams={teams} onSent={noopAsync} eventId="e1" base={previewBase} codes={baseCodes} legs={previewLegs} baseNames={previewBaseNames} />}
            {screen === 'base' && <NextRound match={baseMatchPending} teams={teams} />}
            {screen === 'base-fin' && <ClosedDesk name="Atrio" sealed={5} />}
          </>
        )}
        </div>
        <BottomNav tabs={baseTabs} active={onRound ? 'ronda' : 'base'} transition={false} onChange={noop} />
       </div>
      </AppShell>
    )
  }

  if (screen === 'admin-pasaportes') {
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'e1', name: 'Carrera 2710', code: '2710', phase: 'started' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <header className="page-head">
            <div>
              <p className="eyebrow">Passport Verification</p>
              <h1>Pasaportes</h1>
            </div>
          </header>
          <PassportMatrix teams={towerTeams} matches={towerMatches} baseName={towerBases} codes={towerCodes} />
        </main>
      </div>
    )
  }

  if (screen === 'insignias-lista') {
    const groups = [{ id: 'g1', name: 'Tronicas', sort_order: 1 }, { id: 'g2', name: 'Sistemas', sort_order: 2 }, { id: 'g3', name: 'Industrial', sort_order: 3 }, { id: 'g4', name: 'Biomec', sort_order: 4 }, { id: 'g5', name: 'Civil', sort_order: 5 }, ...(new URLSearchParams(window.location.search).has('imagenes') ? [{ id: 'g6', name: 'Arquitectura', sort_order: 6 }] : [])]
    const careers = [['Electrónica', 'g1'], ['Mecatrónica', 'g1'], ['Redes', 'g1'], ['Sistemas', 'g2'], ['Industrial', 'g3'], ['Bioingeniería', 'g4'], ['Mecánica', 'g4'], ['Civil', 'g5']].map(([name, group_id]) => ({ name, group_id }))
    const pictures = new URLSearchParams(window.location.search).has('imagenes') // ?imagenes=1: some of them with the picture the coordinator uploaded (a path that ships with the app stands in)
    const badges = [{ id: 'b0', key: 'general', name: 'General', group_id: null, image_path: pictures ? '/comites/caos.svg' : null, sort_order: 0 }, ...groups.map((g) => ({ id: `b-${g.id}`, key: g.name.toLowerCase(), name: g.name, group_id: g.id, image_path: pictures && ['g1', 'g4'].includes(g.id) ? '/comites/meraki.svg' : null, sort_order: g.sort_order }))]
    return (
      <div className="admin tower">
        <AdminNav event={null} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <InsigniasView items={badgeItems(groups, careers, badges)} />
        </main>
      </div>
    )
  }

  if (screen === 'logos-comites') {
    // the template of a logo made from one picture, with a sample drawing (white ink on transparent) and names of different lengths
    const art = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="white"><path d="M50 8 L61 38 L93 40 L68 60 L77 92 L50 74 L23 92 L32 60 L7 40 L39 38 Z"/><circle cx="50" cy="50" r="9" fill="black"/></g></svg>')}`
    const rows: { name: string; ink: 'gold' | string }[] = [{ name: 'Taller', ink: hexOfColour('var(--ink-3)') ?? 'gold' }, { name: 'Bienvenida', ink: hexOfColour('var(--committee-bienvenida)') ?? 'gold' }, { name: 'Comité de convivencia y bienestar', ink: hexOfColour('var(--committee-conzumo)') ?? 'gold' }]
    return (
      <div style={{ display: 'grid', gap: 16, padding: 16, background: 'gray' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {/* a renamed committee: the logo file without its name, the name of the committee written over it */}
          {([['negro', true], ['negro', false], ['blanco', false]] as const).map(([surface, gold], j) => (
            <span key={j} role="img" aria-label={`Chalecomite ${surface}`} dangerouslySetInnerHTML={{ __html: committeeLogoSvg({ baked: bakedLogoUrl('bienvenida', gold, surface), name: 'Chalecomite', ink: gold ? 'gold' : (hexOfColour('var(--committee-bienvenida)') ?? 'gold'), surface, uid: `rn${j}` }, 220) }} />
          ))}
        </div>
        {rows.map((r, i) => (
          <div key={r.name} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {(['negro', 'negro', 'blanco'] as const).map((surface, j) => (
              <span key={j} role="img" aria-label={`${r.name} ${surface}`} dangerouslySetInnerHTML={{ __html: committeeLogoSvg({ art, name: r.name, ink: j === 0 ? 'gold' : r.ink, surface, uid: `lc${i}${j}` }, 220) }} />
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (screen === 'generaciones-lista') {
    const rows = [...GENERATIONS.map((g, i) => ({ key: g.key, name: g.name, term: g.term, sort_order: i, kind: g.kind, ink: g.ink, source_file: null, shape: null, color: null, image_path: null })), { key: 'mariposas', name: 'Mariposas', term: null, sort_order: 99, kind: null, ink: 1, source_file: null, shape: 'shield' as const, color: hexOfColour('var(--ink-4)'), image_path: null }]
    const names = ['Dani', 'Vale', 'Santi', 'Cami', 'Luchito', 'Anita', 'Pipe', 'Sofi', 'Nico', 'Juanda', 'Mafe', 'Tomás', 'Gabo', 'Diana']
    const members = Object.fromEntries(rows.slice(0, 4).map((r, i) => [r.key, names.slice(0, 14 - i * 4).map((name) => ({ id: `${r.key}-${name}`, name }))]))
    return (
      <div className="admin tower">
        <AdminNav event={null} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <GeneracionesView rows={rows} members={members} busy={false} error={null} missing={false} onAdd={noop} onSave={noop} onRemove={noop} />
        </main>
      </div>
    )
  }

  if (screen === 'comites-lista') {
    const off = COMMITTEES[COMMITTEES.length - 1]
    const p = (name: string) => ({ id: `p-${name}`, name })
    return (
      <div className="admin tower">
        <AdminNav event={null} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <ComitesView
            committees={COMMITTEES.map((c) => (c.key === off.key ? { ...c, active: false } : c))}
            people={{ clausura: 14, meraki: 9, conzumo: 11, carrera: 8, caos: 12 }}
            history={{ clausura: [{ termId: 't3', term: '2710', theme: 'Mitologías', eventId: 'e3', coordis: [p('Vale'), p('Santi')], members: ['Cami', 'Luchito', 'Anita la del Mercado', 'Dani', 'Pipe', 'Sofi', 'Nico', 'Juan David Sarmiento', 'Mafe', 'Tomás'].map(p) }, { termId: 't2', term: '2630', theme: 'Mitologías', eventId: 'e2', coordis: [p('Sofi')], members: ['Dani', 'Gabo'].map(p) }], meraki: [{ termId: 't3', term: '2710', theme: 'Mitologías', eventId: 'e3', coordis: [p('Diana')], members: ['Camilo'].map(p) }] }}
            busy={false}
            error={null}
            onAdd={noop}
            onSave={noop}
            onToggle={noop}
            onDelete={noop}
          />
        </main>
      </div>
    )
  }

  if (screen === 'programas') {
    const query = new URLSearchParams(window.location.search)
    const groups = [{ id: 'g1', name: 'Tronicas', sort_order: 1 }, { id: 'g2', name: 'Sisthermosos', sort_order: 2 }, { id: 'g3', name: 'Industrial', sort_order: 3 }, { id: 'g4', name: 'Biomec', sort_order: 4 }, { id: 'g5', name: 'Chillvil', sort_order: 5 }, { id: 'g6', name: 'Arquitectura', sort_order: 6 }]
    const careers = [['Electrónica', 'g1'], ['Mecatrónica', 'g1'], ['Redes', 'g1'], ['Sistemas', 'g2'], ['Industrial', 'g3'], ['Bioingeniería', 'g4'], ['Mecánica', 'g4'], ['Civil', 'g5']].map(([name, group_id], i) => ({ id: `c${i}`, name, group_id }))
    return (
      <div className="admin tower">
        <AdminNav event={null} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <ProgramasView
            groups={groups}
            careers={careers}
            themes={[{ key: 'mitologias', name: 'Mitologías', usedBy: 'Carrera 2710', seal: { id: 's', event_id: 'e1', kind: 'theme', ref: 'c2710', shape: 'shield', color: 'var(--ink-4)', image_path: null } }, { key: 'harry', name: 'Casas de Harry Potter', usedBy: null, seal: null }, { key: 'zodiaco', name: 'Zodiaco', usedBy: null, seal: null }]}
            badges={[{ key: 'tronicas', group_id: 'g1', image_path: null, active: true }, { key: 'sistemas', group_id: 'g2', image_path: null, active: true }, { key: 'industrial', group_id: 'g3', image_path: null, active: true }, { key: 'biomec', group_id: 'g4', image_path: null, active: true }, { key: 'civil', group_id: 'g5', image_path: null, active: true }]}
            busy={false}
            error={null}
            tab={query.get('vista') === 'tematicas' ? 'themes' : 'careers'}
            onTab={noop}
            onAddGroup={noop}
            onSaveGroup={noop}
            onRemoveGroup={noop}
            onAddCareer={noop}
            onRenameCareer={noop}
            onMoveCareer={noop}
            onRemoveCareer={noop}
            onAddTheme={noop}
            onRenameTheme={noop}
            onRemoveTheme={noop}
          />
        </main>
      </div>
    )
  }

  if (screen === 'admin' || screen === 'admin-carrera' || screen === 'admin-forms') {
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'e1', name: 'Carrera 2710', code: '2710', phase: 'started' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          {screen === 'admin' || screen === 'admin-carrera' ? (
            screen === 'admin' ? (
              <>
                <CarreraTicket name="Carrera 2027-1" code="2710" isTest={false} phase="started" line="Ronda 2 de 2 · 5 vuelos" onExport={() => {}} />
                <div className="kpi-strip"><div className="kpis">
                  <Kpi tone="accent" label="Ronda en curso" value="2/2" sub="0 de 2 cruces terminados" />
                  <Kpi label="En ruta" value={1} sub="vuelo hacia su destino" />
                  <Kpi label="En puerta" value={2} sub="la base confirmó su llegada" />
                  <Kpi label="Aterrizados" value="1/5" sub="con todos sus sellos" />
                  <Kpi tone="hot" label="Demoras" value={1} sub="vuelo tarde al traslado" />
                  <Kpi label="Radar" value="3/5" sub="vuelos con GPS" to="#" />
                </div></div>
                <FlightBoard teams={towerTeams} matches={towerMatches} baseName={towerBases} codes={towerCodes} lateIds={new Set(['t1'])} />
                <div className="live-grid">
                  <div>
                    <section className="card">
                      <div className="match-head">
                        <div>
                          <h2>Puertas · Ronda 2</h2>
                        </div>
                        <span className="chip">0 de 2 terminados</span>
                      </div>
                      <ul className="list gates">
                        {towerMatches.filter((m) => m.round_number === 2).map((m) => (
                          <li key={m.id} className="mrow">
                            <span className="mbase"><b className="mono gate-code">{airportCode(towerBases.get(m.base_id) ?? '')}</b><strong>{towerBases.get(m.base_id)}</strong></span>
                            <span className="mteams">{towerNames.get(m.team_a)} <span className="muted mono">{towerCodes.get(m.team_a)}</span> <span className="muted">vs</span> {towerNames.get(m.team_b)} <span className="muted mono">{towerCodes.get(m.team_b)}</span></span>
                            <span className="mmeta"><span className={`badge ${m.status === 'in_progress' ? 'ok live' : ''}`}>{m.status === 'in_progress' ? 'En juego' : 'Pendiente'}</span></span>
                            <span className="mscore num">{m.status === 'in_progress' ? '1–0' : '–'}</span>
                            <span className="mact"><button className="ghost icon-btn" aria-label="Avisar a los grupos" title="Avisar a los dos grupos"><BellRing size={18} /></button><button className="ghost icon-btn" aria-label="Avisar a la base" title="Avisar a la base"><Flag size={18} /></button></span>
                            <span className="mdetail">{m.match_scores?.length ?? 0}/3 etapas{m.arrived_at ? ' · en puerta desde las 3:38 p. m.' : ''}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                  <div>
                    <section className="card delay-list">
                      <h2>Demoras en el traslado</h2>
                      <ul className="list">
                        <li>
                          <span className="grow">
                            <strong>Ronda 2 · Cancha de Fútbol</strong>
                            <span className="match-names">Dioses Nórdicos: <span className="late">12 min</span> (máx. 10)<small className="muted"> · a 180 m de la base</small></span>
                          </span>
                          <button className="ghost"><BellRing size={17} aria-hidden="true" /> Avisar</button>
                        </li>
                      </ul>
                    </section>
                    <OpsLog events={towerOps} />
                    <section className="card">
                      <h2>Top equipos</h2>
                      <Ranking rows={standings.slice(0, 3)} />
                      <div className="row"><a className="btn-like" href="#">Ranking y puntajes <ChevronRight size={16} aria-hidden="true" /></a></div>
                    </section>
                  </div>
                </div>
              </>
            ) : (
              <>
                <header className="page-head">
                  <div>
                    <p className="eyebrow">Preparación</p>
                    <h1>Carrera</h1>
                  </div>
                  <p className="head-meta">Estado y activación, carga desde un archivo, tiempos de traslado y nuevas ediciones.</p>
                </header>
                <div className="live-grid">
                  <div>
                <section className="card">
                  <h2>Carrera 2027-1</h2>
                  <p>
                    Estado: <span className="badge ok live">Activa</span>
                  </p>
                  <p className="muted">4 grupos · 2 bases</p>
                  <div className="fail-box">
                    <strong>Pendientes de la carrera activa:</strong>
                    <ul>
                      <li>El grupo "Samuráis" no tiene ningún corredor (usuario) asignado.</li>
                      <li>La base "Atrio" tiene 2 de 3 preguntas.</li>
                    </ul>
                  </div>
                  <div className="warn">
                    <strong>Recomendado revisar (no bloquea):</strong>
                    <ul>
                      <li>La base "Cancha" no tiene ubicación en el mapa.</li>
                    </ul>
                  </div>
                  <div className="row">
                    <button className="ghost">Desactivar Carrera</button>
                  </div>
                </section>
                <section className="card">
                  <h2>Cargar la carrera desde un archivo</h2>
                  <p className="muted">Crea la carrera, los grupos, las bases, los usuarios y los cruces de una vez con una plantilla.</p>
                  <div className="row"><a className="btn-like" href="#">Plantilla Word</a><a className="btn-like" href="#">Plantilla Excel</a><a className="btn-like" href="#">Carrera de prueba</a></div>
                </section>
                  </div>
                  <div>
                <h2 className="section-title">Alertas de demora</h2>
                <section className="card">
                  <h2>Tiempo general de traslado</h2>
                  <p className="muted">Si un grupo pasa más de este tiempo entre que termina una base y llega a la siguiente, suena una alerta a sus corredores.</p>
                  <div className="row"><label className="inline-field grow">Tiempo máximo general (minutos)<input defaultValue="10" /></label><button>Guardar</button></div>
                </section>
                <section className="card">
                  <h2>Nueva edición de la carrera</h2>
                  <label>Nombre (por ejemplo "Carrera 2027-2")<input defaultValue="" /></label>
                  <div className="row"><button>Crear Carrera</button></div>
                </section>
                <section className="card danger-zone">
                  <h2>Eliminar esta carrera</h2>
                  <p className="muted">Borra "Carrera 2027-1" con TODO lo suyo: grupos, bases, cruces, puntajes, registro de cambios, avisos, ubicaciones, tiempos, fotos y sus usuarios (corredores e inductores). No se puede deshacer.</p>
                  <label>Para confirmar, escribe el nombre de la carrera<input placeholder="Carrera 2027-1" /></label>
                  <div className="row"><button className="ghost danger" disabled>Eliminar Carrera</button></div>
                </section>
                  </div>
                </div>
                <h2 className="section-title">Rondas</h2>
                <RoundPager round={2} total={3} matches={2} finished={1} onChange={noop} showAll={false} onToggleAll={noop} />
                <div className="round-grid">
                  <RoundCard
                    round={1}
                    matches={adminMatches}
                    teams={standings.map((r) => ({ id: r.team_id, name: r.name }))}
                    teamName={new Map(standings.map((r) => [r.team_id, r.name]))}
                    baseName={new Map([['x1', 'Atrio'], ['x2', 'Cancha de Fútbol']])}
                    busy={false}
                  />
                </div>
                <header className="seal-event-head"><h2>Los grupos</h2><span className="badge">1</span></header>
                <ul className="team-grid">
                  <TeamCard team={teamRow} runners={profiles} free={profiles.slice(2)} onChange={noopAsync} />
                </ul>
                <header className="seal-event-head"><h2>Las bases</h2><span className="badge">3</span></header>
                <ul className="base-grid">
                  <BaseCard base={baseRowA} staff={profiles} taken={new Set()} onChange={noopAsync} />
                  <BaseCard base={{ ...baseRowA, id: 'bb', name: 'Cancha de Fútbol', location_photo_path: null, lat: null, lng: null, base_details: null, base_questions: [], base_staff: [] }} staff={profiles} taken={new Set()} onChange={noopAsync} />
                  <BaseCard base={{ ...baseRowA, id: 'bc', name: 'Biblioteca' }} staff={profiles} taken={new Set()} onChange={noopAsync} />
                </ul>
              </>
            )
          ) : (
            <>
              <SampleUsuarios ready={false} />
              <section className="card">
                <h2>Cargar desde un archivo</h2>
                <p className="muted">Crea muchos usuarios de una vez con una plantilla de Word, Excel o CSV.</p>
                <div className="row"><a className="btn-like" href="#">Plantilla Word</a><a className="btn-like" href="#">Plantilla Excel</a></div>
                <p><strong>5</strong> filas leídas: <span className="ok-text">4 correctas</span>, <span className="error">1 con errores</span>.</p>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>#</th><th>Nombre</th><th>Rol</th><th>Grupo o base</th><th>Usuario</th><th>Estado</th></tr></thead>
                    <tbody>
                      <tr><td>2</td><td>Daniel Rodríguez</td><td>Corredor</td><td>Dioses Griegos · GPS</td><td className="mono">daniel.rodriguez</td><td><span className="badge ok">Correcta</span></td></tr>
                      <tr className="bad"><td>3</td><td>Vanesa Gómez</td><td>—</td><td>Dioses Griegos</td><td className="mono">vanesa.gomez</td><td>Rol no válido ("Capitán"). Usa "Corredor" o "Base".</td></tr>
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="card">
                <h2>Fotos</h2>
                <div className="row">
                  <Crest name="Dioses Griegos" size="xl" /> <Crest name="Samuráis" size="lg" /> <Crest name="Vikingos" /> <Crest name="Aztecas" size="sm" />
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    )
  }

  // Closing panel of a Terminada carrera (?listo=1: everything finished, no ties)
  if (screen === 'cierre') {
    const ready = new URLSearchParams(window.location.search).get('listo') === '1'
    const names = ['Dioses Griegos', 'Vikingos', 'Aztecas', 'Faraones', 'Dragones de Jade', 'Samuráis']
    const teams = names.map((name, i) => ({ id: `t${i}`, name }))
    const bases = new Map([['b0', 'Atrio'], ['b1', 'Biblioteca'], ['b2', 'Capilla']])
    const sc = (item: 'barra' | 'pregunta' | 'minijuego', winner: string | null, voided = false) => ({ item, winner_team_id: winner, voided })
    const won = (a: string, b: string, aWins: number): ReturnType<typeof sc>[] => (['minijuego', 'pregunta', 'barra'] as const).map((item, i) => sc(item, i < aWins ? a : b))
    const matches: ClosureMatch[] = [
      { id: 'm0', round_number: 1, base_id: 'b0', team_a: 't0', team_b: 't1', status: 'finished', match_scores: won('t0', 't1', 3) },
      { id: 'm1', round_number: 1, base_id: 'b1', team_a: 't2', team_b: 't3', status: 'finished', match_scores: won('t2', 't3', 2) },
      { id: 'm2', round_number: 1, base_id: 'b2', team_a: 't4', team_b: 't5', status: 'finished', match_scores: [sc('minijuego', 't4'), sc('pregunta', 't5'), sc('barra', null, ready ? false : true)].map((x, i) => (ready && i === 2 ? sc('barra', 't4') : x)) },
      { id: 'm3', round_number: 2, base_id: 'b0', team_a: 't0', team_b: 't2', status: ready ? 'finished' : 'in_progress', match_scores: ready ? won('t0', 't2', 2) : [sc('minijuego', 't2')] },
      { id: 'm4', round_number: 2, base_id: 'b1', team_a: 't1', team_b: 't4', status: ready ? 'finished' : 'pending', match_scores: ready ? won('t1', 't4', 1) : [] },
    ]
    const report = closureReport({ matches, teams, baseName: bases, restRounds: [], corrections: ready ? 0 : 3 })
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'finished' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <ClosurePanel eventId="a" eventName="Carrera 2710" report={report} onExport={noop} />
        </main>
      </div>
    )
  }

  // Strip of the coordinator: bases that have not confirmed an arrival
  if (screen === 'sin-confirmar') {
    const bases = new Map([['b0', 'Atrio'], ['b1', 'Biblioteca'], ['b2', 'Capilla']])
    const teams = new Map([['t0', 'Dioses Griegos'], ['t1', 'Vikingos'], ['t2', 'Aztecas'], ['t3', 'Faraones']])
    const items: UnconfirmedBase[] = [
      { matchId: 'm1', baseId: 'b1', round: 4, overMin: 5, teams: [{ matchId: 'm1', teamId: 't0', elapsedMin: 15, overMin: 5, maxMin: 10 }, { matchId: 'm1', teamId: 't1', elapsedMin: 14, overMin: 4, maxMin: 10 }] },
      { matchId: 'm2', baseId: 'b2', round: 4, overMin: 3, teams: [{ matchId: 'm2', teamId: 't3', elapsedMin: 13, overMin: 3, maxMin: 10 }] },
    ]
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'started' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <AdminTopbar user={user} onSignOut={noop} />
          <UnconfirmedView items={items} baseName={(id) => bases.get(id) ?? ''} teamName={(id) => teams.get(id) ?? ''} onNotify={noop} radarHref="#" notified={new Set(['m2'])} />
        </main>
      </div>
    )
  }

  // Notice centre of the coordinator (?tab=enviados opens the sent ones, ?kind=base the form for one base)
  if (screen === 'avisos') {
    const q = new URLSearchParams(window.location.search)
    const now = Date.now()
    const ago = (m: number) => new Date(now - m * 60000).toISOString()
    const bases = ['Atrio', 'Cancha de Fútbol', 'Biblioteca', 'Capilla', 'Coliseo', 'Cafetería Central'].map((name, i) => ({ id: `b${i}`, name }))
    const teams = ['Dioses Griegos', 'Vikingos', 'Aztecas', 'Faraones', 'Dragones de Jade', 'Samuráis', 'Mayas', 'Incas'].map((name, i) => ({ id: `t${i}`, name }))
    const names = { bases: new Map(bases.map((b) => [b.id, b.name])), teams: new Map(teams.map((t) => [t.id, t.name])), matchBase: new Map([['m1', 'b2']]) }
    const notices: NoticeRow[] = [
      { id: 'n1', match_id: null, message: 'Receso de 5 minutos: no empiecen cruces nuevos.', created_at: ago(2), created_by: 'me', target: 'base', audience: 'all_bases', recipients: 6 },
      { id: 'n2', match_id: null, message: 'No vemos su ubicación: abran la app y activen el GPS.', created_at: ago(9), created_by: 'me', target: 'groups', team_id: 't4', audience: 'team', recipients: 2 },
      { id: 'n3', match_id: 'm1', message: 'Llevan más tiempo del permitido: apúrense a su base.', created_at: ago(14), created_by: 'me', target: 'groups', audience: 'match', recipients: 4 },
      { id: 'n4', match_id: null, message: 'Reanudamos: reciban a los grupos.', created_at: ago(31), created_by: 'me', target: 'base', audience: 'all_bases', recipients: 6 },
    ]
    const acks = new Map([['n1', 3], ['n2', 2], ['n3', 1], ['n4', 6]])
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'started' }} user={user} onSignOut={noop} />
        <main className="admin-main"><p className="muted">Pantalla de En carrera</p></main>
        <NoticePanel bases={bases} teams={teams} notices={notices} acks={acks} names={names} now={now} onSend={noopAsync as never} onClose={noop} startTab={q.get('tab') === 'enviados' ? 'enviados' : 'nuevo'} />
      </div>
    )
  }

  // Radar (En carrera) with 22 groups and 11 bases at once, like a real carrera (?base=3 or ?grupo=5 opens with that one in focus, ?filtro=demora)
  if (screen === 'radar') {
    const q = new URLSearchParams(window.location.search)
    const now = Date.now()
    const names = ['Dioses Griegos', 'Vikingos', 'Aztecas', 'Faraones', 'Dragones de Jade', 'Samuráis', 'Mayas', 'Incas', 'Espartanos', 'Celtas', 'Romanos', 'Fenicios', 'Persas', 'Muiscas', 'Olmecas', 'Sumerios', 'Mongoles', 'Troyanos', 'Hunos', 'Zulúes', 'Maoríes', 'Tuareg']
    const places = ['Atrio', 'Cancha de Fútbol', 'Biblioteca', 'Capilla', 'Coliseo', 'Cafetería Central', 'Plazoleta Barón', 'Edificio de Artes', 'Jardín Botánico', 'Parqueadero Norte', 'Fuente']
    const teams = names.map((name, i) => ({ id: `t${i}`, name, photo_path: null }))
    const bases = places.map((name, i) => {
      const a = (i / places.length) * Math.PI * 2
      return { id: `b${i}`, name, lng: CAMPUS_CENTER[0] + 0.0026 * Math.cos(a), lat: CAMPUS_CENTER[1] + 0.0032 * Math.sin(a) }
    })
    const slots = ringSchedule(bases.map((x, i) => ({ baseId: x.id, clockwise: `t${i * 2}`, counter: `t${i * 2 + 1}` })), 3)
    const matches: TimedMatch[] = slots.map((m, i) => ({
      ...m,
      id: `m${i}`,
      status: m.round_number === 1 ? 'finished' : 'pending',
      arrived_at: m.round_number === 2 && i % 3 === 0 ? new Date(now - 60000).toISOString() : null,
      finished_at: m.round_number === 1 ? new Date(now - (i % 5 === 0 ? 14 : 6) * 60000).toISOString() : null,
    }))
    const baseOf = new Map(bases.map((b) => [b.id, b]))
    const locations = new Map<string, { lat: number; lng: number; updated_at: string }>()
    teams.forEach((t, i) => {
      if (i % 7 === 3) return // no signal at all
      const to = matches.find((m) => m.round_number === 2 && (m.team_a === t.id || m.team_b === t.id))
      const from = matches.find((m) => m.round_number === 1 && (m.team_a === t.id || m.team_b === t.id))
      const a = from ? baseOf.get(from.base_id) : undefined
      const b = to ? baseOf.get(to.base_id) : undefined
      if (!a || !b) return
      const at = to?.arrived_at ? 1 : 0.15 + ((i * 37) % 70) / 100
      locations.set(t.id, { lng: a.lng + (b.lng - a.lng) * at + (i % 2 ? 0.00004 : -0.00004), lat: a.lat + (b.lat - a.lat) * at, updated_at: new Date(now - (i % 9 === 4 ? 300000 : 12000 + i * 1500)).toISOString() })
    })
    const late = lateTeams(matches, 10, now)
    const focus = q.get('base') ? { kind: 'base' as const, id: `b${q.get('base')}` } : q.get('grupo') ? { kind: 'team' as const, id: `t${q.get('grupo')}` } : null
    return (
      <div className="admin tower">
        <AdminNav event={{ id: 'a', name: 'Carrera 2710', code: '2710', phase: 'started' }} user={user} onSignOut={noop} />
        <main className="admin-main">
          <RadarScreen eventName="Carrera 2710" teams={teams} bases={bases} matches={matches} locations={locations} late={late} now={now} onAlert={noop} startFocus={focus} startFilter={(q.get('filtro') as RadarFilter | null) ?? 'todos'} startView={q.get('vista') === 'mapa' ? 'mapa' : 'circulo'} startFull={q.get('pantalla') === '1'} />
        </main>
      </div>
    )
  }

  if (screen === 'map') {
    const c: [number, number] = [-74.0647, 4.6286]
    return (
      <AppShell title="Ubicación" user={user}>
        <section className="card map-card">
          <LazyMap
            height="420px"
            interactive={false}
            markers={[
              { id: 'b1', lng: c[0] + 0.0006, lat: c[1] + 0.0004, label: 'Atrio', kind: 'base' },
              { id: 'b2', lng: c[0] - 0.0007, lat: c[1] - 0.0003, label: 'Cancha de Fútbol', kind: 'base' },
              { id: 'b3', lng: c[0] - 0.0001, lat: c[1] - 0.0002, label: 'Biblioteca Alfonso Borrero', kind: 'base' },
              { id: 'me', lng: c[0] - 0.0002, lat: c[1] - 0.0001, label: 'Tu grupo', kind: 'me' },
            ]}
          />
        </section>
        <section className="card">
          <h2>Ubicación del grupo</h2>
          <p className="muted">Eres el usuario designado para el GPS del grupo: tu ubicación se comparte con el coordi. Deja la app abierta con la pantalla encendida mientras caminan.</p>
          <button className="btn-block"><LocateFixed size={20} aria-hidden="true" /> Compartir mi ubicación</button>
        </section>
        <BottomNav tabs={runnerTabs} active="ubicacion" onChange={noop} />
      </AppShell>
    )
  }

  return <p className="page">Pantallas: dialogs, base-resultados, logos, sin-carrera, sin-carrera-base, map, runner, runner-ruta, runner-alertas, runner-top, runner-fin, base, base-llegada, base-fin, base-demora, base-info, carga-fallida, admin, admin-carrera, admin-forms, inductores, pasaporte-corredor, pasaporte-base, pasaporte-coordi (?cultura=griega|mexicana|china|egipcia, ?portada)</p>
}

function SellosPreview({ user }: { user: Parameters<typeof AdminNav>[0]['user'] }) {
  const q = new URLSearchParams(window.location.search)
  const [kind, setKind] = useState<SealSection>((q.get('kind') as SealSection) || 'generation')
  const [eventId, setEventId] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(q.get('open'))
  const events = [
    { id: 'e3', name: 'Carrera 2710', code: '2710', is_test: false, term_id: 't3', coordinator_id: null, phase: 'enabled' },
    { id: 'e2', name: 'Carrera 2630', code: '2630', is_test: false, term_id: 't2', coordinator_id: null, phase: 'archived' },
    { id: 'e1', name: 'Carrera de prueba', code: null, is_test: true, term_id: null, coordinator_id: null, phase: 'enabled' },
  ]
  const seal = (event_id: string, kind: EventSeal['kind'], ref: string, shape: EventSeal['shape'], color: string): EventSeal => ({ id: `${event_id}-${ref}`, event_id, kind, ref, shape, color, image_path: null })
  const blocks: SealBlock[] = events.map((event, n) => ({
    event,
    elements: [
      { kind: 'theme' as const, ref: `mitologias${n}`, name: 'Mitologías', template: 'mitologias' },
      { kind: 'subtheme' as const, ref: 'nordica', name: 'Nórdica', theme: `mitologias${n}` },
      { kind: 'subtheme' as const, ref: 'griega', name: 'Griega', theme: `mitologias${n}` },
      { kind: 'base' as const, ref: `b${n}1`, name: 'Biblioteca', sealKey: 'horus' },
      { kind: 'base' as const, ref: `b${n}2`, name: 'Plaza de los Fundadores', sealKey: 'zeus' },
      { kind: 'base' as const, ref: `b${n}3`, name: 'Cancha', sealKey: null }, // no seal: it prints the generic one
    ].slice(0, n === 2 ? 4 : 6),
    seals: [seal(event.id, 'subtheme', 'nordica', 'shield', 'var(--ink-4)'), seal(event.id, 'seal', 'horus', 'hexagon', 'var(--ink-2)')],
  }))
  // in the order of the catalog (sort_order), not by year: the workshop puts them from the oldest to the newest; the first one has an edited seal
  const rows = [...GENERATIONS].reverse().map((g, i) => ({ key: g.key, name: g.name, term: g.term, sort_order: i, kind: g.kind, ink: g.ink, source_file: null, shape: i === 0 ? ('shield' as const) : null, color: i === 0 ? hslToHex(165, 45, 34) : null, image_path: null }))
  const groups = ['Tronicas', 'Sistemas', 'Industrial', 'Biomec', 'Civil'].map((name, i) => ({ id: `g${i}`, name, badge: { key: name.toLowerCase(), image_path: null } }))
  const ok = () => Promise.resolve(null)
  return (
    <div className="admin tower">
      <AdminNav event={null} user={user} onSignOut={noop} />
      <main className="admin-main">
        <AdminTopbar user={user} onSignOut={noop} />
        <SellosView
          kind={kind}
          onKind={(k) => { setOpen(null); setKind(k) }}
          eventId={eventId}
          onEvent={(id) => { setOpen(null); setEventId(id) }}
          events={events}
          blocks={blocks}
          generations={rows}
          groups={groups}
          committees={COMMITTEES}
          open={open}
          onOpen={setOpen}
          error={null}
          missing={false}
          loading={false}
          onSaveGeneration={ok}
          onResetGeneration={ok}
          onSaveCommittee={ok}
          onResetCommittee={ok}
          onSaveElement={ok}
          onResetElement={ok}
        />
      </main>
    </div>
  )
}

// Usuarios (step 9) with sample data: the summary, a card per user and the new one last, the users without a carrera apart
function SampleUsuarios({ ready }: { ready: boolean }) {
  const users: Profile[] = [
    ['u1', 'Daniel Rodríguez', 'daniel', 'admin'], ['u2', 'Vanesa Gómez', 'vanesa', 'runner'], ['u3', 'Nicolás Pérez', 'nico', 'runner'], ['u4', 'Laura Martínez', 'laura', 'runner'],
    ['u5', 'María José Pérez Villamizar', 'maria.perez', 'runner'], ['u6', 'Camila Torres', 'camila', 'base'], ['u7', 'Santiago Ruiz', 'santi', 'base'],
  ].map(([id, full_name, username, role]) => ({ id, full_name, username, role: role as UserRole, event_id: role === 'admin' ? null : 'a' }))
  const teams = [
    { id: 't1', name: 'Vikingos', team_runners: [{ user_id: 'u2', is_gps_tracker: true }, { user_id: 'u3', is_gps_tracker: false }] },
    { id: 't2', name: 'Aztecas', team_runners: [{ user_id: 'u4', is_gps_tracker: ready }, ...(ready ? [{ user_id: 'u5', is_gps_tracker: false }] : [])] },
    { id: 't3', name: 'Samuráis', team_runners: [] as { user_id: string; is_gps_tracker: boolean }[] },
  ].slice(0, ready ? 2 : 3)
  const bases = [{ id: 'b1', name: 'Atrio', base_staff: [{ user_id: 'u6' }] }, { id: 'b2', name: 'Biblioteca', base_staff: ready ? [{ user_id: 'u7' }] : [] }]
  const orphans: Profile[] = ready ? [] : [{ id: 'o1', full_name: 'Andrés Castro', username: 'andres', role: 'runner', event_id: null }]
  return <UsuariosView meId="u1" eventName="Carrera 2710" hasEvent users={users} orphans={orphans} teams={teams} bases={bases} photosReady busy={false} error={null} createError={ready ? null : 'Ese usuario ya existe.'} creds={ready ? null : { label: 'Usuario creado: Nicolás Pérez', items: [{ full_name: 'Nicolás Pérez', username: 'nico', password: 'k7Pq3mXz-4821' }] }} suggestions={ready ? [] : [{ key: 't3', full_name: 'Samuráis', username: 'samurais', role: 'runner', placeId: 't3', gps: true }, { key: 'b2', full_name: 'Biblioteca', username: 'biblioteca', role: 'base', placeId: 'b2', gps: false }]} onCreateSuggested={noop} onCloseCreds={noop} onCreate={() => Promise.resolve(true)} onPhoto={noop} onReset={noop} onDelete={noop} onAdopt={noop} />
}
