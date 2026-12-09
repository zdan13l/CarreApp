import { ArrowRight, Stamp as StampIcon, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Stamp from './Stamp'
import { POOL_SIZE } from './CustomSealsManager'
import { setBaseSeal } from '../lib/customSeals'
import { usesMythology } from '../lib/eventSealStore'
import { poolOf } from '../lib/seals'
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
                  ? `Hay ${unused} ${unused === 1 ? 'sello' : 'sellos'} sin usar: elige ${generic === 1 ? 'uno' : 'uno para cada una'} abajo.`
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

// Inside a carrera (step Bases): which seal each base prints, chosen among the seals loaded for the carrera in the workshop (0060). Taking a
// seal that another base has swaps them; «Genérico» leaves the base with a seal made of its name.
export default function BaseSealPicker({ eventId, bases, onChange }: { eventId: string; bases: PickerBase[]; onChange: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const pool = poolOf(eventId, usesMythology(eventId))
  const keys = new Set(pool.map((s) => s.key))
  const owner = new Map(bases.filter((b) => b.sealKey).map((b) => [b.sealKey as string, b]))
  const standing = sealStanding(pool.length, bases, keys)

  async function choose(base: PickerBase, key: string) {
    setBusy(base.id)
    setError(null)
    const err = await setBaseSeal(base.id, key || null)
    if (err) setError(err)
    await onChange()
    setBusy(null)
  }

  return (
    <section className="base-seals" aria-label="El sello de cada base">
      <header className="seal-event-head">
        <h2><StampIcon size={18} aria-hidden="true" /> El sello de cada base</h2>
        <span className={`badge${standing.loaded < POOL_SIZE ? ' warn-tone' : ''}`}>{standing.loaded} de {POOL_SIZE} sellos cargados</span>
        <span className="badge">{standing.used} en uso</span>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {bases.length === 0 ? (
        <p className="muted">Cuando agregues bases, aquí eliges qué sello imprime cada una.</p>
      ) : (
        <ul className="base-seal-list">
          {bases.map((b) => {
            const seal = b.sealKey ? pool.find((s) => s.key === b.sealKey) : undefined
            return (
              <li key={b.id} className="card base-seal-row">
                <span className="base-seal-art"><Stamp seed={b.id} name={b.name} round={0} state="stamped" size={64} straight /></span>
                <span className="base-seal-text">
                  <strong>{b.name}</strong>
                  <small>{seal ? seal.name : 'Sello genérico con su nombre'}</small>
                </span>
                <select value={seal ? b.sealKey! : ''} disabled={busy !== null || pool.length === 0} onChange={(e) => void choose(b, e.target.value)} aria-label={`Sello de ${b.name}`}>
                  <option value="">Genérico, con su nombre</option>
                  {pool.map((s) => {
                    const other = owner.get(s.key)
                    return (
                      <option key={s.key} value={s.key}>
                        {s.name}{other && other.id !== b.id ? ` · lo tiene ${other.name} (se intercambian)` : ''}
                      </option>
                    )
                  })}
                </select>
              </li>
            )
          })}
        </ul>
      )}
      <p className="muted base-seals-foot">
        Los sellos se cargan y se editan en el <Link to={workshopLink('base', eventId)}>taller de sellos</Link>; aquí solo se elige cuál usa cada base.
      </p>
    </section>
  )
}
