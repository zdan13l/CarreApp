import { ArrowRight, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import ChoicePicker from './ChoicePicker'
import { POOL_SIZE, SealFace } from './CustomSealsManager'
import { setBaseSeal } from '../lib/customSeals'
import { usesMythology } from '../lib/eventSealStore'
import { genericSeal, poolOf, type MythSeal } from '../lib/seals'
import { workshopLink } from '../lib/sealElements'

export interface PickerBase {
  id: string
  name: string
  sealKey: string | null
}

/** How the seals of a carrera stand: loaded out of 15, in use, and the bases left with the generic seal. */
export function sealStanding(poolSize: number, bases: PickerBase[], poolKeys: Set<string>) {
  const used = bases.filter((b) => b.sealKey && poolKeys.has(b.sealKey)).length
  return { loaded: poolSize, used, generic: bases.length - used, unused: Math.max(0, poolSize - used) }
}

/** The notice at the top of the Bases step, only when bases are left without a seal of their own (a carrera of 4 bases with 4 seals is complete:
 * the 15 are a maximum). It says what to do: choose one of the unused seals below, or load more in the workshop. */
export function MissingSealsNotice({ eventId, poolSize, generic, unused = 0 }: { eventId: string; poolSize: number; generic: number; unused?: number }) {
  if (generic === 0) return null
  const bases = `${generic} ${generic === 1 ? 'base no tiene' : 'bases no tienen'} sello propio`
  const canLoad = poolSize < POOL_SIZE
  const pick = unused > 0
  return (
    <aside className="card seal-more missing-seals" role="status">
      <span className="seal-more-icon" aria-hidden="true"><TriangleAlert size={22} /></span>
      <div className="seal-more-text">
        <strong>{poolSize === 0 ? 'Esta carrera todavía no tiene sellos de bases' : bases}</strong>
        <small>
          {poolSize === 0
            ? 'Cárgalos en el taller de sellos (hasta 15). Mientras tanto cada base imprime un sello genérico con su nombre.'
            : `Mientras tanto imprime${generic === 1 ? '' : 'n'} un sello genérico con su nombre. ${
                pick
                  ? `Hay ${unused} ${unused === 1 ? 'sello' : 'sellos'} sin usar: elige ${generic === 1 ? 'uno en su tarjeta' : 'uno en la tarjeta de cada una'}.`
                  : canLoad
                    ? 'Todos los sellos cargados ya tienen base: carga más en el taller.'
                    : 'Los 15 sellos ya tienen base: las que sobran se quedan con el genérico.'
              }`}
        </small>
      </div>
      {canLoad && !pick && (
        <div className="seal-more-links">
          <Link to={workshopLink('base', eventId)} className="btn-like">Cargar más sellos <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      )}
    </aside>
  )
}

const face = (seal: MythSeal) => <SealFace seal={seal} color={seal.color ?? `var(--seal-${seal.key})`} />

/** What one base can print: the generic seal of its name and every seal of the carrera, saying which base has each one (taking it swaps them). */
export function sealChoices(base: PickerBase, bases: PickerBase[], pool: MythSeal[]): { id: string; name: string; note?: string }[] {
  const owner = new Map(bases.filter((b) => b.sealKey).map((b) => [b.sealKey as string, b]))
  return [
    { id: '', name: 'Genérico, con su nombre' },
    ...pool.map((s) => {
      const other = owner.get(s.key)
      return { id: s.key, name: s.name, note: other && other.id !== base.id ? `Lo tiene ${other.name}: se intercambian` : undefined }
    }),
  ]
}

// Inside a carrera (step Bases), on the card of each base: which seal it prints, chosen in a window among the seals loaded for the carrera in the
// workshop (0060). Taking a seal that another base has swaps them; «Genérico» leaves the base with a seal made of its name.
export default function BaseSealPicker({ eventId, base, bases, onChange }: { eventId: string; base: PickerBase; bases: PickerBase[]; onChange: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pool = poolOf(eventId, usesMythology(eventId))
  const byKey = new Map(pool.map((s) => [s.key, s]))
  const generic = genericSeal(base.name)
  const choices = sealChoices(base, bases, pool).map((c) => {
    const seal = byKey.get(c.id)
    return { ...c, art: seal ? face(seal) : <SealFace seal={generic} color="var(--text-muted)" /> }
  })

  async function choose(key: string) {
    setBusy(true)
    setError(null)
    const err = await setBaseSeal(base.id, key || null)
    if (err) setError(err)
    await onChange()
    setBusy(false)
  }

  return (
    <div className="base-seal">
      <ChoicePicker label="Sello del pasaporte" eyebrow="El sello de" title={base.name} value={base.sealKey && byKey.has(base.sealKey) ? base.sealKey : ''} choices={choices} empty="Genérico, con su nombre" disabled={busy || pool.length === 0} onPick={(key) => void choose(key)} />
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
