import { useId } from 'react'

// The seal of the theme MITOLOGÍAS, the general one (the theme of the induction 2710): a ring with its name, a five-pointed star for its five
// cultures (nórdica, griega, mexicana, china and egipcia) with a sun in the middle. It is the theme's own seal, not a culture's: the cultures
// keep their drawings of a place. Drawn in one ink like the stamps of the app.
const rad = (d: number) => (d * Math.PI) / 180
const polar = (r: number, deg: number): [number, number] => [50 + r * Math.cos(rad(deg)), 50 + r * Math.sin(rad(deg))]

export default function MythologySeal({ size = 96, color = 'var(--ink-4)', label = 'Sello de la temática Mitologías' }: { size?: number; color?: string; label?: string }) {
  const uid = useId().replace(/:/g, '')
  const star = Array.from({ length: 10 }, (_, i) => polar(i % 2 ? 11.5 : 25, -90 + i * 36))
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} style={{ color, flex: 'none' }}>
      <defs>
        <path id={`mt${uid}`} d="M19 50A31 31 0 0 1 81 50" fill="none" />
        <path id={`mb${uid}`} d="M13 50A37 37 0 0 0 87 50" fill="none" />
      </defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="50" cy="50" r="41.4" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="50" cy="50" r="27.4" fill="none" stroke="currentColor" strokeWidth="1" />
      <text fontSize="7.6" fontWeight="800" letterSpacing="1.1" textAnchor="middle" fill="currentColor" className="stamp-text">
        <textPath href={`#mt${uid}`} startOffset="50%">MITOLOGÍAS</textPath>
      </text>
      <text fontSize="5" fontWeight="700" letterSpacing=".5" textAnchor="middle" fill="currentColor" className="stamp-mono">
        <textPath href={`#mb${uid}`} startOffset="50%">DIOSES · HÉROES · LEYENDAS</textPath>
      </text>
      <path d={`M${star.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="6.4" style={{ fill: 'var(--seal-paper, var(--surface))' }} />
      <circle cx="50" cy="50" r="3.2" fill="currentColor" />
      {Array.from({ length: 5 }, (_, i) => polar(31, -54 + i * 72)).map(([x, y], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.6" fill="currentColor" />)}
    </svg>
  )
}
