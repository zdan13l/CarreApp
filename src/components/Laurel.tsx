import { useId, type CSSProperties } from 'react'

// The laurel wreath round the seal of the letter of everybody (screen and PDF): two arms of gold-foil leaves that meet at the foot and stay open
// on top. The seal it holds is 112 of its 200 units wide.
const FOIL = ['var(--foil-a)', 'var(--foil-b)', 'var(--foil-c)', 'var(--foil-d)']

export default function Laurel({ size = 200 }: { size?: number }) {
  const id = `laurel${useId().replace(/:/g, '')}`
  const leaf = (angle: number, radius: number, tilt: number) => {
    const x = +(radius * Math.cos(angle)).toFixed(2)
    const y = +(radius * Math.sin(angle)).toFixed(2)
    return <ellipse key={`${radius} ${x} ${y}`} cx={x} cy={y} rx="10" ry="3.8" transform={`rotate(${((angle * 180) / Math.PI + 90 + tilt).toFixed(1)} ${x} ${y})`} fill={`url(#${id})`} />
  }
  const arm = (side: 1 | -1) => {
    const end = Math.PI / 2 + side * 2.7
    return (
      <g>
        <path d={`M0 77A77 77 0 0 ${side > 0 ? 1 : 0} ${(77 * Math.cos(end)).toFixed(2)} ${(77 * Math.sin(end)).toFixed(2)}`} fill="none" stroke={`url(#${id})`} strokeWidth="1.6" />
        {Array.from({ length: 11 }, (_, i) => {
          const angle = Math.PI / 2 + side * (0.28 + i * 0.235)
          return [leaf(angle, 83, -32 * side), leaf(angle + side * 0.09, 72, 34 * side)]
        })}
      </g>
    )
  }
  return (
    <svg viewBox="-100 -100 200 200" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="-90" y1="-90" x2="90" y2="90">
          {FOIL.map((colour, i) => <stop key={i} offset={i / (FOIL.length - 1)} style={{ stopColor: colour } as CSSProperties} />)}
        </linearGradient>
      </defs>
      {arm(1)}
      {arm(-1)}
    </svg>
  )
}
