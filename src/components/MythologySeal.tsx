import { InkPicture } from './InkSeals'

// The seal of the theme MITOLOGÍAS, the general one (the theme of the induction 2710): a ring with its name and the induction, the tree of life
// in the middle and one symbol for each of its five cultures — nórdica (Mjölnir), griega (the column), mexicana (the sun stone), china (the
// dragon) and egipcia (the eye of Horus). It is the theme's own seal, not a culture's: the cultures keep their drawings of a place. The picture
// is already one ink (white where there is ink, transparent elsewhere), like the stamps of the app, so it takes the colour of whoever draws it.
export const MYTHOLOGY_SEAL_FILE = 'ink/mitologias.png'

export default function MythologySeal({ size = 96, color = 'var(--ink-4)', label = 'Sello de la temática Mitologías' }: { size?: number; color?: string; label?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} style={{ color, flex: 'none' }}>
      <InkPicture source={{ file: MYTHOLOGY_SEAL_FILE }} box={[0, 0, 100, 100]} fill="currentColor" />
    </svg>
  )
}
