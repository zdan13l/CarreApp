import { arcLetters, baseLines, NEOS_TITLE, podiumMetal, ROUTE_WIDTH, routeLayout, type MedalFace, type Metal, type RouteStop } from '../lib/arrival'

// The medal of arrival, the route through the bases and the seal of what matters most. Plain SVG, so the screen and the PDF draw the same pieces.
const OUTCOME_COLOUR = { won: 'var(--ok)', lost: 'var(--danger)', draw: 'var(--text-faint)' } as const
const OUTCOME_MARK = { won: '✓', lost: '×', draw: '=' } as const
// from the shine to the shade of each metal
const METALS: Record<Metal, { a: string; b: string; c: string; d: string }> = {
  gold: { a: 'var(--foil-a)', b: 'var(--foil-b)', c: 'var(--foil-c)', d: 'var(--foil-d)' },
  silver: { a: 'var(--silver-a)', b: 'var(--silver-b)', c: 'var(--silver-c)', d: 'var(--silver-d)' },
  bronze: { a: 'var(--bronze-a)', b: 'var(--bronze-b)', c: 'var(--bronze-c)', d: 'var(--bronze-d)' },
}
const PLANE = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'

/** The medal of the arrival: the place of the group in its metal, or what a base or the coordi did, in gold. */
export function ArrivalMedal({ place, teams, size, face }: { place: number | null; teams?: number; size?: number; face?: MedalFace }) {
  const metal = face ? 'gold' : podiumMetal(place)
  const tone = METALS[metal]
  const top = face?.top ?? 'PUESTO'
  const big = face?.big ?? (place ? `${place}.º` : '?')
  const bottom = face?.bottom ?? (place && teams ? `DE ${teams}` : '')
  const long = top.length > 8 // a long word would not fit with the wide letters
  const said = face ? `${top} ${big} ${bottom}` : place ? `Puesto ${place}${teams ? ` de ${teams} grupos` : ''}` : 'Puesto por anunciar'
  return (
    <svg viewBox="0 0 200 236" width={size} height={size ? (size * 236) / 200 : undefined} role="img" aria-label={said}>
      <defs>
        <radialGradient id={`arrival-${metal}`} cx=".35" cy=".3" r=".9">
          <stop offset="0" style={{ stopColor: tone.b }} />
          <stop offset=".55" style={{ stopColor: tone.d }} />
          <stop offset="1" style={{ stopColor: tone.a }} />
        </radialGradient>
      </defs>
      {/* the ribbon of the university medals: yellow, white and sky blue */}
      <path d="M44 0H80L112 62H90Z" style={{ fill: 'var(--puj-yellow)' }} />
      <path d="M80 0H120L112 62L100 38Z" style={{ fill: 'var(--puj-white)' }} />
      <path d="M120 0H156L110 62H88Z" style={{ fill: 'var(--cruz-celeste)' }} />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d="M100 46L107 68H93Z" transform={`rotate(${i * 15} 100 140)`} style={{ fill: tone.c }} />
      ))}
      <circle cx="100" cy="140" r="78" fill={`url(#arrival-${metal})`} />
      <circle cx="100" cy="140" r="67" fill="none" strokeWidth="2" style={{ stroke: tone.a }} />
      <circle cx="100" cy="140" r="61" fill="none" strokeWidth="1" strokeDasharray="2 4" style={{ stroke: tone.a }} />
      <g textAnchor="middle" fontWeight="800" style={{ fill: 'var(--medal-ink)' }}>
        <text x="100" y="108" fontSize={long ? 13 : 16} letterSpacing={long ? 0.3 : 3}>{top}</text>
        <text x={!face && place ? 103 : 100} y="166" fontSize={big.length > 3 && !(place && !face) ? 44 : place && place > 9 && !face ? 56 : 66} fontWeight="900">{big}</text>
        {/* the medal can be small on a phone: what it says under the number is short and big */}
        <text x="100" y="188" fontSize={bottom.length > 7 ? 13 : 18} letterSpacing="1">{bottom}</text>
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

/** The round seal of the arrival: «Lo importante es servirle a los neos», each letter set on its own so no phone can cut it. */
export function NeosSeal({ size }: { size?: number }) {
  return (
    <svg viewBox="0 0 150 150" width={size} height={size} role="img" aria-label={NEOS_TITLE}>
      <g transform="rotate(-9 75 75)" style={{ stroke: 'var(--foil-b)' }}>
        <circle cx="75" cy="75" r="72" strokeWidth="3" style={{ fill: 'var(--plate-b)' }} />
        <circle cx="75" cy="75" r="67" fill="none" strokeWidth="1" />
        <circle cx="75" cy="75" r="40" fill="none" strokeWidth="1.5" strokeDasharray="2 3" />
        <g textAnchor="middle" fontWeight="800" stroke="none" style={{ fill: 'var(--foil-b)' }}>
          {arcLetters('LO IMPORTANTE ES SERVIRLE', { radius: 52, spread: 210 }).map((l, i) => (
            <text key={i} fontSize="12.5" transform={`translate(${l.x} ${l.y}) rotate(${l.turn}) scale(.9 1)`}>
              {l.char}
            </text>
          ))}
          {arcLetters('A LOS NEOS', { radius: 62, spread: 114, bottom: true }).map((l, i) => (
            <text key={i} fontSize="14.5" transform={`translate(${l.x} ${l.y}) rotate(${l.turn})`}>
              {l.char}
            </text>
          ))}
        </g>
        <path d="M75 96C40 73 55 49 75 64C95 49 110 73 75 96Z" stroke="none" style={{ fill: 'var(--foil-b)' }} />
      </g>
    </svg>
  )
}
