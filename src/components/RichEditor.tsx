import { Bold, Italic, Underline } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent } from 'react'
import { fromDom, richHtml } from '../lib/richText'

// Where a letter is written: the words show their bold, italic and underline while they are typed. The buttons (and Ctrl+B, I, U) use the
// editing commands of the browser; what is saved is the marked text of lib/richText, never HTML. Pasting brings only the words.
const TOOLS = [
  { command: 'bold', label: 'Negrilla', Icon: Bold },
  { command: 'italic', label: 'Cursiva', Icon: Italic },
  { command: 'underline', label: 'Subrayado', Icon: Underline },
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
  const [on, setOn] = useState<Command[]>([])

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
      if (!el.contains(window.getSelection()?.anchorNode ?? null)) return
      setOn(TOOLS.map((t) => t.command).filter((c) => document.queryCommandState(c)))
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
    box.current?.focus()
    document.execCommand('styleWithCSS', false, 'false') // tags, not inline styles
    document.execCommand(command)
    setOn(TOOLS.map((t) => t.command).filter((c) => document.queryCommandState(c)))
    emit()
  }

  const paste = (e: ClipboardEvent) => {
    e.preventDefault()
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
  }

  return (
    <div className="rich">
      <div className="rich-tools" role="toolbar" aria-label="Formato del texto">
        {TOOLS.map(({ command, label: name, Icon }) => (
          // pressing a button must not take the selection away from the words
          <button key={command} type="button" className="rich-tool gilded" aria-label={name} title={name} aria-pressed={on.includes(command)} disabled={readOnly} onMouseDown={(e) => e.preventDefault()} onClick={() => format(command)}>
            <Icon size={18} aria-hidden="true" />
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
        onInput={emit}
        onBlur={() => setOn([])}
        onPaste={paste}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  )
}
