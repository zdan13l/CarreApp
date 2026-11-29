import { committeeColour, committeeOf, hasLogo, logoUrl, type LogoTone } from '../lib/committees'
import { useTheme } from '../lib/theme'

/**
 * The logo of a committee: ONE drawing for ever (public/comites). The golden one is for the people who coordinate the committee, everyone else gets
 * it in the colour of the committee. It goes on a white background in the light theme and on a black one in the dark theme (`tone` forces one). A
 * committee without a logo (one the coordinator added) shows a ring with its initial.
 */
export default function CommitteeLogo({ committee, gold = false, size = 96, label, className, tone }: { committee: string; gold?: boolean; size?: number; label?: string; className?: string; tone?: LogoTone }) {
  const [theme] = useTheme()
  const c = committeeOf(committee)
  const name = label ?? `Logo del comité ${c?.name ?? committee}`
  if (!hasLogo(committee)) {
    return (
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={name} className={`committee-logo ${className ?? ''}`} style={{ flex: 'none', color: gold ? 'var(--foil-d)' : committeeColour(committee, c?.ink ?? 1, c?.color) }}>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 5" />
        <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight={800} fill="currentColor" className="stamp-text">{(c?.name ?? committee).charAt(0).toUpperCase()}</text>
      </svg>
    )
  }
  return <img src={logoUrl(committee, gold, tone ?? (theme === 'dark' ? 'negro' : 'blanco'))} width={size} height={size} alt={name} className={`committee-logo ${className ?? ''}`} loading="lazy" decoding="async" style={{ flex: 'none' }} />
}
