import { useId, useMemo } from 'react'
import { bakedLogoUrl, committeeColour, committeeOf, fileNameMatches, hasFileLogo, logoUrl, type LogoTone } from '../lib/committees'
import { committeeLogoSvg, hexOfColour } from '../lib/committeeLogo'
import { photoUrl } from '../lib/storage'
import { useTheme } from '../lib/theme'

/**
 * The logo of a committee: ONE drawing for ever (public/comites). The golden one is for the people who coordinate the committee, everyone else gets
 * it in the colour of the committee. A logo made in the seal workshop from a picture (`logoPath`) is drawn on the spot over the same template, and the six
 * files are drawn without their name (and the name of the committee written over them) as soon as a committee is renamed: logo and committee carry the same name. It goes on a white background in the light theme and on a black one in the dark theme (`tone` forces one). A
 * committee without a logo (one the coordinator added) shows a ring with its initial. `nameless` leaves the name out, for where it is already written.
 */
export default function CommitteeLogo({ committee, gold = false, size = 96, label, className, tone, nameless = false }: { committee: string; gold?: boolean; size?: number; label?: string; className?: string; tone?: LogoTone; nameless?: boolean }) {
  const [theme] = useTheme()
  const c = committeeOf(committee)
  const name = label ?? `Logo del comité ${c?.name ?? committee}`
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const surface: LogoTone = gold ? 'negro' : (tone ?? (theme === 'dark' ? 'negro' : 'blanco')) // who coordinates always gets the golden one on black
  const art = c?.logoPath ? photoUrl(c.logoPath) : null
  const colour = c ? hexOfColour(committeeColour(c.key, c.ink, c.color)) : null
  const renamed = Boolean(c && hasFileLogo(committee) && !c.logoPath && !fileNameMatches(c)) // the file of the logo carries the old name: the logo without its name is drawn and the name of the committee is written over it
  const drawn = useMemo(() => {
    if (!c) return null
    const ink = gold ? 'gold' : (colour ?? 'gold')
    if (art) return committeeLogoSvg({ art, name: nameless ? '' : c.name, ink, surface, uid }, size)
    if (renamed && !nameless) return committeeLogoSvg({ baked: bakedLogoUrl(c.key, gold, surface), name: c.name, ink, surface, uid }, size)
    return null
  }, [c, art, renamed, gold, colour, surface, uid, size, nameless])
  if (drawn) return <span role="img" aria-label={name} className={`committee-logo ${className ?? ''}`} style={{ flex: 'none', display: 'inline-block', width: size, height: size, lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: drawn }} />
  if (!hasFileLogo(committee)) {
    return (
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={name} className={`committee-logo ${className ?? ''}`} style={{ flex: 'none', color: gold ? 'var(--foil-d)' : committeeColour(committee, c?.ink ?? 1, c?.color) }}>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 5" />
        <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight={800} fill="currentColor" className="stamp-text">{(c?.name ?? committee).charAt(0).toUpperCase()}</text>
      </svg>
    )
  }
  return <img src={(nameless ? bakedLogoUrl : logoUrl)(committee, gold, surface)} width={size} height={size} alt={name} className={`committee-logo ${className ?? ''}`} loading="lazy" decoding="async" style={{ flex: 'none' }} />
}
