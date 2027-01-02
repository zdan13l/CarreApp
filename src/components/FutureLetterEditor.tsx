import { X } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { writtenOn } from '../lib/futureLetters'
import { WORDS_MAX } from '../lib/passportWords'
import { plainText } from '../lib/richText'
import { AirHead } from './Airmail'
import RichEditor from './RichEditor'
import Signature from './Signature'

// Writing to your future self: the whole screen is the airmail paper. Closing it keeps the draft on this phone; sealing it asks first (inside this same
// screen, because afterwards nobody can read it), sends it and forgets the draft.
export default function FutureLetterEditor({ code, to, draftKey, replaces, style, onSeal, onClose }: {
  code: string
  to: string
  draftKey: string
  replaces: boolean // there is already a sealed letter, and this one takes its place
  style?: CSSProperties
  onSeal: (message: string) => Promise<void>
  onClose: () => void
}) {
  const [message, setMessage] = useState(() => localStorage.getItem(draftKey) ?? '')
  const [step, setStep] = useState<'write' | 'confirm' | 'sealing'>('write')
  const [error, setError] = useState<string | null>(null)
  const [today] = useState(() => writtenOn(new Date().toISOString()))
  const [before] = useState(() => document.activeElement as HTMLElement | null) // read before the editor takes the focus
  const over = message.trim().length > WORDS_MAX // the marks of the format count too

  useEffect(() => () => before?.focus?.(), [before])

  const type = (text: string) => {
    setMessage(text)
    localStorage.setItem(draftKey, text)
  }

  const seal = async () => {
    setStep('sealing')
    setError(null)
    try {
      await onSeal(message.trim())
      localStorage.removeItem(draftKey)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo sellar la carta. Intenta de nuevo.')
      setStep('write')
    }
  }

  return (
    <div className="letter-reader letter-editor air" role="dialog" aria-modal="true" aria-label={`Carta para tu yo de la inducción ${code}`} style={style}>
      <header>
        <button type="button" className="reader-close" onClick={onClose} aria-label="Cerrar sin sellar">
          <X size={22} aria-hidden="true" />
        </button>
        <p>
          <small className="mono">Se abre en la {code}</small>
          <strong>Para tu yo del futuro</strong>
        </p>
        <span aria-hidden="true" />
      </header>
      <div className="reader-paper">
        <div className="reader-sheet">
          <AirHead date={today} code={code} />
          <p className="reader-to">{to} del futuro,</p>
          <RichEditor
            value={message}
            onChange={type}
            readOnly={step !== 'write'}
            autoFocus
            label="Tu carta"
            placeholder="¿Cómo te sientes hoy? ¿Qué no quieres olvidar? ¿Qué esperas para la próxima inducción?"
          />
          <div className="air-sign">
            <small className={`mono editor-count${over ? ' over' : ''}`}>{message.length}/{WORDS_MAX}</small>
            <Signature name={to} />
          </div>
        </div>
      </div>
      <footer>
        {error && <p className="editor-error" role="alert">{error}</p>}
        {step === 'write' ? (
          <button type="button" className="editor-seal gilded" disabled={over || !plainText(message).trim()} onClick={() => setStep('confirm')}>
            Sellar la carta
          </button>
        ) : (
          <div className="editor-confirm">
            <p>
              Una vez sellada no podrás leerla hasta la inducción {code}.
              {replaces && ' Reemplaza la carta que ya habías sellado.'}
            </p>
            <button type="button" className="editor-seal gilded" disabled={step === 'sealing'} onClick={() => void seal()}>
              {step === 'sealing' ? 'Sellando…' : 'Sí, sellarla'}
            </button>
            <button type="button" className="editor-back gilded" disabled={step === 'sealing'} onClick={() => setStep('write')}>
              Seguir escribiendo
            </button>
          </div>
        )}
      </footer>
    </div>
  )
}
