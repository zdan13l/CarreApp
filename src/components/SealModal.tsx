import { X } from 'lucide-react'
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useScrollLock } from '../lib/scrollLock'

/**
 * The pop-up window of the seal workshop: the editor of ONE seal over the dimmed page (a sheet from the bottom on a phone). The head always says
 * what the seal is for (`eyebrow`), its name and one line (a generation: the semester it entered), with the X to leave; Escape and the dimmed
 * background leave too, and nothing is saved until the editor's own button is pressed.
 */
export default function SealModal({
  eyebrow,
  title,
  subtitle,
  accent,
  compact = false,
  className,
  backdropClassName,
  closeLabel = 'Cerrar sin guardar',
  onClose,
  children,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  accent?: string
  compact?: boolean // a narrow window: a seal seen big, not its editor
  className?: string
  backdropClassName?: string
  closeLabel?: string
  onClose: () => void
  children: ReactNode
}) {
  const id = useId()
  const close = useRef<HTMLButtonElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useScrollLock(true)

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      // a confirmation over this window (DialogHost) takes its own Escape
      // and only the window on top answers (a picker opened over an editor)
      if (e.key !== 'Escape' || document.querySelector('.dialog-backdrop')) return
      const windows = document.querySelectorAll('.seal-modal-backdrop')
      if (windows[windows.length - 1] === backdrop.current) closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      before?.focus?.()
    }
  }, [])

  // drawn on <body>: inside the panel a parent with its own layer (the floating menu, the page turns) would keep it under the page
  const content = (
    <div ref={backdrop} className={`seal-modal-backdrop${backdropClassName ? ` ${backdropClassName}` : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`seal-modal${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={`${id}t`} style={accent ? ({ ['--accent' as string]: accent } as CSSProperties) : undefined}>
        <header className="seal-modal-head">
          <div className="seal-modal-title">
            <span className="seal-modal-eyebrow">{eyebrow}</span>
            <h2 id={`${id}t`}>{title}</h2>
            {subtitle && <small>{subtitle}</small>}
          </div>
          <button ref={close} type="button" className="ghost danger icon-btn seal-modal-close" onClick={onClose} aria-label={closeLabel}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="seal-modal-body">{children}</div>
      </div>
    </div>
  )
  return typeof document === 'undefined' ? content : createPortal(content, document.body) // (rendered on the server by the tests: in place)
}
