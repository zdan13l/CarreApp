import { Check, ChevronRight, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import SealModal from './SealModal'

export interface Choice {
  id: string
  name: string
  art: ReactNode // the photo of a group, the seal of a base
  note?: string // where it is now, or why it cannot be picked
  disabled?: boolean
}

/** One place to fill with one thing: a button that shows what is there and opens a window with every option, each with its picture. The same
 *  look as the pickers of Inductores (PlacePicker). */
export default function ChoicePicker({ label, eyebrow, title, value, choices, empty, clearable = false, clearLabel = 'Dejar el puesto vacío', disabled = false, onPick }: {
  label: string // what the place is: «Horario», «Base»
  eyebrow: string
  title: string
  value: string
  choices: Choice[]
  empty: string // what the button says while nothing is picked
  clearable?: boolean
  clearLabel?: string
  disabled?: boolean
  onPick: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const chosen = choices.find((c) => c.id === value) ?? null
  const pick = (id: string) => {
    setOpen(false)
    if (id !== value) onPick(id)
  }
  return (
    <>
      <button type="button" className={`ghost place-trigger slot${chosen ? '' : ' empty'}`} aria-haspopup="dialog" disabled={disabled} aria-label={`${label}, ${title}: ${chosen?.name ?? empty}`} onClick={() => setOpen(true)}>
        {chosen ? chosen.art : <span className="place-blank" aria-hidden="true"><Plus size={18} /></span>}
        <span className="place-text">
          <small>{label}</small>
          <strong>{chosen?.name ?? empty}</strong>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      {open && (
        <SealModal eyebrow={eyebrow} title={title} subtitle={label} compact closeLabel="Cerrar" onClose={() => setOpen(false)}>
          <div className="place-body">
            <ul className="place-options">
              {choices.map((c) => (
                <li key={c.id}>
                  <button type="button" className={`ghost place-option${c.id === value ? ' on' : ''}`} aria-pressed={c.id === value} disabled={c.disabled} onClick={() => pick(c.id)}>
                    {c.art}
                    <span className="place-text">
                      <strong>{c.name}</strong>
                      {c.note && <small>{c.note}</small>}
                    </span>
                    {c.id === value && <Check size={18} className="place-check" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
            {clearable && chosen && <button type="button" className="ghost danger place-clear" onClick={() => pick('')}>{clearLabel}</button>}
          </div>
        </SealModal>
      )}
    </>
  )
}
