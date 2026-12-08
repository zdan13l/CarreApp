import type { CSSProperties, ReactNode } from 'react'

/**
 * One seal of the workshop as a card, like the ones of Comités and Generaciones: the seal big in the middle, its name and one line of what it is, and
 * the button that opens its editor. In the workshop (`popup`) the editor opens in a pop-up (SealModal); elsewhere (Bases) an open card takes the whole
 * row (the seal, the name and the button on one line, the editor under them).
 */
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
}) {
  return (
    <li className={`card seal-card${open ? ' open' : ''}`} style={accent}>
      <div className="seal-card-art">{art}</div>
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
    </li>
  )
}
