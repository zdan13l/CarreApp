import { mapLayout, MAP_WIDTH, shortBase, type ArrivalMatch } from '../lib/arrival'

// The medal of arrival and the map of the way. Plain SVG, so the screen and the PDF draw the same piece.
const OUTCOME_COLOUR = { won: 'var(--ok)', lost: 'var(--danger)', draw: 'var(--text-faint)' } as const

export function ArrivalMedal({ place, teams, size }: { place: number | null; teams?: number; size?: number }) {
  return (
    <svg viewBox="0 0 200 236" width={size} height={size ? (size * 236) / 200 : undefined} role="img" aria-label={place ? `Puesto ${place}${teams ? ` de ${teams} grupos` : ''}` : 'Puesto por anunciar'}>
      <defs>
        <radialGradient id="arrival-gold" cx=".35" cy=".3" r=".9">
          <stop offset="0" style={{ stopColor: 'var(--foil-b)' }} />
          <stop offset=".55" style={{ stopColor: 'var(--foil-d)' }} />
          <stop offset="1" style={{ stopColor: 'var(--foil-a)' }} />
        </radialGradient>
      </defs>
      {/* the ribbon of the university medals: yellow, white and sky blue */}
      <path d="M44 0H80L112 62H90Z" style={{ fill: 'var(--puj-yellow)' }} />
      <path d="M80 0H120L112 62L100 38Z" style={{ fill: 'var(--puj-white)' }} />
      <path d="M120 0H156L110 62H88Z" style={{ fill: 'var(--cruz-celeste)' }} />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d="M100 46L107 68H93Z" transform={`rotate(${i * 15} 100 140)`} style={{ fill: 'var(--foil-c)' }} />
      ))}
      <circle cx="100" cy="140" r="78" fill="url(#arrival-gold)" />
      <circle cx="100" cy="140" r="67" fill="none" strokeWidth="2" style={{ stroke: 'var(--foil-a)' }} />
      <circle cx="100" cy="140" r="61" fill="none" strokeWidth="1" strokeDasharray="2 4" style={{ stroke: 'var(--foil-a)' }} />
      <g textAnchor="middle" fontWeight="800" style={{ fill: 'var(--medal-ink)' }}>
        <text x="100" y="108" fontSize="13" letterSpacing="4">PUESTO</text>
        <text x={place ? 103 : 100} y="166" fontSize={place && place > 9 ? 56 : 66} fontWeight="900">{place ? `${place}.º` : '?'}</text>
        <text x="100" y="186" fontSize="11" letterSpacing="1">{place && teams ? `DE ${teams} GRUPOS` : 'POR ANUNCIAR'}</text>
      </g>
    </svg>
  )
}

export function ArrivalMap({ matches, ink, width }: { matches: ArrivalMatch[]; ink: string; width?: number }) {
  const { points, named, height } = mapLayout(matches.length)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')
  const finish = points[points.length - 1]
  return (
    <svg viewBox={`0 0 ${MAP_WIDTH} ${height}`} width={width} height={width ? (width * height) / MAP_WIDTH : undefined} aria-hidden="true">
      <path d={path} fill="none" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: ink }} />
      {matches.map((m, i) => (
        <g key={m.round}>
          <circle cx={points[i].x} cy={points[i].y} r="12" style={{ fill: OUTCOME_COLOUR[m.outcome] }} />
          <text x={points[i].x} y={points[i].y + 4} textAnchor="middle" fontSize="11" fontWeight="900" style={{ fill: 'var(--surface)' }}>
            {m.outcome === 'won' ? '✓' : m.outcome === 'lost' ? '×' : '='}
          </text>
          {named && (
            <text x={points[i].x} y={points[i].y + 24} textAnchor="middle" fontSize="10.5" fontWeight="700" style={{ fill: 'var(--text-muted)' }}>
              {shortBase(m.base)}
            </text>
          )}
        </g>
      ))}
      <circle cx={finish.x} cy={finish.y} r="13" strokeWidth="2" style={{ fill: 'var(--foil-d)', stroke: 'var(--foil-a)' }} />
      <text x={finish.x} y={finish.y + 3.5} textAnchor="middle" fontSize="8" fontWeight="900" style={{ fill: 'var(--medal-ink)' }}>META</text>
    </svg>
  )
}
