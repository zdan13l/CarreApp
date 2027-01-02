import { useId, type CSSProperties } from 'react'
import { assetUrl } from '../lib/seals'
import { isMythology, themeOf } from '../lib/themes'

// The seal of the theme MITOLOGÍAS, the general one (the theme of the induction 2710): the coordinator's own drawing — the name and the induction
// inside a rope, the tree of life in the middle and one symbol for each of its five cultures — struck as a medal in gold foil over blue enamel. It
// stands for the whole theme; each of its five subthemes has a medal of its own made from this same picture (below). Unlike the stamps of the app
// they keep their own colours on every page. The picture already carries the gold, the enamel and the relief: the drawing has very fine engraving (the helmet, the sun stone),
// which is lost if it is cut into a one-colour shape and painted again, so only the rim and the shine are drawn here.
export const MYTHOLOGY_SEAL_FILE = 'mitologias-oro.webp'

// The medal of each of its five subthemes: the frame of the seal of the theme with its own name, and its symbol of that seal large. The name is
// painted in the picture, so a subtheme the coordi renamed goes back to the ring stamp.
const SUBTHEME_MEDALS: Record<string, string> = { nordica: 'Nórdica', griega: 'Griega', mexicana: 'Mexicana', china: 'China', egipcia: 'Egipcia' }
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

/** The picture of the medal of a subtheme of Mitologías, or null when that theme or that name has none. */
export function subthemeMedalFile(theme: string | null | undefined, culture: string): string | null {
  const t = themeOf(theme)
  const name = SUBTHEME_MEDALS[culture]
  if (!name || !isMythology(t)) return null
  return t.cultures.some((c) => c.key === culture && plain(c.name) === plain(name)) ? `subtemas/${culture}.webp` : null
}

/** The symbol of that medal alone, cut out to be the watermark of the sheets of its subtheme (white where there is gold): only where the medal is. */
export function subthemeSymbolFile(theme: string | null | undefined, culture: string): string | null {
  return subthemeMedalFile(theme, culture) ? `subtemas/simbolo-${culture}.webp` : null
}

// the wax of an envelope is the size of a thumbnail: a symbol too engraved to be read there has a simpler drawing of its own
const WAX_SYMBOLS: Record<string, string> = { mexicana: 'subtemas/lacre-mexicana.svg' }

/** The symbol pressed into the wax of the letters of a subtheme. */
export function subthemeWaxFile(theme: string | null | undefined, culture: string): string | null {
  const symbol = subthemeSymbolFile(theme, culture)
  return symbol && (WAX_SYMBOLS[culture] ?? symbol)
}

// the same gold as the medals of the insignias (variables of the design system, which the PDF defines too)
const RIM = ['var(--foil-b)', 'var(--foil-c)', 'var(--foil-b)', 'var(--foil-c)', 'var(--foil-d)', 'var(--foil-a)']

export default function MythologySeal({ size = 96, label = 'Sello de la temática Mitologías', file = MYTHOLOGY_SEAL_FILE }: { size?: number; label?: string; file?: string }) {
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
      <image href={assetUrl(file)} x="-0.95" y="-0.95" width="101.9" height="101.9" clipPath={`url(#${disc})`} />
      <circle cx="50" cy="50" r="48.5" fill={`url(#${sheen})`} />
    </svg>
  )
}
