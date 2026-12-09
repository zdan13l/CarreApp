import { Check, ChevronRight, MapPin, Users } from 'lucide-react'
import { useState } from 'react'
import Crest from './Crest'
import SealModal from './SealModal'

export interface PlaceChoice {
  id: string
  name: string
  photo_path?: string | null
  there: string[] // the nicknames of who is already there (without the person who is choosing)
  full?: boolean // no room left (a group)
}

/** «con Cami», «con Cami y Lau», «con Cami, Lau y 2 más»; nothing when nobody is there. */
export function withWho(there: string[]): string {
  if (there.length === 0) return ''
  if (there.length === 1) return `con ${there[0]}`
  if (there.length === 2) return `con ${there[0]} y ${there[1]}`
  return `con ${there[0]}, ${there[1]} y ${there.length - 2} más`
}

/** The groups or bases to choose from, each with its picture and who is already in it. */
export function PlaceOptions({ choices, value, onPick }: { choices: PlaceChoice[]; value: string | null; onPick: (id: string) => void }) {
  return (
    <ul className="place-options">
      {choices.map((c) => {
        const on = c.id === value
        return (
          <li key={c.id}>
            <button type="button" className={`ghost place-option${on ? ' on' : ''}`} aria-pressed={on} disabled={c.full && !on} onClick={() => onPick(c.id)}>
              <Crest name={c.name} photoPath={c.photo_path} />
              <span className="place-text">
                <strong>{c.name}</strong>
                {c.there.length > 0 && <small>{withWho(c.there)}</small>}
              </span>
              {on ? <Check size={18} aria-hidden="true" className="place-check" /> : c.full ? <span className="badge">Lleno</span> : null}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

// Where one person goes: a button that says where they are now (and with whom) and opens a window with every group or base to choose from.
export default function PlacePicker({ kind, who, value, choices, busy, onPick }: {
  kind: 'grupo' | 'base'
  who: string
  value: string | null
  choices: PlaceChoice[]
  busy: boolean
  onPick: (id: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const chosen = choices.find((c) => c.id === value) ?? null
  const base = kind === 'base'
  const pick = (id: string | null) => {
    setOpen(false)
    if (id !== value) onPick(id)
  }
  return (
    <>
      <button type="button" className={`ghost place-trigger${chosen ? '' : ' empty'}`} aria-haspopup="dialog" disabled={busy} aria-label={chosen ? `${base ? 'Base' : 'Grupo'} de ${who}: ${chosen.name}. Cambiar` : `Elegir ${kind} de ${who}`} onClick={() => setOpen(true)}>
        {chosen ? <Crest name={chosen.name} photoPath={chosen.photo_path} /> : <span className="place-blank" aria-hidden="true">{base ? <MapPin size={18} /> : <Users size={18} />}</span>}
        <span className="place-text">
          <strong>{chosen ? chosen.name : base ? 'Elige la base' : 'Elige el grupo'}</strong>
          {chosen && chosen.there.length > 0 && <small>{withWho(chosen.there)}</small>}
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      {open && (
        <SealModal eyebrow={base ? 'Base' : 'Grupo'} title={who} subtitle={base ? 'Elige en qué base está' : 'Elige con qué grupo corre'} compact closeLabel="Cerrar" onClose={() => setOpen(false)}>
          <div className="place-body">
            {choices.length === 0 ? <p className="muted">Esta carrera todavía no tiene {base ? 'bases' : 'grupos'}.</p> : <PlaceOptions choices={choices} value={value} onPick={pick} />}
            {chosen && <button type="button" className="ghost danger place-clear" onClick={() => pick(null)}>{base ? 'Quitar de la base' : 'Sacar del grupo'}</button>}
          </div>
        </SealModal>
      )}
    </>
  )
}
