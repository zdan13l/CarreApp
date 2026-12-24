import { useId, type CSSProperties } from 'react'
import { assetUrl } from '../lib/seals'

// The seal of the theme MITOLOGÍAS, the general one (the theme of the induction 2710): the coordinator's own drawing — the name and the induction
// inside a rope, the tree of life in the middle and one symbol for each of its five cultures — struck as a medal in gold foil over blue enamel. It
// is the theme's own seal, not a culture's: the cultures keep their drawings of a place. Unlike the stamps of the app it keeps its own colours on
// every page. The picture already carries the gold, the enamel and the relief: the drawing has very fine engraving (the helmet, the sun stone),
// which is lost if it is cut into a one-colour shape and painted again, so only the rim and the shine are drawn here.
export const MYTHOLOGY_SEAL_FILE = 'mitologias-oro.webp'

// the same gold as the medals of the insignias (variables of the design system, which the PDF defines too)
const RIM = ['var(--foil-b)', 'var(--foil-c)', 'var(--foil-b)', 'var(--foil-c)', 'var(--foil-d)', 'var(--foil-a)']

export default function MythologySeal({ size = 96, label = 'Sello de la temática Mitologías' }: { size?: number; label?: string }) {
  const uid = useId().replace(/:/g, '')
  const [foil, sheen, disc] = ['foil', 'sheen', 'disc'].map((part) => `myth-${part}-${uid}`)
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} style={{ flex: 'none' }}>
      <defs>
        <linearGradient id={foil} gradientUnits="userSpaceOnUse" x1="14" y1="6" x2="86" y2="96">
          {RIM.map((colour, k) => <stop key={k} offset={k / (RIM.length - 1)} style={{ stopColor: colour } as CSSProperties} />)}
        </linearGradient>
        <linearGradient id={sheen} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.14" />
          <stop offset="0.45" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <clipPath id={disc}>
          <circle cx="50" cy="50" r="48.5" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="49.8" fill={`url(#${foil})`} />
      <image href={assetUrl(MYTHOLOGY_SEAL_FILE)} x="-0.95" y="-0.95" width="101.9" height="101.9" clipPath={`url(#${disc})`} />
      <circle cx="50" cy="50" r="48.5" fill={`url(#${sheen})`} />
    </svg>
  )
}
