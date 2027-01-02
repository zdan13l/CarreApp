import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent } from 'react'
import { fromDom, richHtml } from '../lib/richText'

// Where a letter is written: the words show their bold, italic and underline while they are typed. The buttons (and Ctrl+B, I, U) use the
// editing commands of the browser; what is saved is the marked text of lib/richText, never HTML. Pasting brings only the words.
// one capsule with the three, each letter drawn with its own format
const TOOLS = [
  { command: 'bold', label: 'Negrilla', letter: 'B' },
  { command: 'italic', label: 'Cursiva', letter: 'I' },
  { command: 'underline', label: 'Subrayado', letter: 'U' },
] as const

type Command = (typeof TOOLS)[number]['command']

export default function RichEditor({ value, onChange, label, placeholder, readOnly = false, autoFocus = false }: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  readOnly?: boolean
  autoFocus?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const written = useRef<string | null>(null) // what the box holds: it is only redrawn when the value comes from outside
  const armed = useRef<Partial<Record<Command, boolean>>>({}) // chosen before writing: kept until the first letter is typed
  const [on, setOn] = useState<Command[]>([])
  const show = () => setOn(TOOLS.map((t) => t.command).filter((c) => document.queryCommandState(c)))

  useLayoutEffect(() => {
    if (!box.current || value === written.current) return
    box.current.innerHTML = richHtml(value)
    written.current = value
  }, [value])

  useEffect(() => {
    const el = box.current
    if (!el) return
    if (autoFocus) {
      el.focus()
      const selection = window.getSelection()
      selection?.selectAllChildren(el)
      selection?.collapseToEnd()
    }
    // the buttons show the format where the caret is
    const read = () => {
      if (el.contains(window.getSelection()?.anchorNode ?? null)) show()
    }
    document.addEventListener('selectionchange', read)
    return () => document.removeEventListener('selectionchange', read)
  }, [autoFocus])

  const emit = () => {
    if (!box.current) return
    const next = fromDom(box.current)
    written.current = next
    onChange(next)
  }

  const format = (command: Command) => {
    const el = box.current
    const selection = window.getSelection()
    if (!el || !selection) return
    const inside = el.contains(selection.anchorNode)
    el.focus()
    if (!inside) {
      // writing goes on after what is there, not before it
      selection.selectAllChildren(el)
      selection.collapseToEnd()
    }
    document.execCommand('styleWithCSS', false, 'false') // tags, not inline styles
    document.execCommand(command)
    if (selection.isCollapsed) armed.current[command] = document.queryCommandState(command)
    show()
    emit()
  }

  // tapping where to write moves the caret and the browser forgets what was chosen: it is put back
  const keep = () => {
    const chosen = Object.entries(armed.current) as [Command, boolean][]
    if (!chosen.length || !window.getSelection()?.isCollapsed) return
    for (const [command, wanted] of chosen) if (document.queryCommandState(command) !== wanted) document.execCommand(command)
    show()
  }

  const paste = (e: ClipboardEvent) => {
    e.preventDefault()
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
  }

  return (
    <div className="rich">
      <div className="rich-tools" role="toolbar" aria-label="Formato del texto">
        {TOOLS.map(({ command, label: name, letter }) => (
          // pressing a button must not take the selection away from the words
          <button key={command} type="button" className={`rich-tool rich-${command} gilded`} aria-label={name} title={name} aria-pressed={on.includes(command)} disabled={readOnly} onMouseDown={(e) => e.preventDefault()} onClick={() => format(command)}>
            <span aria-hidden="true">{letter}</span>
          </button>
        ))}
      </div>
      <div
        ref={box}
        className="rich-box"
        contentEditable={!readOnly}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        aria-readonly={readOnly || undefined}
        tabIndex={0}
        data-placeholder={placeholder}
        data-empty={value === '' || undefined}
        onInput={() => {
          armed.current = {}
          emit()
        }}
        onClick={keep}
        onBlur={() => {
          armed.current = {}
          setOn([])
        }}
        onPaste={paste}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  )
}
