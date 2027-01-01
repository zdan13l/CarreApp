import { useId } from 'react'
import { CultureIcon } from './CultureEmblem'
import { subthemeSymbolFile } from './MythologySeal'
import { CultureSeal } from './Seals'
import { sealOverride, eventOfTheme } from '../lib/eventSealStore'
import { assetUrl } from '../lib/seals'
import { cultureOf, themeOf, type CultureKey } from '../lib/themes'

// The welcome stamp, the first of a passport: a medal with a scalloped edge in the ink of the subtheme, its symbol large in the middle (the simple
// drawing of the culture in a theme without one) and a band with the induction, like the band of the base stamps. One SVG for the screen and the PDF.
const point = (radius: number, angle: number) => `${(50 + radius * Math.cos(angle)).toFixed(2)} ${(50 + radius * Math.sin(angle)).toFixed(2)}`
const SCALLOPS = 44
const EDGE =
  `M${point(47, 0)}` +
  Array.from({ length: SCALLOPS }, (_, i) => `Q${point(51, ((i + 0.5) * 2 * Math.PI) / SCALLOPS)} ${point(47, ((i + 1) * 2 * Math.PI) / SCALLOPS)}`).join('') +
  'Z'
const star = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const reach = i % 2 ? r * 0.42 : r
    return `${i ? 'L' : 'M'}${(x + reach * Math.cos(angle)).toFixed(2)} ${(y + reach * Math.sin(angle)).toFixed(2)}`
  }).join('') + 'Z'

export default function EntryMedal({ culture, theme, term, size = 108, tilt = -5 }: { culture: CultureKey; theme: string; term: string; size?: number; tilt?: number }) {
  const uid = useId().replace(/:/g, '')
  const c = cultureOf(theme, culture)
  // a seal the carrera made for this subtheme is still the one that shows
  if (sealOverride(eventOfTheme(theme), 'subtheme', culture)) {
    return <CultureSeal culture={culture} theme={theme} top="Bienvenida" bottom={`${term} · ${themeOf(theme).name}`} size={size} tilt={tilt} />
  }
  const symbol = subthemeSymbolFile(theme, culture)
  const band = `PUJ · ${term}`.toUpperCase()
  return (
    <span className={`seal entry-medal culture-${c.key}`} style={{ width: size, height: size, transform: `rotate(${tilt}deg)` }} role="img" aria-label={`Bienvenida a la inducción ${term}`}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        <defs>
          <path id={`mt${uid}`} d="M14 50A36 36 0 0 1 86 50" fill="none" />
          <path id={`mb${uid}`} d="M9.4 50A40.6 40.6 0 0 0 90.6 50" fill="none" />
        </defs>
        <g fill="none" stroke="currentColor">
          <path d={EDGE} strokeWidth="1.6" />
          <circle cx="50" cy="50" r="44" strokeWidth="2.4" />
          <circle cx="50" cy="50" r="32.5" strokeWidth=".8" />
        </g>
        <g fill="currentColor" stroke="none">
          <path d={star(11.8, 50, 2.6)} />
          <path d={star(88.2, 50, 2.6)} />
          <text fontSize="5.6" fontWeight="800" letterSpacing=".7" textAnchor="middle" className="stamp-text">
            <textPath href={`#mt${uid}`} startOffset="50%">BIENVENIDA A LA INDUCCIÓN</textPath>
          </text>
          <text fontSize="4.1" fontWeight="800" letterSpacing=".45" textAnchor="middle" className="stamp-text">
            <textPath href={`#mb${uid}`} startOffset="50%">PONTIFICIA UNIVERSIDAD JAVERIANA</textPath>
          </text>
        </g>
        {symbol ? (
          <>
            <mask id={`ms${uid}`} maskUnits="userSpaceOnUse" x="27" y="18.5" width="46" height="46">
              <image href={assetUrl(symbol)} x="27" y="18.5" width="46" height="46" />
            </mask>
            <rect x="27" y="18.5" width="46" height="46" fill="currentColor" mask={`url(#ms${uid})`} />
          </>
        ) : (
          <g className="seal-emblem" transform="translate(50 41.5) scale(.46) translate(-50 -50)">
            <CultureIcon culture={c.key} />
          </g>
        )}
        <rect x="23" y="64" width="54" height="13" rx="1.5" fill="currentColor" strokeWidth="1.2" style={{ stroke: 'var(--seal-paper)' }} />
        <text x="50" y="73.6" textAnchor="middle" fontSize={Math.min(9, 80 / band.length)} fontWeight="900" letterSpacing="1.2" className="stamp-text" style={{ fill: 'var(--seal-paper)' }}>
          {band}
        </text>
      </svg>
    </span>
  )
}
