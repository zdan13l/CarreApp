import type { ReactNode } from 'react'
import { committeeOf } from '../lib/committees'

// The GENERAL SYMBOL of each committee: one drawing in one ink, with no ring and no words, the same in every induction. It is not a seal: the
// seals are made for each induction in its theme (see CommitteeSeal); this is what the committee IS, to make it known in the passport.
//   Meraki      a butterfly, the soul: the committee of the inductors for the inductors
//   Carrera     a route that ends in a flag: learning the university by competing
//   Conzumo     a glass and a die: the party, the excess and the bet, and the choice that is always yours
//   Clausura    a jacket on its hanger: the inductors who leave their jacket and close their stage
//   Caos        a network of people around one: nobody works alone, there is a support network
//   Bienvenida  its symbol is still to be made: a dashed ring with its initial waits for it
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const F = { fill: 'currentColor', stroke: 'none' } as const

function Meraki() {
  return (
    <>
      <path {...S} d="M50 46C40 20 14 18 14 35C14 47 30 53 50 50Z" />
      <path {...S} d="M50 46C60 20 86 18 86 35C86 47 70 53 50 50Z" />
      <path {...S} d="M50 53C34 54 20 62 24 74C28 85 44 77 50 60Z" />
      <path {...S} d="M50 53C66 54 80 62 76 74C72 85 56 77 50 60Z" />
      <circle {...F} cx="28" cy="34" r="3.4" />
      <circle {...F} cx="72" cy="34" r="3.4" />
      <circle {...F} cx="36" cy="72" r="2.6" />
      <circle {...F} cx="64" cy="72" r="2.6" />
      <ellipse {...F} cx="50" cy="52" rx="3" ry="15" />
      <path {...S} strokeWidth={2.4} d="M50 38Q46 26 38 22M50 38Q54 26 62 22" />
    </>
  )
}

function Carrera() {
  return (
    <>
      <path {...S} strokeDasharray="1 7" strokeWidth={4} d="M20 84C36 66 16 58 34 48S62 54 66 36" />
      <circle {...F} cx="20" cy="84" r="5" />
      <path {...S} d="M66 36V12" />
      <path {...F} d="M66 12L88 19L66 27Z" />
      <path {...S} strokeWidth={2.4} d="M56 36H76" />
    </>
  )
}

function Conzumo() {
  return (
    <>
      <path {...S} d="M16 22H66L41 52Z" />
      <path {...S} strokeWidth={2.4} d="M26 31H56" />
      <path {...S} d="M41 52V76M29 78H53" />
      <rect {...S} x="60" y="56" width="26" height="26" rx="5" />
      <circle {...F} cx="67" cy="63" r="2.6" />
      <circle {...F} cx="73" cy="69" r="2.6" />
      <circle {...F} cx="79" cy="75" r="2.6" />
    </>
  )
}

function Clausura() {
  return (
    <>
      <path {...S} d="M50 36V30C50 25 58 25 58 18C58 12 47 12 47 18" />
      <path {...S} d="M20 48L50 34L80 48" />
      <path {...S} d="M30 50L23 58L27 88H73L77 58L70 50L58 56L50 68L42 56Z" />
      <path {...S} strokeWidth={2.4} d="M50 68V88" />
      <circle {...F} cx="50" cy="76" r="2" />
    </>
  )
}

const NODES = Array.from({ length: 5 }, (_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180
  return [50 + 33 * Math.cos(a), 50 + 33 * Math.sin(a)] as const
})
function Caos() {
  return (
    <>
      <path {...S} strokeWidth={2} strokeDasharray="1 5" d={`M${NODES.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`} />
      {NODES.map(([x, y], i) => (
        <g key={i}>
          <path {...S} strokeWidth={2.4} d={`M50 50L${x.toFixed(1)} ${y.toFixed(1)}`} />
          <circle {...F} cx={x.toFixed(1)} cy={(y - 3).toFixed(1)} r="4.4" />
          <path {...S} strokeWidth={3} d={`M${(x - 6.4).toFixed(1)} ${(y + 8).toFixed(1)}Q${x.toFixed(1)} ${(y + 1.4).toFixed(1)} ${(x + 6.4).toFixed(1)} ${(y + 8).toFixed(1)}`} />
        </g>
      ))}
      <circle {...F} cx="50" cy="50" r="7.6" />
    </>
  )
}

const ART: Record<string, () => ReactNode> = { meraki: Meraki, carrera: Carrera, conzumo: Conzumo, clausura: Clausura, caos: Caos }

/** The nodes of the general symbol of a committee (to put it inside a ring), or null when it has none yet. */
export const symbolNodes = (committee: string): ReactNode => (committee in ART ? ART[committee]() : null)

/** Whether a committee already has its general symbol (Bienvenida is still pending: it shows a placeholder). */
export const hasSymbol = (committee: string) => committee in ART

export default function CommitteeSymbol({ committee, size = 84, color, label }: { committee: string; size?: number; color?: string; label?: string }) {
  const c = committeeOf(committee)
  const Art = ART[committee]
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label ?? `Símbolo del comité ${c?.name ?? committee}`} style={{ flex: 'none', color: color ?? (c ? `var(--ink-${c.ink})` : 'currentColor') }}>
      {Art ? (
        <Art />
      ) : (
        <>
          <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 6" strokeLinecap="round" />
          <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight={800} fill="currentColor" className="stamp-text">{(c?.name ?? committee).charAt(0).toUpperCase()}</text>
        </>
      )}
    </svg>
  )
}
