import { BellRing, ChevronRight, DoorClosed } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { sendMatchAlert } from './DelaysPanel'
import { playAlertSound, useNow } from '../lib/alerts'
import { promptDialog } from '../lib/dialog'
import { useRealtimeReload } from '../lib/realtime'
import { useRotationTimes } from '../lib/rotations'
import { supabase } from '../lib/supabase'
import { useTravelTimes } from '../lib/travel'
import { unconfirmedBases, unconfirmedText, type UnconfirmedBase } from '../lib/unconfirmed'
import type { TimedMatch } from '../lib/delays'

const BASE_MESSAGE = '¿Ya llegaron los grupos? Si están ahí, confirma la llegada en la app.'

// «Bases sin confirmar llegada»: a strip at the top of the coordinator's panel (any screen) while the carrera runs. It appears when a group is
// more than a couple of minutes past its time to reach a base that has not confirmed the arrival, rings once for each new case (not on a loop) and
// offers a one-tap message to that base and the way to the Radar.
export function UnconfirmedView({ items, baseName, teamName, onNotify, radarHref, notified }: {
  items: UnconfirmedBase[]
  baseName: (id: string) => string
  teamName: (id: string) => string
  onNotify?: (u: UnconfirmedBase) => void
  radarHref?: string
  notified?: Set<string>
}) {
  if (items.length === 0) return null
  return (
    <section className="unconfirmed" role="alert" aria-label="Bases sin confirmar llegada">
      <header>
        <DoorClosed size={20} aria-hidden="true" />
        <strong>{items.length === 1 ? 'Una base no confirma llegada' : `${items.length} bases no confirman llegada`}</strong>
        {radarHref && <Link to={radarHref} className="unconfirmed-radar">Ver en el Radar <ChevronRight size={15} aria-hidden="true" /></Link>}
      </header>
      <ul>
        {items.map((u) => (
          <li key={u.matchId}>
            <span className="unconfirmed-text"><b>Ronda {u.round} · {baseName(u.baseId)}</b><small>{unconfirmedText(u, teamName)}</small></span>
            {onNotify && (
              <button type="button" className="ghost" onClick={() => onNotify(u)} disabled={notified?.has(u.matchId)}>
                <BellRing size={17} aria-hidden="true" /> {notified?.has(u.matchId) ? 'Avisada' : 'Avisar a la base'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function UnconfirmedBanner({ eventId, maxMinutes }: { eventId: string; maxMinutes: number }) {
  const [matches, setMatches] = useState<TimedMatch[]>([])
  const [bases, setBases] = useState<Map<string, string>>(new Map())
  const [teams, setTeams] = useState<Map<string, string>>(new Map())
  const [notified, setNotified] = useState<Set<string>>(new Set())
  const travel = useTravelTimes(eventId)
  const rotations = useRotationTimes(eventId)
  const now = useNow(15000)

  const load = useCallback(async () => {
    if (!supabase) return
    const [m, b, t] = await Promise.all([
      supabase.from('matches').select('id, round_number, base_id, team_a, team_b, status, arrived_at, finished_at').eq('event_id', eventId),
      supabase.from('bases').select('id, name').eq('event_id', eventId),
      supabase.from('teams').select('id, name').eq('event_id', eventId),
    ])
    if (m.data) setMatches(m.data as TimedMatch[])
    if (b.data) setBases(new Map(b.data.map((x) => [x.id as string, x.name as string])))
    if (t.data) setTeams(new Map(t.data.map((x) => [x.id as string, x.name as string])))
  }, [eventId])
  useEffect(() => {
    void load()
  }, [load])
  useRealtimeReload(['matches'], load, 1500)

  const items = unconfirmedBases(matches, maxMinutes, now, travel, rotations)

  // rings once for each case that was not there before, never on a loop
  const known = useRef<Set<string>>(new Set())
  useEffect(() => {
    const fresh = items.filter((u) => !known.current.has(u.matchId))
    known.current = new Set(items.map((u) => u.matchId)) // a case that goes away and comes back rings again
    if (fresh.length > 0) playAlertSound()
  }, [items])

  async function notify(u: UnconfirmedBase) {
    const message = await promptDialog({ title: `Avisar a ${bases.get(u.baseId) ?? 'la base'}`, message: 'Le suena el teléfono al inductor de esa base.', label: 'Mensaje', defaultValue: BASE_MESSAGE, confirmLabel: 'Enviar aviso', icon: 'bell' })
    if (!message) return
    const err = await sendMatchAlert(eventId, u.matchId, message, 'base')
    if (!err) setNotified((prev) => new Set(prev).add(u.matchId))
  }

  return <UnconfirmedView items={items} baseName={(id) => bases.get(id) ?? 'Base'} teamName={(id) => teams.get(id) ?? 'Grupo'} onNotify={(u) => void notify(u)} notified={notified} radarHref={`/admin/carreras/${eventId}/mapa`} />
}
