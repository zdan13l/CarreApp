import { X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AirHead, BrokenWax } from './Airmail'
import type { LetterDress } from './LetterEnvelope'
import RichWords from './RichWords'
import Signature from './Signature'

// A letter taken out of its envelope: the whole screen is the paper, long letters scroll, the size of the words can be chosen (and this phone
// remembers it), the bar below says how far the reading is, and it ends with the signature of whoever wrote it.
const SIZES = [1.02, 1.13, 1.3, 1.5] // rem
const SIZE_KEY = 'carreapp.letterSize'

const savedSize = () => {
  const n = Number(localStorage.getItem(SIZE_KEY) ?? 1)
  return Number.isInteger(n) && n >= 0 && n < SIZES.length ? n : 1
}

export default function LetterReader({ term, title, from, to, message, signature, signOff, author, mark, dress, air, style, onClose }: {
  term: string
  title: string
  from: string
  to: string
  message: string
  signature: string | null
  signOff: string
  author: string | null
  mark: ReactNode
  dress?: LetterDress // the seal at the end wears what the envelope wore
  air?: { date: string; code: string } // a letter to oneself: airmail paper, dated on top, with the broken wax of having been opened
  style?: CSSProperties
  onClose: () => void
}) {
  const [size, setSize] = useState(savedSize)
  const close = useRef<HTMLButtonElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)

  const track = () => {
    const box = paper.current
    if (!box || !bar.current) return
    const left = box.scrollHeight - box.clientHeight
    bar.current.style.width = `${left > 4 ? Math.max(8, (box.scrollTop / left) * 100) : 100}%`
  }
  useLayoutEffect(track, [size])

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    close.current?.focus()
    return () => before?.focus?.()
  }, [])

  const resize = (to: number) => {
    localStorage.setItem(SIZE_KEY, String(to))
    setSize(to)
  }

  return (
    <div className={`letter-reader${dress ? ` dress-${dress.kind}` : ''}${air ? ' air' : ''}`} role="dialog" aria-modal="true" aria-label={title} style={dress ? ({ ...style, '--dress': dress.colour } as CSSProperties) : style}>
      <header>
        <button ref={close} type="button" className="reader-close" onClick={onClose} aria-label="Cerrar la carta">
          <X size={22} aria-hidden="true" />
        </button>
        <p>
          <small className="mono">Carta · {term}</small>
          <strong>{from}</strong>
        </p>
        <span>
          <button type="button" className="reader-size" onClick={() => resize(size - 1)} disabled={size === 0} aria-label="Letra más pequeña">A−</button>
          <button type="button" className="reader-size" onClick={() => resize(size + 1)} disabled={size === SIZES.length - 1} aria-label="Letra más grande">A+</button>
        </span>
      </header>
      <div className="reader-paper" ref={paper} onScroll={track} tabIndex={0}>
        <div className="reader-sheet" style={{ fontSize: `${SIZES[size]}rem` }}>
          {air && <AirHead date={air.date} code={air.code} />}
          <p className="reader-to">{to},</p>
          <p className="reader-words">
            <RichWords text={message} />
          </p>
          {air ? (
            <div className="air-end">
              <BrokenWax code={air.code} initial={signature?.charAt(0) ?? ''} />
              {signature && <Signature name={signature} />}
            </div>
          ) : (
            <>
              <div className="letter-signature">
                {signature && <Signature name={signature} />}
                <p>
                  <small>{signOff}</small>
                  {author && <strong>{author}</strong>}
                </p>
              </div>
              <span className="env-seal small" aria-hidden="true">
                <span>{mark}</span>
              </span>
            </>
          )}
        </div>
      </div>
      <div className="reader-progress" aria-hidden="true">
        <i ref={bar} />
      </div>
    </div>
  )
}
