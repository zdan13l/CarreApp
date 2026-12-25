import { useId, type CSSProperties } from 'react'
import MedalRibbon from './MedalRibbon'

// The Cruz San Pedro Claver as it is in real life, drawn from a photograph of the medal: a golden clasp, a folded ribbon in gold, white and sky
// blue, a ring, and a flat gold disc on which eight raised bars draw a cross that widens towards its ends and sticks out of the disc, with the
// name of the saint engraved across the middle. (The other face of the real medal carries the crest of the University.)
const R = 72 // the radius of the disc
const C = { x: 100, y: 255 } // its centre
const at = (x: number, y: number) => `${(C.x + x * R).toFixed(1)} ${(C.y + y * R).toFixed(1)}`
// from each of the four inner corners of the cross two bars leave: one towards the top or the bottom, one towards the side
const BARS = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => `M${at(sx * 0.45, sy * 1.1)}L${at(sx * 0.235, sy * 0.235)}L${at(sx * 1.1, sy * 0.45)}`).join('')

const stop = (offset: number, c: string) => <stop offset={offset} style={{ stopColor: c } as CSSProperties} />

export default function CruzClaver({ size = 170 }: { size?: number }) {
  const uid = useId().replace(/:/g, '')
  const metal = `url(#m${uid})`
  return (
    <svg viewBox="0 0 200 340" width={size} height={Math.round(size * 1.7)} role="img" aria-label="Cruz San Pedro Claver: medalla con cinta" style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 5px 5px rgba(3, 29, 68, .32))' }}>
      <defs>
        <linearGradient id={`m${uid}`} gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="170" y2="330">
          {stop(0, 'var(--foil-b)')}
          {stop(0.3, 'var(--foil-d)')}
          {stop(0.6, 'var(--foil-c)')}
          {stop(0.82, 'var(--foil-d)')}
          {stop(1, 'var(--foil-c)')}
        </linearGradient>
        <radialGradient id={`d${uid}`} cx="0.4" cy="0.34" r="0.75">
          {stop(0, 'var(--foil-b)')}
          {stop(0.7, 'var(--foil-d)')}
          {stop(1, 'var(--foil-c)')}
        </radialGradient>
        <linearGradient id={`a${uid}`} gradientUnits="userSpaceOnUse" x1="30" y1="180" x2="170" y2="330">
          {stop(0, 'var(--foil-c)')}
          {stop(0.5, 'var(--foil-d)')}
          {stop(1, 'var(--foil-a)')}
        </linearGradient>
      </defs>

      <MedalRibbon uid={uid} />
      <rect x="95.5" y="173" width="9" height="13" rx="3.5" fill={metal} stroke="var(--foil-a)" strokeWidth="1" />

      {/* the disc, flat and matte */}
      <circle cx={C.x} cy={C.y} r={R} fill={`url(#d${uid})`} stroke="var(--foil-a)" strokeWidth="1.2" />
      <circle cx={C.x} cy={C.y} r={R - 2.2} fill="none" stroke="white" strokeOpacity=".45" strokeWidth="1" />

      {/* the eight raised bars of the cross: their shadow, the metal and the light on their edge */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="miter" strokeMiterlimit="4">
        <path d={BARS} stroke="black" strokeOpacity=".24" strokeWidth="10" transform="translate(1.6 2.2)" />
        <path d={BARS} stroke="var(--foil-a)" strokeWidth="10.4" />
        <path d={BARS} stroke={`url(#a${uid})`} strokeWidth="8.4" />
        <path d={BARS} stroke="var(--foil-b)" strokeOpacity=".85" strokeWidth="2.4" transform="translate(-1.3 -1.6)" />
      </g>

      {/* the engraved name, with a light edge under the dark gold */}
      <g fontSize="12.6" fontWeight={600} textAnchor="middle" className="stamp-text">
        <text x={C.x + 0.6} y={C.y + 5.4} textLength="108" lengthAdjust="spacingAndGlyphs" fill="white" fillOpacity=".7">S. PEDRO CLAVER</text>
        <text x={C.x} y={C.y + 4.6} textLength="108" lengthAdjust="spacingAndGlyphs" fill="var(--foil-a)">S. PEDRO CLAVER</text>
      </g>
    </svg>
  )
}
