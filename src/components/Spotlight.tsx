import { X } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

export type SpotlightPiece = {
  /** What is being shown, for a screen reader: the dialog has no written title of its own. */
  label: string
  /** A medal hangs on the velvet of its case and swings once; a seal is stamped on a round of paper, where its ink reads. */
  kind: 'medal' | 'seal' | 'person'
  piece: ReactNode
}

// A medal, a seal or a person of the passport opened big: nothing but the piece and a red button to close it. Tapping around it closes it too.
// A person comes as their photo, their name and what they study.
export default function Spotlight({ label, kind, piece, style, onClose }: SpotlightPiece & { style?: CSSProperties; onClose: () => void }) {
  return (
    <div className="spotlight" style={style} role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <div className={`spotlight-piece ${kind}`} onClick={(e) => e.stopPropagation()}>
        {piece}
      </div>
      <button type="button" className="spotlight-close" onClick={onClose} autoFocus>
        <X size={20} aria-hidden="true" />
        Cerrar
      </button>
    </div>
  )
}
