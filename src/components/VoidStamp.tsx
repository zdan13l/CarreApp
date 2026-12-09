import { useId } from 'react'

// The round immigration stamp over a pass that no longer travels: the carrera around the ring and the word across it, as the seals of the bases
// carry their name on a band. Red ink, set down slightly crooked.
export default function VoidStamp({ eventName }: { eventName: string }) {
  const ring = useId()
  const around = `${eventName} · No participa · ${eventName} · No participa · `.toUpperCase()
  return (
    <svg className="void-stamp" viewBox="-6 -6 172 172" role="img" aria-label="Deshabilitado">
      <defs>
        <path id={ring} d="M80 80 m-54 0 a54 54 0 1 1 108 0 a54 54 0 1 1 -108 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="80" cy="80" r="74" strokeWidth="3.5" />
        <circle cx="80" cy="80" r="66.5" strokeWidth="1.2" />
        <circle cx="80" cy="80" r="45" strokeWidth="1.2" strokeDasharray="3 3" />
      </g>
      <text className="void-stamp-ring" fill="currentColor">
        <textPath href={`#${ring}`} textLength="336" lengthAdjust="spacing">{around}</textPath>
      </text>
      <rect className="void-stamp-band" x="-3" y="65" width="166" height="30" rx="3" stroke="currentColor" strokeWidth="2.5" />
      <text className="void-stamp-word" x="80" y="86" textAnchor="middle" textLength="148" lengthAdjust="spacingAndGlyphs" fill="currentColor">DESHABILITADO</text>
    </svg>
  )
}
