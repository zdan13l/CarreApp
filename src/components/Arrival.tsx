import { arcLetters, NEOS_TITLE, podiumMetal, type MedalFace, type Metal } from '../lib/arrival'

// The medal of arrival and the seal of what matters most. Plain SVG, so the screen and the PDF draw the same pieces.
// from the shine to the shade of each metal
const METALS: Record<Metal, { a: string; b: string; c: string; d: string }> = {
  gold: { a: 'var(--foil-a)', b: 'var(--foil-b)', c: 'var(--foil-c)', d: 'var(--foil-d)' },
  silver: { a: 'var(--silver-a)', b: 'var(--silver-b)', c: 'var(--silver-c)', d: 'var(--silver-d)' },
  bronze: { a: 'var(--bronze-a)', b: 'var(--bronze-b)', c: 'var(--bronze-c)', d: 'var(--bronze-d)' },
}
const GOLD = METALS.gold
// the hexagon of a base, a point up, around (100, 142)
const HEXAGON = (r: number) => Array.from({ length: 6 }, (_, i) => {
  const a = ((i * 60 - 90) * Math.PI) / 180
  return `${Math.round((100 + r * Math.cos(a)) * 10) / 10},${Math.round((142 + r * Math.sin(a)) * 10) / 10}`
}).join(' ')
// five points around (0, 0)
const STAR = 'M0 -7L2 -2.4L6.7 -2.2L3.1 1L4.3 5.7L0 3L-4.3 5.7L-3.1 1L-6.7 -2.2L-2 -2.4Z'

/** The medal of a base: the host of the road. A hexagon like the ground of a base, blue enamel in gold, with its flag, on a straight ribbon. */
function HostMedal({ face, size }: { face: MedalFace; size?: number }) {
  return (
    <svg viewBox="0 0 200 236" width={size} height={size ? (size * 236) / 200 : undefined} role="img" aria-label={`${face.top} ${face.big} ${face.bottom}`}>
      <defs>
        <linearGradient id="host-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: GOLD.b }} />
          <stop offset=".45" style={{ stopColor: GOLD.c }} />
          <stop offset=".65" style={{ stopColor: GOLD.d }} />
          <stop offset="1" style={{ stopColor: GOLD.a }} />
        </linearGradient>
        <radialGradient id="host-enamel" cx=".5" cy=".28" r=".9">
          <stop offset="0" style={{ stopColor: 'var(--puj-blue)' }} />
          <stop offset="1" style={{ stopColor: 'var(--plate-b)' }} />
        </radialGradient>
      </defs>
      <path d="M68 0H132V42L100 58L68 42Z" style={{ fill: 'var(--puj-blue)' }} />
      <path d="M76 0H88V48L76 46Z" style={{ fill: 'var(--puj-white)' }} />
      <path d="M112 0H124V46L112 48Z" style={{ fill: 'var(--puj-white)' }} />
      <path d="M94 0H106V55L100 58L94 55Z" style={{ fill: 'var(--puj-yellow)' }} />
      <circle cx="100" cy="59" r="8" fill="none" stroke="url(#host-gold)" strokeWidth="5" />
      <polygon points={HEXAGON(84)} fill="url(#host-gold)" stroke="url(#host-gold)" strokeWidth="12" strokeLinejoin="round" />
      <polygon points={HEXAGON(73)} fill="url(#host-enamel)" strokeWidth="1.8" style={{ stroke: GOLD.b }} />
      {/* the flag that marks a base on the road */}
      <path d="M90 104V82" strokeWidth="3.2" strokeLinecap="round" style={{ stroke: GOLD.b }} />
      <path d="M91 83L116 89L91 96Z" style={{ fill: 'var(--puj-yellow)' }} />
      <ellipse cx="90" cy="105" rx="9" ry="2.6" style={{ fill: GOLD.c }} />
      <g textAnchor="middle" fontWeight="800">
        <text x="100" y="122" fontSize="14.5" letterSpacing="1.5" style={{ fill: 'var(--puj-white)' }}>{face.top}</text>
        <text x="100" y="171" fontSize={face.big.length > 2 ? 40 : 56} fontWeight="900" style={{ fill: GOLD.b }}>{face.big}</text>
        <text x="100" y="190" fontSize={face.bottom.length > 7 ? 12 : 14} letterSpacing="1.5" style={{ fill: 'var(--puj-white)' }}>{face.bottom}</text>
      </g>
    </svg>
  )
}

/** The medal of the coordi, only theirs: the star of a grand cross, silver behind gold, a white ring that says what they did and navy
 * enamel in the middle. Each letter of the ring is set on its own, so no phone can cut the word. */
function CoordiMedal({ face, size }: { face: MedalFace; size?: number }) {
  const CY = 136
  const at = (radius: number, degrees: number) => {
    const a = (degrees * Math.PI) / 180
    return `${Math.round((100 + radius * Math.sin(a)) * 10) / 10} ${Math.round((CY - radius * Math.cos(a)) * 10) / 10}`
  }
  // eight rays, each with a lit side and a shaded one, so the star looks cut
  const rays = (from: number, long: number, short: number, lit: string, shaded: string) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = from + i * 45
      return (
        <g key={`${from}-${i}`}>
          <path d={`M100 ${CY}L${at(short, a - 22.5)}L${at(long, a)}Z`} style={{ fill: lit }} />
          <path d={`M100 ${CY}L${at(long, a)}L${at(short, a + 22.5)}Z`} style={{ fill: shaded }} />
        </g>
      )
    })
  const star = (x: number, y: number, scale: number) => <path d={STAR} transform={`translate(${x} ${y}) scale(${scale})`} style={{ fill: 'var(--plate-b)' }} />
  return (
    <svg viewBox="0 0 200 236" width={size} height={size ? (size * 236) / 200 : undefined} role="img" aria-label={`${face.top} ${face.big} ${face.bottom}`}>
      <defs>
        <linearGradient id="coordi-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: GOLD.b }} />
          <stop offset=".4" style={{ stopColor: GOLD.c }} />
          <stop offset=".62" style={{ stopColor: GOLD.b }} />
          <stop offset="1" style={{ stopColor: GOLD.a }} />
        </linearGradient>
        <radialGradient id="coordi-enamel" cx=".38" cy=".3" r=".9">
          <stop offset="0" style={{ stopColor: 'var(--puj-blue)' }} />
          <stop offset="1" style={{ stopColor: 'var(--plate-b)' }} />
        </radialGradient>
      </defs>
      {/* the ribbon of the university medals, on its golden bar */}
      <path d="M62 0H138L122 58H78Z" style={{ fill: 'var(--puj-yellow)' }} />
      <path d="M80 0H120L112 58H88Z" style={{ fill: 'var(--puj-white)' }} />
      <path d="M92 0H108L106 58H94Z" style={{ fill: 'var(--cruz-celeste)' }} />
      <rect x="70" y="46" width="60" height="12" rx="3" fill="url(#coordi-gold)" style={{ stroke: GOLD.a }} />
      {rays(22.5, 88, 50, 'var(--silver-b)', 'var(--silver-c)')}
      {rays(0, 97, 52, GOLD.b, GOLD.c)}
      <circle cx="100" cy={CY} r="58" fill="url(#coordi-gold)" strokeWidth="1.5" style={{ stroke: GOLD.a }} />
      <circle cx="100" cy={CY} r="52" style={{ fill: 'var(--puj-white)', stroke: GOLD.a }} />
      {Array.from({ length: 8 }, (_, i) => {
        const [x, y] = at(64, 22.5 + i * 45).split(' ')
        return <circle key={i} cx={x} cy={y} r="3.4" style={{ fill: 'var(--puj-white)', stroke: GOLD.a }} />
      })}
      <g textAnchor="middle" fontWeight="900" style={{ fill: 'var(--plate-b)' }}>
        {arcLetters(face.top, { center: 100, radius: 40.5, spread: 150 }).map((l, i) => (
          <text key={i} fontSize="10.5" transform={`translate(${l.x} ${l.y + CY - 100}) rotate(${l.turn})`}>
            {l.char}
          </text>
        ))}
        {face.term ? <text x="100" y={CY + 47} fontSize="9.5" letterSpacing=".6">{face.term}</text> : null}
      </g>
      {face.term ? (
        <>
          {star(80, CY + 44, 0.6)}
          {star(120, CY + 44, 0.6)}
        </>
      ) : (
        <>
          {star(86, CY + 43, 0.6)}
          {star(100, CY + 45, 0.8)}
          {star(114, CY + 43, 0.6)}
        </>
      )}
      <circle cx="100" cy={CY} r="36" fill="url(#coordi-enamel)" stroke="url(#coordi-gold)" strokeWidth="3" />
      <g textAnchor="middle" fontWeight="900">
        <text x="100" y={CY + 9} fontSize={face.big.length > 3 ? 25.5 : face.big.length > 2 ? 32 : 38} style={{ fill: GOLD.b }}>{face.big}</text>
        <text x="100" y={CY + 24} fontSize={face.bottom.length > 7 ? 7.6 : 9} letterSpacing={face.bottom.length > 7 ? 0.6 : 1.5} style={{ fill: 'var(--puj-white)' }}>{face.bottom}</text>
      </g>
    </svg>
  )
}

/** The medal of the arrival: the place of the group in its metal; who wins has the same gold one with a ruby face that says so, and a base
 * and the coordi have one of their own. */
export function ArrivalMedal({ place, teams, size, face }: { place: number | null; teams?: number; size?: number; face?: MedalFace }) {
  if (face) return face.kind === 'coordi' ? <CoordiMedal face={face} size={size} /> : <HostMedal face={face} size={size} />
  const champion = place === 1
  const metal = podiumMetal(place)
  const tone = METALS[metal]
  const big = place ? `${place}.º` : '?'
  const bottom = place && teams ? `DE ${teams}` : ''
  const said = place ? `Puesto ${place}${teams ? ` de ${teams} grupos` : ''}${champion ? ', campeones' : ''}` : 'Puesto por anunciar'
  return (
    <svg viewBox="0 0 200 236" width={size} height={size ? (size * 236) / 200 : undefined} role="img" aria-label={said}>
      <defs>
        <radialGradient id={`arrival-${metal}`} cx=".35" cy=".3" r=".9">
          <stop offset="0" style={{ stopColor: tone.b }} />
          <stop offset=".55" style={{ stopColor: tone.d }} />
          <stop offset="1" style={{ stopColor: tone.a }} />
        </radialGradient>
        {champion ? (
          <radialGradient id="champion-ruby" cx=".35" cy=".3" r=".95">
            <stop offset="0" style={{ stopColor: 'var(--ruby-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--ruby-b)' }} />
          </radialGradient>
        ) : null}
      </defs>
      {/* the ribbon of the university medals: yellow, white and sky blue */}
      <path d="M44 0H80L112 62H90Z" style={{ fill: 'var(--puj-yellow)' }} />
      <path d="M80 0H120L112 62L100 38Z" style={{ fill: 'var(--puj-white)' }} />
      <path d="M120 0H156L110 62H88Z" style={{ fill: 'var(--cruz-celeste)' }} />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d="M100 46L107 68H93Z" transform={`rotate(${i * 15} 100 140)`} style={{ fill: tone.c }} />
      ))}
      <circle cx="100" cy="140" r="78" fill={`url(#arrival-${metal})`} />
      <circle cx="100" cy="140" r="67" fill={champion ? 'url(#champion-ruby)' : 'none'} strokeWidth="2" style={{ stroke: tone.a }} />
      <circle cx="100" cy="140" r="61" fill="none" strokeWidth="1" strokeDasharray="2 4" style={{ stroke: champion ? tone.d : tone.a }} />
      <g textAnchor="middle" fontWeight="800" style={{ fill: champion ? 'var(--puj-white)' : 'var(--medal-ink)' }}>
        <text x="100" y="108" fontSize={champion ? 14 : 16} letterSpacing={champion ? 1 : 3}>{champion ? 'CAMPEONES' : 'PUESTO'}</text>
        <text x={place ? 103 : 100} y="166" fontSize={place && place > 9 ? 56 : 66} fontWeight="900" style={champion ? { fill: tone.b } : undefined}>{big}</text>
        {/* the medal can be small on a phone: what it says under the number is short and big */}
        <text x="100" y="188" fontSize={bottom.length > 7 ? 13 : 18} letterSpacing="1">{bottom}</text>
      </g>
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
