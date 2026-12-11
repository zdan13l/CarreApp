import { Coffee, RotateCcw, RotateCw, Route } from 'lucide-react'
import { useState } from 'react'
import { routeOf } from '../lib/schedule'
import type { MatchRow } from '../types'
import Crest from './Crest'
import Stamp from './Stamp'

interface Named {
  id: string
  name: string
  photo_path?: string | null
}

/** The route of ONE group at a time, so it reads the same with 3 bases or with 11: the groups on top (by the way they go round the circle) and
 *  below the chosen one's itinerary, a stop per round with its base and its rival. */
export default function GroupRoutes({ teams, matches, rounds, baseName, restRounds }: {
  teams: Named[]
  matches: MatchRow[]
  rounds: number
  baseName: Map<string, string>
  restRounds: number[]
}) {
  const [picked, setPicked] = useState('')
  const team = teams.find((t) => t.id === picked) ?? teams[0]
  if (!team) return null
  const teamById = new Map(teams.map((t) => [t.id, t]))
  // from round 1: team_a goes clockwise, team_b the other way (lib/rotation); whoever is not there goes without a direction
  const first = matches.filter((m) => m.round_number === 1)
  const clockwise = new Set(first.map((m) => m.team_a))
  const counter = new Set(first.map((m) => m.team_b))
  const ways = [
    { key: 'cw', title: 'En sentido horario', icon: <RotateCw size={15} aria-hidden="true" />, teams: teams.filter((t) => clockwise.has(t.id)) },
    { key: 'ccw', title: 'En sentido antihorario', icon: <RotateCcw size={15} aria-hidden="true" />, teams: teams.filter((t) => counter.has(t.id)) },
    { key: 'other', title: 'Sin salida en la ronda 1', icon: null, teams: teams.filter((t) => !clockwise.has(t.id) && !counter.has(t.id)) },
  ].filter((w) => w.teams.length > 0)
  const way = ways.find((w) => w.teams.some((t) => t.id === team.id))

  return (
    <section className="config-section" aria-labelledby="cr-routes">
      <header className="config-section-head">
        <span className="config-section-icon" aria-hidden="true"><Route size={20} /></span>
        <h2 id="cr-routes">Recorrido de cada grupo</h2>
        <span className="badge">{teams.length}</span>
      </header>
      <p className="muted config-note">Toca un grupo para ver por dónde pasa y contra quién juega en cada ronda.</p>
      <div className="card route-picker">
        {ways.map((w) => (
          <div key={w.key} className="route-way">
            <h3>{w.icon} {w.title}</h3>
            <ul>
              {w.teams.map((t) => (
                <li key={t.id}>
                  <button type="button" className={`ghost route-team${t.id === team.id ? ' on' : ''}`} aria-pressed={t.id === team.id} onClick={() => setPicked(t.id)}>
                    <Crest name={t.name} photoPath={t.photo_path} size="sm" />
                    <span>{t.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="card route-card" aria-label={`Recorrido de ${team.name}`}>
        <header className="route-head">
          <Crest name={team.name} photoPath={team.photo_path} />
          <h3>{team.name}</h3>
          {way && way.key !== 'other' && <span className="badge">{way.icon} {way.key === 'cw' ? 'Horario' : 'Antihorario'}</span>}
        </header>
        <ol className="route-stops">
          {routeOf(matches, team.id, rounds).map((x) => {
            const rest = restRounds.includes(x.round)
            const rival = x.rival ? teamById.get(x.rival) : undefined
            return (
              <li key={x.round} className={`route-stop${x.match ? (x.repeated ? ' repeated' : '') : ' idle'}${rest ? ' pause' : ''}`}>
                <span className="route-round">
                  <b>{x.round}</b> Ronda
                  {rest && <em><Coffee size={13} aria-hidden="true" /> Descanso</em>}
                </span>
                {x.match ? (
                  <>
                    <span className="route-base">
                      <Stamp seed={x.match.base_id} name={baseName.get(x.match.base_id) ?? ''} round={0} state="stamped" size={40} straight />
                      <strong>{baseName.get(x.match.base_id)}</strong>
                    </span>
                    <span className="route-rival">
                      <small>vs</small>
                      <Crest name={rival?.name} photoPath={rival?.photo_path} size="sm" />
                      <span>{rival?.name}</span>
                    </span>
                    {x.repeated && <span className="route-warn">Repite base</span>}
                  </>
                ) : (
                  <strong className="route-none">Sin cruce</strong>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
