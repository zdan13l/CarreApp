import { Palette } from 'lucide-react'
import type { CSSProperties } from 'react'

/** A free colour chooser (the colour wheel of the browser): empty until the coordi picks one, and then it shows the colour and its code. */
export default function ColorPick({ value, onChange, disabled, label }: { value: string | null; onChange: (hex: string) => void; disabled?: boolean; label: string }) {
  return (
    <label className={`color-pick${value ? ' on' : ''}`} style={value ? ({ ['--pick' as string]: value } as CSSProperties) : undefined}>
      <input type="color" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={label} disabled={disabled} />
      <span className="color-pick-dot" aria-hidden="true">{!value && <Palette size={16} />}</span>
      <span className="color-pick-text">{value ?? 'Elegir color'}</span>
    </label>
  )
}
