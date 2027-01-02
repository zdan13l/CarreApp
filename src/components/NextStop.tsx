import { PenLine, Plane } from 'lucide-react'
import { writtenOn, type FutureLetter } from '../lib/futureLetters'
import { AirEnvelope } from './Airmail'

// The first of the sheets that wait: the secret boarding pass of the next induction. Where it goes, its theme, group and committee are still
// classified; the only thing that can be put on board is a letter to your future self, sealed until that induction starts.
const REELS = ['KXT?', 'RMZ?', 'BAG?'] // what each flap of the destination goes through before it stays on «?»

export default function NextStop({ code, passenger, sealed, canWrite, onWrite }: {
  code: string
  passenger: string
  sealed: FutureLetter | null // the letter already on board
  canWrite: boolean // false before migration 0076: the ticket flies without luggage
  onWrite: () => void
}) {
  const secret = (label: string, width: string) => (
    <div>
      <dt>{label}</dt>
      <dd>
        <i className="redact" style={{ width }} aria-hidden="true" />
        <span className="sr-only">secreto</span>
      </dd>
    </div>
  )

  return (
    <div className="next-stop">
      <header>
        <p className="mono">Próxima parada</p>
        <h2>Inducción {code}</h2>
      </header>

      <div className="secret-ticket">
        <div className="st-band mono">
          <span>Pase secreto</span>
          <span>JV {code}</span>
        </div>
        <div className="st-route">
          <p>
            <b>PUJ</b>
            <small className="mono">Javeriana</small>
          </p>
          <Plane size={22} aria-hidden="true" />
          <p>
            <span className="st-flaps" aria-hidden="true">
              {REELS.map((reel, i) => (
                <i key={reel} style={{ ['--flap' as string]: i }}>
                  <span>
                    {[...reel].map((letter) => (
                      <b key={letter}>{letter}</b>
                    ))}
                  </span>
                </i>
              ))}
            </span>
            <small className="mono">Destino secreto</small>
          </p>
        </div>
        <dl className="st-fields">
          <div>
            <dt>Pasajero</dt>
            <dd>{passenger}</dd>
          </div>
          {secret('Temática', '5.5rem')}
          {secret('Grupo o base', '4rem')}
          {secret('Comité', '4.75rem')}
        </dl>
        <span className="st-stamp mono" aria-hidden="true">Clasificado</span>

        <div className="st-cut" aria-hidden="true" />

        <div className="st-stub">
          {sealed ? (
            <>
              <AirEnvelope seal={passenger.charAt(0)} note={`No abrir hasta la ${sealed.opens_in}`} />
              <p>
                <b>Tu carta va a bordo</b>
                <span>Sellada el {writtenOn(sealed.written_at)}.</span>
              </p>
              <button type="button" className="st-again gilded" onClick={onWrite}>Escribir otra encima</button>
            </>
          ) : canWrite ? (
            <>
              <AirEnvelope seal={null} />
              <p>
                <b>Equipaje: una carta</b>
                <span>
                  Escríbele a tu yo de la {code}.
                  <br />
                  Nadie la lee hasta que llegue, ni tú.
                </span>
              </p>
              <button type="button" className="st-write gilded" onClick={onWrite}>
                <PenLine size={18} aria-hidden="true" />
                Escribir mi carta
              </button>
            </>
          ) : (
            <>
              <AirEnvelope seal={null} />
              <p>
                <b>Embarque por abrir</b>
                <span>Tu pase se activa cuando empiece la inducción {code}.</span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
