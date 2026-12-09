import { Palette } from 'lucide-react'
import type { CSSProperties } from 'react'

/** A free colour chooser (the colour wheel of the browser): empty until the coordi picks one, and then it shows the colour and its code. */
/** A colour of the theme (`var(--seal-horus)`) as the colour it paints, so the field shows and edits a real colour, not the name of a variable. */
function resolveColor(value: string | null): string | null {
  const m = value ? /^var\((--[\w-]+)\)$/.exec(value.trim()) : null
  if (!m || typeof document === 'undefined') return value
  return getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || value
}

export default function ColorPick({ value, onChange, disabled, label }: { value: string | null; onChange: (hex: string) => void; disabled?: boolean; label: string }) {
  const shown = resolveColor(value)
  return (
    <label className={`color-pick${value ? ' on' : ''}`} style={value ? ({ ['--pick' as string]: value } as CSSProperties) : undefined}>
      <input type="color" value={shown ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={label} disabled={disabled} />
      <span className="color-pick-dot" aria-hidden="true">{!value && <Palette size={16} />}</span>
      <span className="color-pick-text">{shown ?? 'Elegir color'}</span>
    </label>
  )
}
