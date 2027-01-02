import { useId } from 'react'
import { baseLines, NEOS_TITLE, ROUTE_WIDTH, routeLayout, type RouteStop } from '../lib/arrival'

// The medal of arrival, the route through the bases and the seal of what matters most. Plain SVG, so the screen and the PDF draw the same pieces.
const OUTCOME_COLOUR = { won: 'var(--ok)', lost: 'var(--danger)', draw: 'var(--text-faint)' } as const
const OUTCOME_MARK = { won: '✓', lost: '×', draw: '=' } as const
const PLANE = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'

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

export function ArrivalRoute({ stops, width }: { stops: RouteStop[]; width?: number }) {
  const { points, path, named, height } = routeLayout(stops.length)
  const [first, second] = points
  const radius = named ? 19 : 15
  return (
    <svg viewBox={`0 0 ${ROUTE_WIDTH} ${height}`} width={width} height={width ? (width * height) / ROUTE_WIDTH : undefined} aria-hidden="true">
      <path d={path} fill="none" strokeWidth="2.5" strokeDasharray="7 6" strokeLinecap="round" style={{ stroke: 'var(--foil-c)' }} />
      {named && second && second.y === first.y && (
        <path d={PLANE} transform={`translate(${(first.x + second.x) / 2} ${first.y}) scale(.8) rotate(90) translate(-12 -12)`} style={{ fill: 'var(--foil-c)' }} />
      )}
      {stops.map((stop, i) => {
        const { x, y } = points[i]
        const colour = stop.outcome ? OUTCOME_COLOUR[stop.outcome] : 'var(--foil-c)'
        return (
          <g key={stop.round}>
            <circle cx={x} cy={y} r={radius} strokeWidth="3" style={{ fill: 'var(--surface)', stroke: colour }} />
            <circle cx={x} cy={y} r={radius - 5.5} style={{ fill: stop.outcome ? colour : 'color-mix(in srgb, var(--foil-b) 25%, var(--surface))' }} />
            <text x={x} y={y + 5.5} textAnchor="middle" fontSize={named ? 16 : 13} fontWeight="900" style={{ fill: stop.outcome ? 'var(--surface)' : 'var(--text)' }}>
              {stop.outcome ? OUTCOME_MARK[stop.outcome] : stop.round}
            </text>
            {named &&
              baseLines(stop.base).map((line, n) => (
                <text key={n} x={x} y={y + 34 + n * 13} textAnchor="middle" fontSize="12" fontWeight="800" style={{ fill: 'var(--text)' }}>
                  {line}
                </text>
              ))}
          </g>
        )
      })}
    </svg>
  )
}

/** The round seal with what matters most. It brings its own navy enamel, so its gold letters read on a dark page and on paper. */
export function NeosSeal({ size }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox="0 0 150 150" width={size} height={size} role="img" aria-label={NEOS_TITLE}>
      <g transform="rotate(-9 75 75)" style={{ stroke: 'var(--foil-b)' }}>
        <circle cx="75" cy="75" r="72" strokeWidth="3" style={{ fill: 'var(--plate-b)' }} />
        <circle cx="75" cy="75" r="67" fill="none" strokeWidth="1" />
        <circle cx="75" cy="75" r="40" fill="none" strokeWidth="1.5" strokeDasharray="2 3" />
        <path id={`${uid}t`} d="M23 75A52 52 0 0 1 127 75" fill="none" stroke="none" />
        <path id={`${uid}b`} d="M13 75A62 62 0 0 0 137 75" fill="none" stroke="none" />
        <g textAnchor="middle" fontWeight="800" stroke="none" style={{ fill: 'var(--foil-b)' }}>
          <text fontSize="13.5">
            <textPath href={`#${uid}t`} startOffset="50%" textLength="156" lengthAdjust="spacingAndGlyphs">LO IMPORTANTE ES SERVIRLE</textPath>
          </text>
          <text fontSize="14.5" letterSpacing="2">
            <textPath href={`#${uid}b`} startOffset="50%">A LOS NEOS</textPath>
          </text>
        </g>
        <path d="M75 96C40 73 55 49 75 64C95 49 110 73 75 96Z" stroke="none" style={{ fill: 'var(--foil-b)' }} />
      </g>
    </svg>
  )
}
