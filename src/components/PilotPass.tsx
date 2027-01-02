// The sheet of the coordinator of the Carrera: the golden pass of a group or a base turned into the captain's one, black and gold, with their
// own photo cut on a slant. It is the same piece of paper (`.gold-pass`: strip, route, perforation and barcode), only the colours change.
import { Plane, Star } from 'lucide-react'
import { callName } from '../lib/passports'

export default function PilotPass({ term, person, photo, onOpen }: { term: string; person: { full_name: string; nickname?: string | null }; photo: string | null; onOpen: () => void }) {
  const initials = person.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?'
  return (
    <div className="gold-pass pilot-pass">
      <p className="pass-strip mono">
        <span><Star size={12} fill="currentColor" aria-hidden="true" /> Comandante de vuelo</span>
        <span>{term}</span>
      </p>
      <div className="pilot-hero">
        <button type="button" className="pilot-photo" aria-haspopup="dialog" aria-label="Ver tu foto en grande" onClick={onOpen}>
          {photo ? <img src={photo} alt="" /> : <span aria-hidden="true">{initials}</span>}
        </button>
      </div>
      <div className="pilot-who">
        <div>
          <p className="pilot-role mono">Coordi de la Carrera</p>
          <h2 className="pilot-nick">{callName(person)}</h2>
          <p className="pilot-full">{person.full_name}</p>
        </div>
        <span className="pilot-stripes" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="pass-route" aria-hidden="true">
        <b>PUJ</b>
        <span>
          <i />
          <Plane size={22} fill="currentColor" />
          <i />
        </span>
        <b>{term}</b>
      </div>
      <div className="pass-cut" aria-hidden="true" />
      <dl className="pilot-fields mono">
        <div>
          <dt>Vuelo</dt>
          <dd>JV {term}</dd>
        </div>
        <div>
          <dt>Puesto</dt>
          <dd>Cabina</dd>
        </div>
        <div>
          <dt>Asiento</dt>
          <dd>1A</dd>
        </div>
      </dl>
      <span className="pass-bars" aria-hidden="true" />
    </div>
  )
}
