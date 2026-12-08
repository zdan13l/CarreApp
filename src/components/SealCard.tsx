import { Maximize2 } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import SealModal from './SealModal'

/**
 * One seal of the workshop as a card, like the ones of Comités and Generaciones: the seal big in the middle, its name and one line of what it is, and
 * the button that opens its editor. In the workshop (`popup`) the editor opens in a pop-up (SealModal); elsewhere (Bases) an open card takes the whole
 * row (the seal, the name and the button on one line, the editor under them). With `zoom`, tapping the seal opens it big in a pop-up, with the same
 * button to edit it.
 */
export interface SealZoom {
  art: ReactNode // the same seal, drawn big
  eyebrow: string // what it is for: «Sello de la subtemática»
  subtitle?: string
  color?: string // the colour of the top edge of the window
}

export default function SealCard({
  art,
  eyebrow,
  title,
  note,
  extra,
  accent,
  action,
  open = false,
  popup = false,
  disabled = false,
  onToggle,
  children,
  zoom,
}: {
  art: ReactNode
  eyebrow?: string // a line over the name: the carrera it belongs to, when seals of several are shown together
  title: string
  note?: string // none: nothing more to say than the seal and its name
  extra?: ReactNode // a row under the note (the chips of what is done and what is missing)
  accent?: CSSProperties
  action?: string // the label of the button; none: a seal that is not edited here
  open?: boolean
  popup?: boolean // the button opens the editor in a pop-up (the seal workshop), not under the card
  disabled?: boolean
  onToggle?: () => void
  children?: ReactNode // the editor, shown when the card is open
  zoom?: SealZoom
}) {
  const [big, setBig] = useState(false)
  return (
    <li className={`card seal-card${open ? ' open' : ''}`} style={accent}>
      {zoom ? (
        <button type="button" className="seal-card-art seal-card-zoom" aria-haspopup="dialog" aria-label={`Ver en grande el sello de ${title}`} title="Ver en grande" onClick={() => setBig(true)}>
          {art}
          <span className="seal-card-zoom-hint" aria-hidden="true"><Maximize2 size={14} /></span>
        </button>
      ) : (
        <div className="seal-card-art">{art}</div>
      )}
      <div className="seal-card-info">
        {eyebrow && <span className="seal-card-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {note && <small className="muted">{note}</small>}
        {extra}
      </div>
      {action && onToggle && (
        <button type="button" className="ghost seal-card-action" disabled={disabled} onClick={onToggle} {...(popup ? { 'aria-haspopup': 'dialog' as const } : { 'aria-expanded': open })}>{action}</button>
      )}
      {open && children && <div className="seal-card-editor">{children}</div>}
      {big && zoom && (
        <SealModal eyebrow={zoom.eyebrow} title={title} subtitle={zoom.subtitle} accent={zoom.color} compact closeLabel="Cerrar" onClose={() => setBig(false)}>
          <div className="seal-zoom">
            <div className="seal-zoom-art">{zoom.art}</div>
            {note && <p className="muted">{note}</p>}
            <div className="seal-zoom-actions">
              <button type="button" className="ghost" onClick={() => setBig(false)}>Cerrar</button>
              {action && onToggle && !disabled && (
                <button type="button" className={/^borrar/i.test(action) ? 'ghost danger' : 'seal-save'} onClick={() => { setBig(false); onToggle() }}>{action}</button>
              )}
            </div>
          </div>
        </SealModal>
      )}
    </li>
  )
}
