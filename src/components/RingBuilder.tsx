import { ArrowDown, ArrowUp, Coffee, Minus, Plus, RotateCw, Shuffle, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { ringProblem, type Start } from '../lib/rotation'
import ChoicePicker from './ChoicePicker'
import Crest from './Crest'
import Stamp from './Stamp'

interface Named {
  id: string
  name: string
  photo_path?: string | null
}

/** The circle and its round 1, from which the whole schedule is written (see lib/rotation): one card per base, in the order of the circle,
 *  with the group that starts there each way; below, how many rounds are played and which are rests. `bases` come in the order of the circle. */
export default function RingBuilder({ teams, bases, initial, initialRounds, initialRest, scheduled, canRest, locked, busy, onReorder, onBuild }: {
  teams: Named[]
  bases: Named[]
  initial: Start[] // who starts where today, from round 1
  initialRounds: number // rounds scheduled today; 0: a whole lap
  initialRest: number[]
  scheduled: number // cruces that would be replaced
  canRest: boolean // migration 0067 is applied
  locked: boolean // there is progress already: the schedule cannot be written again
  busy: boolean
  onReorder: (baseIds: string[]) => void
  onBuild: (starts: Start[], rounds: number, rest: number[]) => void
}) {
  const [picked, setPicked] = useState<Record<string, string>>(() => Object.fromEntries(initial.flatMap((x) => [[`${x.baseId}:cw`, x.clockwise], [`${x.baseId}:ccw`, x.counter]])))
  const [rounds, setRounds] = useState(initialRounds || bases.length)
  const [rest, setRest] = useState<number[]>(initialRest)
  const problem = ringProblem(teams.length, bases.length)

  const total = Math.max(1, Math.min(rounds, bases.length))
  const slots = bases.flatMap((b) => [`${b.id}:cw`, `${b.id}:ccw`])
  const valid = (id: string | undefined) => (id && teams.some((t) => t.id === id) ? id : '')
  const missing = slots.filter((s) => !valid(picked[s])).length
  const takenAt = (id: string) => {
    const slot = slots.find((s) => picked[s] === id)
    if (!slot) return null
    const [baseId, side] = slot.split(':')
    return { slot, text: `Sale de ${bases.find((b) => b.id === baseId)?.name} · ${side === 'cw' ? 'horario' : 'antihorario'}` }
  }

  // A group is in one place: picking one that is somewhere else swaps the two places.
  function pick(slot: string, id: string) {
    setPicked((now) => {
      const other = slots.find((s) => s !== slot && now[s] === id && id)
      return { ...now, [slot]: id, ...(other ? { [other]: now[slot] ?? '' } : {}) }
    })
  }

  const fill = () => setPicked(Object.fromEntries(slots.map((s, i) => [s, teams[i].id])))

  function move(index: number, by: number) {
    const ids = bases.map((b) => b.id)
    ;[ids[index], ids[index + by]] = [ids[index + by], ids[index]]
    onReorder(ids)
  }

  const slotOf = (base: Named, side: 'cw' | 'ccw') => {
    const slot = `${base.id}:${side}`
    return (
      <ChoicePicker
        label={side === 'cw' ? 'Horario' : 'Antihorario'}
        eyebrow="Grupo que sale de"
        title={base.name}
        value={valid(picked[slot])}
        empty="Elige el grupo"
        clearable
        disabled={busy || locked}
        choices={teams.map((t) => ({ id: t.id, name: t.name, art: <Crest name={t.name} photoPath={t.photo_path} />, note: takenAt(t.id)?.text ?? 'Sin puesto todavía' }))}
        onPick={(id) => pick(slot, id)}
      />
    )
  }

  return (
    <section className="config-section" aria-labelledby="cr-ring">
      <header className="config-section-head">
        <span className="config-section-icon" aria-hidden="true"><RotateCw size={20} /></span>
        <h2 id="cr-ring">Salida de cada base</h2>
        <span className="badge">{bases.length}</span>
        {!problem && !locked && <button type="button" className="ghost config-head-action" disabled={busy} onClick={fill}><Shuffle size={16} aria-hidden="true" /> Llenar en orden</button>}
      </header>
      {problem ? (
        <p className="warn">{problem} Mientras tanto puedes armar las rondas a mano, abajo.</p>
      ) : (
        <>
          <p className="muted config-note">Las bases van en el orden del círculo. Cada ronda, el grupo en sentido horario avanza a la base siguiente y el otro a la anterior.</p>
          <ol className="ring-list">
            {bases.map((b, i) => (
              <li key={b.id} className="card ring-base">
                <header className="ring-base-head">
                  <span className="ring-number">{i + 1}</span>
                  <strong>{b.name}</strong>
                  <button type="button" className="ring-move" disabled={busy || locked || i === 0} onClick={() => move(i, -1)} aria-label={`Subir ${b.name} en el círculo`}><ArrowUp size={17} /></button>
                  <button type="button" className="ring-move" disabled={busy || locked || i === bases.length - 1} onClick={() => move(i, 1)} aria-label={`Bajar ${b.name} en el círculo`}><ArrowDown size={17} /></button>
                </header>
                <div className="ring-picks">
                  <span className="ring-seal" aria-hidden="true"><Stamp seed={b.id} name={b.name} round={0} state="stamped" size={64} straight /></span>
                  {slotOf(b, 'cw')}
                  {slotOf(b, 'ccw')}
                </div>
              </li>
            ))}
          </ol>

          {locked ? (
            <p className="muted config-note">Ya hay avance en la carrera: el cronograma no se puede volver a armar.</p>
          ) : (
            <div className="card ring-plan">
              <div className="ring-field">
                <span id="cr-total">Rondas que se alcanzan a jugar</span>
                <div className="ring-stepper" role="group" aria-labelledby="cr-total">
                  <button type="button" className="ring-step" disabled={busy || total <= 1} onClick={() => setRounds(total - 1)} aria-label="Una ronda menos"><Minus size={18} /></button>
                  <output aria-live="polite"><b>{total}</b><small>{total === bases.length ? 'vuelta completa' : `de ${bases.length}`}</small></output>
                  <button type="button" className="ring-step" disabled={busy || total >= bases.length} onClick={() => setRounds(total + 1)} aria-label="Una ronda más"><Plus size={18} /></button>
                </div>
              </div>
              {canRest && (
                <div className="ring-field">
                  <span id="cr-rest">Rondas de descanso (solo pregunta)</span>
                  <div className="ring-rest" role="group" aria-labelledby="cr-rest">
                    {Array.from({ length: total }, (_, i) => i + 1).map((r) => (
                      <button key={r} type="button" className={`ring-chip${rest.includes(r) ? ' on' : ''}`} disabled={busy} aria-pressed={rest.includes(r)} onClick={() => setRest(rest.includes(r) ? rest.filter((x) => x !== r) : [...rest, r])}>
                        {rest.includes(r) && <Coffee size={14} aria-hidden="true" />} Ronda {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="ring-go">
                <button type="button" disabled={busy || missing > 0} onClick={() => onBuild(bases.map((b) => ({ baseId: b.id, clockwise: picked[`${b.id}:cw`], counter: picked[`${b.id}:ccw`] })), total, rest.filter((r) => r <= total).sort((x, y) => x - y))}>
                  <Wand2 size={17} aria-hidden="true" /> {scheduled > 0 ? 'Volver a armar' : 'Armar'} {total === 1 ? 'la ronda' : `las ${total} rondas`}
                </button>
                <small className="muted">{missing > 0 ? `Faltan ${missing} ${missing === 1 ? 'puesto' : 'puestos'} por elegir.` : scheduled > 0 ? 'Reemplaza los cruces de abajo.' : 'Los cruces aparecen abajo.'}</small>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
