import { Plus } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'

/** The box to add one more thing, first in its step: what it is, one line of what comes after, its fields and the button. */
export default function AddBox({ title, note, action, disabled, onSubmit, children }: {
  title: string
  note: string
  action: string
  disabled: boolean // nothing to add yet, or it is being saved
  onSubmit: () => void
  children: ReactNode
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }
  return (
    <form className="card add-box" onSubmit={submit}>
      <span className="add-box-icon" aria-hidden="true"><Plus size={24} /></span>
      <div className="add-box-text">
        <strong>{title}</strong>
        <small>{note}</small>
      </div>
      <div className="add-box-fields">
        {children}
        <button type="submit" disabled={disabled}><Plus size={18} aria-hidden="true" /> {action}</button>
      </div>
    </form>
  )
}
