import { isPictureSignature, SIGNATURE_HEIGHT, SIGNATURE_WIDTH } from '../lib/passportWords'

// A signature in the colour of the text around it: the stroke drawn on the screen, or the ink of a picture used as a mask (so it also reads on
// the dark theme).
export default function Signature({ data, name }: { data: string; name?: string | null }) {
  const label = name ? `Firma de ${name}` : 'Firma'
  if (isPictureSignature(data)) return <span className="signature signature-picture" role="img" aria-label={label} style={{ WebkitMaskImage: `url(${data})`, maskImage: `url(${data})` }} />
  return (
    <svg className="signature" viewBox={`0 0 ${SIGNATURE_WIDTH} ${SIGNATURE_HEIGHT}`} role="img" aria-label={label}>
      <path d={data} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
