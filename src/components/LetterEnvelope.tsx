import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Laurel from './Laurel'

// The sheet of a letter is a closed envelope: it says who it is for and who sends it, and not one word of what it says. Tapping it breaks the seal,
// lifts the flap and draws the paper out; then the letter is read full screen (LetterReader). A letter nobody has written yet cannot be opened.
// The envelope also shows where it comes from (`dress`): one of the group of careers has a golden frame and the wax in the colour of the group, one
// of a committee a ribbon in its colour with its logo on the seal; on top only its name. The letter of everybody (`gala`: the coordis to the
// inductors, and an inductor to the coordis) is a champagne envelope with a foil edge and a laurel round its seal. The past self goes plain.
const OPENING_MS = 900

export interface LetterDress {
  kind: 'career' | 'committee'
  name: string
  colour: string // a CSS colour (a token or the one the coordi picked)
}

export default function LetterEnvelope({ term, title, from, to, waiting, mark, dress, gala = false, onOpen }: {
  term: string
  title: string // «Palabras de X para Y»
  from: string // «de los coordis»
  to: string // what the reader is called
  waiting: string | null // what the sheet says while nobody has written the letter
  mark: ReactNode // the symbol pressed into the seal
  dress?: LetterDress
  gala?: boolean
  onOpen: () => void
}) {
  const foil = `envfoil${useId().replace(/:/g, '')}`
  const [opening, setOpening] = useState(false)
  const pressedAt = useRef(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const open = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onOpen()
    setOpening(true)
    // the envelope closes again once the letter covers it, so it is waiting when the reader comes back
    timers.current = [window.setTimeout(onOpen, OPENING_MS), window.setTimeout(() => setOpening(false), OPENING_MS + 450)]
  }

  const face = (
    <>
      <span className="env-letter" aria-hidden="true">
        <b>{to},</b>
        <i />
      </span>
      <svg className="env-pocket" viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">
        <path className="env-left" d="M0 0L52 75L0 150Z" />
        <path className="env-right" d="M100 0L48 75L100 150Z" />
        <path className="env-bottom" d="M0 150L50 70L100 150Z" />
      </svg>
      <svg className="env-flap" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0L50 100L100 0Z" />
        {gala && (
          <>
            <defs>
              <linearGradient id={foil} x1="0" y1="0" x2="1" y2="0">
                {['a', 'b', 'c', 'd'].map((tone, i) => <stop key={tone} offset={i / 3} style={{ stopColor: `var(--foil-${tone})` }} />)}
              </linearGradient>
            </defs>
            <path className="env-foil" d="M0 0L50 100L100 0" style={{ stroke: `url(#${foil})` }} />
            <path className="env-foil thin" d="M0 0L50 100L100 0" style={{ stroke: `url(#${foil})` }} />
          </>
        )}
      </svg>
      {dress?.kind === 'committee' && <span className="env-ribbon" aria-hidden="true" />}
      {dress?.kind === 'career' && <span className="env-frame" aria-hidden="true" />}
      {gala && (
        <>
          <span className="env-frame" aria-hidden="true" />
          <span className="env-laurel" aria-hidden="true"><Laurel /></span>
        </>
      )}
      <span className="env-kicker mono">{dress?.name ?? `${waiting ? 'Carta por llegar' : 'Carta sellada'} · ${term}`}</span>
      <span className="env-seal" aria-hidden="true">
        <span>{mark}</span>
      </span>
      <span className="env-names">
        <b>Para {to}</b>
        <span className="mono">{from}</span>
      </span>
      <span className={`env-hint${waiting ? '' : ' mono'}`}>{waiting ?? 'Toca el sello'}</span>
    </>
  )

  return (
    <div className={`envelope-wrap${dress ? ` dress-${dress.kind}` : ''}${gala ? ' gala' : ''}`} style={dress ? ({ '--dress': dress.colour } as CSSProperties) : undefined}>
      <h2 className="sr-only">{title}</h2>
      {waiting ? (
        <div className="envelope waiting">{face}</div>
      ) : (
        <button
          type="button"
          className={`envelope${opening ? ' opening' : ''}`}
          aria-haspopup="dialog"
          aria-label={`Abrir la carta: ${title}`}
          onPointerDown={(e) => {
            pressedAt.current = e.clientX
          }}
          onClick={(e) => {
            // a swipe to turn the page that started on the envelope does not open it
            if (e.detail !== 0 && Math.abs(e.clientX - pressedAt.current) > 10) return
            if (!opening) open()
          }}
        >
          {face}
        </button>
      )}
    </div>
  )
}
