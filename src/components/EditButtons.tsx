import { Check, X } from 'lucide-react'

/** The two small controls that end every inline edit of the panel: a gold check to save and a red cross to cancel (as a form submit and a plain button). */
export default function EditButtons({ busy, disabled, save, cancel, onCancel }: { busy: boolean; disabled?: boolean; save: string; cancel: string; onCancel: () => void }) {
  return (
    <span className="edit-buttons">
      <button className="mini" disabled={busy || disabled} aria-label={save} title={save}><Check size={17} aria-hidden="true" /></button>
      <button type="button" className="mini btn-danger" onClick={onCancel} aria-label={cancel} title={cancel}><X size={17} aria-hidden="true" /></button>
    </span>
  )
}
