import { assetUrl, generationPicture, sealedGenerationsOf, type GenerationLogo } from '../lib/seals'
import EventSealView from './EventSealView'
import ShapeSeal from './InkSeals'

// The seal of a generation (Peluches, Barbies, Champiñones, Textiles…). The generations are permanent and global: each brings the seal the app
// made for it (a picture turned into ink inside a silhouette of its own) until the coordi edits it (shape, colour, picture). A person who entered
// twice ("Barbies / Minichips") gets a seal for each generation. Returns null when none of them has a seal yet.
// A generation may bring a whole LOGO instead (Minichips): it is drawn as it is, with no silhouette around it; `wide` lets it be wider than
// `size`, where there is room for it (it is an oval: at the width of the others it would look much smaller than them).
const WIDE = 1.38
/** The logo a generation brings, as it is (also for the workshop, which shows it even when a saved seal hides it everywhere else). */
export function LogoSeal({ logo, name, size, wide = false }: { logo: GenerationLogo; name: string; size: number; wide?: boolean }) {
  const w = Math.round(100 * logo.ratio)
  return (
    <span className="logo-seal" style={{ width: Math.round(wide ? Math.min(size * WIDE, size * 1.1 * logo.ratio) : Math.min(size, size * logo.ratio)), aspectRatio: String(logo.ratio) }} role="img" aria-label={`Sello de la generación ${name}`}>
      <svg viewBox={`0 0 ${w} 100`} width="100%" height="100%" aria-hidden="true">
        <image href={assetUrl(logo.file)} width={w} height="100" preserveAspectRatio="xMidYMid meet" />
      </svg>
    </span>
  )
}
export default function GenerationSeals({ generation, size = 104, wide = false }: { generation: string | null | undefined; size?: number; wide?: boolean }) {
  const known = sealedGenerationsOf(generation)
  if (known.length === 0) return null
  return (
    <>
      {known.map((g, i) =>
        g.shape ? (
          <span key={g.key} style={{ display: 'inline-block', transform: `rotate(${i % 2 ? 4 : -3}deg)`, lineHeight: 0 }}>
            <EventSealView shape={g.shape} color={g.color ?? 'currentColor'} imageUrl={generationPicture(g)} initial={g.name} size={size} label={`Sello de la generación ${g.name}`} />
          </span>
        ) : g.logo ? (
          <LogoSeal key={g.key} logo={g.logo} name={g.name} size={size} wide={wide} />
        ) : (
          <ShapeSeal
            key={g.key}
            kind={g.kind!}
            ink={g.ink}
            size={size}
            tilt={i % 2 ? 4 : -3}
            label={`Sello de la generación ${g.name}`}
            bottom={g.term ? `${g.name.toUpperCase()} · ${g.term}` : g.name.toUpperCase()}
            source={g.source}
            art={g.key === 'textiles' ? 'spool' : undefined}
          />
        ),
      )}
    </>
  )
}
