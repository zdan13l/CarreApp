import { useId, type CSSProperties, type ReactNode } from 'react'
import { badgePicture } from '../lib/badgePictures'
import { useCatalogVersion } from '../lib/catalogStore'
import { careerKey, type CareerKey } from './CareerEmblem'
import { shortCareer } from '../lib/careers'
import { EMBLEM, type InsigniaKey, type MedalKey } from './InsigniaEmblems'
import MedalRibbon, { RING_BOTTOM } from './MedalRibbon'

// The INSIGNIA of each group of careers: the top mark of a javeriano, the global representation of the career (not a seal: seals belong
// to bases, themes and committees). A gold medal of eight arms, after the Cruz San Pedro Claver of the Javeriana, hung from the same clasp, ribbon
// and ring as the real Cruz (`MedalRibbon`). The centre is an enamel disc in the blue of the flag with the drawing of the career; only its name is
// engraved, at the bottom of the ring. The colours are the same in light and dark mode (`--puj-*`), like a real medal.
export type { InsigniaKey }
export const INSIGNIA_KEYS: InsigniaKey[] = ['sistemas', 'tronicas', 'biomec', 'civil', 'industrial']

const BLUE = 'var(--puj-blue)'
const mix = (c: string, pct: number, other: string) => `color-mix(in srgb, ${c} ${pct}%, ${other})`
const DARK_GOLD = mix('var(--foil-a)', 60, 'black')
const rad = (d: number) => (d * Math.PI) / 180
const C = { x: 100, y: 164 } // the centre of the medal (before it is hung)
// with the ribbon the medal goes down until the point of its upper arm sits in the ring
const HANG = RING_BOTTOM - 3 - (C.y - 98)

export type MedalProps = {
  career: MedalKey
  /** What is engraved at the bottom of the ring: the name of the group of careers, or the name of the career for the generic medal. */
  label?: string
  size?: number
  /** With the clasp and the ribbon (the big insignia) or only the medal (lists, avatars). */
  ribbon?: boolean
  /** The picture the coordinator uploaded: it goes in the enamel of the medal as its logo, in place of the drawing of the career. */
  picture?: string | null
  /** The initial of a group of careers that has neither a drawing nor a picture yet. */
  initial?: string
}

const stop = (offset: number, c: string) => <stop offset={offset} style={{ stopColor: c } as CSSProperties} />

// one arm of the medal: a spear that widens at the disc and ends in a point, pointing up from the centre
const arm = (len: number) => `M-9 -60L-5.2 ${-(len - 14)}L0 ${-len}L5.2 ${-(len - 14)}L9 -60Z`

const CAREER_NAME: Record<CareerKey, string> = { sistemas: 'SISTEMAS', tronicas: 'TRÓNICAS', industrial: 'INDUSTRIAL', biomec: 'BIOMEC', civil: 'CIVIL', general: 'INGENIERÍA' }

// the engraved name shrinks to fit the arc: a short name is spaced out, a long one is set tighter
function fitName(name: string): [string, number, number] {
  let text = name
  if (text.length > 26) {
    // a very long one keeps its first words, without a dangling «y» or «de»
    const [first, ...rest] = text.split(/\s+/)
    text = first
    for (const word of rest) {
      if (`${text} ${word}`.length > 20) break
      text = `${text} ${word}`
    }
    text = text.replace(/(\s+(Y|E|DE|DEL|EN|LA|EL))+$/, '')
  }
  return text.length <= 12 ? [text, 11.5, 2.4] : text.length <= 17 ? [text, 9.4, 1.6] : [text, 7.4, 1]
}

export function MedallaBadge({ career, label, size = 170, ribbon = true, picture, initial }: MedalProps) {
  const [name, nameSize, nameSpacing] = fitName((label ?? CAREER_NAME[career]).toUpperCase())
  const uid = useId().replace(/:/g, '')
  const color = BLUE
  const metal = `url(#m${uid})`
  const concave = `url(#n${uid})`
  const viewBox = ribbon ? `0 0 200 ${HANG + C.y + 102}` : '2 64 196 196'
  const height = ribbon ? Math.round((size * (HANG + C.y + 102)) / 200) : size

  // the rays engraved between the enamel and the ring
  const rays = Array.from({ length: 64 }, (_, k) => {
    const a = rad((k * 360) / 64)
    return <path key={k} d={`M${(C.x + 48.6 * Math.cos(a)).toFixed(2)} ${(C.y + 48.6 * Math.sin(a)).toFixed(2)}L${(C.x + 52.4 * Math.cos(a)).toFixed(2)} ${(C.y + 52.4 * Math.sin(a)).toFixed(2)}`} stroke={DARK_GOLD} strokeOpacity=".5" strokeWidth=".9" strokeLinecap="round" />
  })
  // engraved lettering: a light edge under the dark gold
  const engraved = (children: ReactNode, fontSize: number, spacing: number, family: 'stamp-text') => (
    <>
      <text fontSize={fontSize} fontWeight={800} letterSpacing={spacing} fill="white" fillOpacity=".55" textAnchor="middle" className={family} transform="translate(.5 .7)">{children}</text>
      <text fontSize={fontSize} fontWeight={800} letterSpacing={spacing} fill={DARK_GOLD} textAnchor="middle" className={family}>{children}</text>
    </>
  )

  return (
    <svg viewBox={viewBox} width={size} height={height} role="img" aria-label={`Insignia de ${name}: medalla${ribbon ? ' con cinta' : ''}`} style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 5px 5px rgba(3, 29, 68, .32))' }}>
      <defs>
        <linearGradient id={`m${uid}`} gradientUnits="userSpaceOnUse" x1="30" y1="70" x2="170" y2="262">
          {stop(0, 'var(--foil-b)')}
          {stop(0.3, 'var(--foil-d)')}
          {stop(0.55, 'var(--foil-c)')}
          {stop(0.8, 'var(--foil-b)')}
          {stop(1, 'var(--foil-a)')}
        </linearGradient>
        <linearGradient id={`n${uid}`} gradientUnits="userSpaceOnUse" x1="30" y1="70" x2="170" y2="262">
          {stop(0, 'var(--foil-a)')}
          {stop(0.45, 'var(--foil-c)')}
          {stop(1, 'var(--foil-b)')}
        </linearGradient>
        <radialGradient id={`e${uid}`} cx="0.38" cy="0.3" r="0.9">
          {stop(0, mix(color, 70, 'white'))}
          {stop(0.55, color)}
          {stop(1, mix(color, 58, 'black'))}
        </radialGradient>
        <clipPath id={`ec${uid}`}>
          <circle cx={C.x} cy={C.y} r="43" />
        </clipPath>
        <clipPath id={`dc${uid}`}>
          <circle cx={C.x} cy={C.y} r="67" />
        </clipPath>
        <path id={`b${uid}`} d={`M${C.x - 65} ${C.y}A65 65 0 0 0 ${C.x + 65} ${C.y}`} />
      </defs>

      {ribbon && <MedalRibbon uid={uid} />}

      <g transform={ribbon ? `translate(0 ${HANG})` : undefined}>
      {/* the eight arms: the four of the cross a little longer than the diagonal ones */}
      {Array.from({ length: 8 }, (_, k) => (
        <g key={k} transform={`translate(${C.x} ${C.y}) rotate(${k * 45})`}>
          <path d={arm(k % 2 ? 88 : 98)} fill={metal} stroke={DARK_GOLD} strokeWidth="1.1" strokeLinejoin="round" />
          <path d={`M-2.4 -66L-0.6 ${-(k % 2 ? 80 : 90)}`} stroke="white" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ))}

      {/* the disc: a raised rim, the engraved ring and the enamel in the middle */}
      <circle cx={C.x} cy={C.y} r="71" fill={metal} stroke={DARK_GOLD} strokeWidth="1.1" />
      <circle cx={C.x} cy={C.y} r="67" fill={concave} />
      <circle cx={C.x} cy={C.y} r="67" fill="none" stroke="white" strokeOpacity=".45" strokeWidth=".8" />
      <g clipPath={`url(#dc${uid})`}>
        <ellipse cx={C.x - 26} cy={C.y - 34} rx="44" ry="17" transform={`rotate(-34 ${C.x - 26} ${C.y - 34})`} fill="white" fillOpacity=".16" />
      </g>
      <circle cx={C.x} cy={C.y} r="53.8" fill="none" stroke={DARK_GOLD} strokeOpacity=".55" strokeWidth=".9" />
      <circle cx={C.x} cy={C.y} r="53" fill="none" stroke="white" strokeOpacity=".4" strokeWidth=".7" />
      {rays}
      {engraved(<textPath href={`#b${uid}`} startOffset="50%">{name}</textPath>, nameSize, nameSpacing, 'stamp-text')}
      <circle cx={C.x - 60.4} cy={C.y} r="1.5" fill={DARK_GOLD} />
      <circle cx={C.x + 60.4} cy={C.y} r="1.5" fill={DARK_GOLD} />

      <circle cx={C.x} cy={C.y} r="47" fill={metal} />
      <circle cx={C.x} cy={C.y} r="44" fill={`url(#e${uid})`} />
      <circle cx={C.x} cy={C.y} r="44" fill="none" stroke="black" strokeOpacity=".3" strokeWidth="1" />
      <ellipse cx={C.x - 14} cy={C.y - 24} rx="26" ry="9" transform={`rotate(-30 ${C.x - 14} ${C.y - 24})`} fill="white" fillOpacity=".13" />
      <g clipPath={`url(#ec${uid})`}>
        {picture ? (
          <image href={picture} x={C.x - 48.2} y={C.y - 48.2} width="96.4" height="96.4" preserveAspectRatio="xMidYMid slice" />
        ) : initial ? (
          <text x={C.x} y={C.y + 15} textAnchor="middle" fontSize="44" fontWeight={800} fill="white" fillOpacity=".92" className="stamp-text">{initial.trim().charAt(0).toUpperCase()}</text>
        ) : (
          <g transform={`translate(${C.x - 48.2} ${C.y - 48.2}) scale(.1206)`}>{EMBLEM[career]()}</g>
        )}
      </g>
      </g>
      {/* the little loop that takes the upper arm into the ring */}
      {ribbon && <rect x="95.5" y="171" width="9" height="14" rx="3.5" fill={metal} stroke={DARK_GOLD} strokeWidth="1" />}
    </svg>
  )
}

/**
 * The insignia of a career by its name (Ingeniería de Sistemas, Bioingeniería…). A career without a drawing of its own (another program of a
 * double one, Microbiología, Arquitectura…) gets the generic medal with its name, as the first career or as the second one.
 */
export default function Insignia({ career, size = 170, ribbon = true }: { career: string; size?: number; ribbon?: boolean }) {
  useCatalogVersion() // the pictures of the insignias are read at sign-in and can change
  const key = careerKey(career)
  return <MedallaBadge career={key} label={key === 'general' && career.trim() ? shortCareer(career) : undefined} size={size} ribbon={ribbon} picture={badgePicture(key)} />
}
