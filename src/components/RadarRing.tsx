import { useMemo } from 'react'
import type { Focus, RadarBase, RadarFilter, RadarTeam } from '../lib/radar'
import { RING_RADIUS, RING_SIZE, ringLayout } from '../lib/radarRing'

const C = RING_SIZE / 2

// The «círculo» of the Radar: the bases on a ring and every group on the leg it walks, at the fraction of the way its live position has covered.
// A tap on a base or a group is the same focus as on the map.
export default function RadarRing({ teams, bases, filter, focus, onFocus }: {
  teams: RadarTeam[]
  bases: RadarBase[]
  filter: RadarFilter
  focus: Focus
  onFocus: (f: Focus) => void
}) {
  const layout = useMemo(() => ringLayout({ teams, bases, filter, focus }), [teams, bases, filter, focus])
  const late = teams.filter((t) => t.state === 'late').length
  const walking = teams.filter((t) => t.state === 'late' || t.state === 'en-ruta').length
  const toggle = (f: NonNullable<Focus>) => onFocus(focus?.kind === f.kind && focus.id === f.id ? null : f)
  const selected = layout.teams.find((t) => t.selected)
  return (
    <div className="ring-wrap">
      <svg className="ring" viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} role="group" aria-label="Las bases en círculo y los grupos entre ellas">
        <circle className="ring-track" cx={C} cy={C} r={RING_RADIUS} />
        <g className="ring-center" aria-hidden="true">
          <text x={C} y={C - 6} className="ring-center-big">{walking}</text>
          <text x={C} y={C + 20} className="ring-center-small">grupos caminando</text>
          {late > 0 && <text x={C} y={C + 44} className="ring-center-late">{late} en demora</text>}
        </g>
        {layout.nodes.map((b) => (
          <g key={b.id} className={`ring-node${b.selected ? ' selected' : ''}${b.dim ? ' dim' : ''}`} role="button" tabIndex={0} aria-label={`Base ${b.name}: ${b.heading} grupos`} onClick={() => toggle({ kind: 'base', id: b.id })} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle({ kind: 'base', id: b.id }))}>
            <circle cx={b.x} cy={b.y} r={27} />
            <text x={b.x} y={b.y + 6} className="ring-node-code">{b.code}</text>
            {b.heading > 0 && (
              <g className="ring-node-count">
                <circle cx={b.x + 22} cy={b.y - 22} r={11} />
                <text x={b.x + 22} y={b.y - 17}>{b.heading}</text>
              </g>
            )}
          </g>
        ))}
        {layout.teams.map((t) => (
          <g key={t.id} className={`ring-team tone-${t.tone} ${t.where}${t.selected ? ' selected' : ''}${t.dim ? ' dim' : ''}`} role="button" tabIndex={0} aria-label={`${t.name}${t.late ? ', en demora' : ''}`} onClick={() => toggle({ kind: 'team', id: t.id })} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle({ kind: 'team', id: t.id }))}>
            <title>{`${t.short} · ${t.name}`}</title>
            <rect x={t.x - 24} y={t.y - 14} width={48} height={28} rx={14} />
            <text x={t.x} y={t.y + 6}>{t.short}</text>
          </g>
        ))}
        {selected && (
          <text className="ring-label" x={selected.x} y={selected.y - 24}>{selected.name}</text>
        )}
      </svg>
      {layout.tray.length > 0 && (
        <div className="ring-tray" role="group" aria-label="Grupos sin posición">
          <span className="ring-tray-title">Sin posición para ubicarlos en el círculo</span>
          {layout.tray.map((t) => (
            <button key={t.id} type="button" className={`chip-btn mono${focus?.kind === 'team' && focus.id === t.id ? ' active' : ''}`} onClick={() => toggle({ kind: 'team', id: t.id })} title={t.name}>
              {t.short} <span className="ring-tray-name">{t.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
