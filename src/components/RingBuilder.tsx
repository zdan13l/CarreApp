import { ArrowDown, ArrowUp, Minus, Plus, RotateCw, Shuffle, Wand2 } from 'lucide-react'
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
  const resting = rest.filter((r) => r <= total).sort((x, y) => x - y)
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
        {!problem && !locked && (
          <button type="button" className="ghost cr-action fill" disabled={busy} onClick={fill}>
            <span aria-hidden="true"><Shuffle size={15} /></span> Llenar en orden
          </button>
        )}
      </header>
      {problem ? (
        <p className="warn">{problem} Ajusta los grupos o las bases (abajo están los accesos).</p>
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
            <p className="muted config-note">La carrera ya inició (o ya tiene avance): el orden de las bases y los cruces no se pueden cambiar.</p>
          ) : (
            <div className="card ring-plan">
              <header className="ring-plan-head">
                <div>
                  <h3 id="cr-total">Rondas que se alcanzan a jugar</h3>
                  <small>{total === bases.length ? 'La vuelta completa: se recorren todas las bases' : `La vuelta completa son ${bases.length}`}</small>
                </div>
                <div className="ring-stepper" role="group" aria-labelledby="cr-total">
                  <button type="button" className="ring-step" disabled={busy || total <= 1} onClick={() => setRounds(total - 1)} aria-label="Una ronda menos"><Minus size={18} /></button>
                  <output aria-live="polite"><b>{total}</b><small>de {bases.length}</small></output>
                  <button type="button" className="ring-step" disabled={busy || total >= bases.length} onClick={() => setRounds(total + 1)} aria-label="Una ronda más"><Plus size={18} /></button>
                </div>
              </header>
              <ol className="ring-rounds">
                {bases.map((_, i) => {
                  const r = i + 1
                  const out = r > total // not reached: touching it plays up to here
                  const pause = !out && rest.includes(r)
                  return (
                    <li key={r}>
                      <button
                        type="button"
                        className={`ring-round${out ? ' out' : pause ? ' pause' : ''}`}
                        disabled={busy || (!out && !canRest)}
                        aria-pressed={out ? undefined : pause}
                        aria-label={out ? `Jugar hasta la ronda ${r}` : `Ronda ${r}: ${pause ? 'de descanso' : 'se juega completa'}`}
                        onClick={() => (out ? setRounds(r) : setRest(pause ? rest.filter((x) => x !== r) : [...rest, r]))}
                      >
                        <b>{r}</b>
                        <small>{out ? 'No va' : pause ? 'Descanso' : 'Completa'}</small>
                      </button>
                    </li>
                  )
                })}
              </ol>
              {canRest && <p className="muted ring-hint">Toca una ronda para volverla de descanso (en todas las bases solo la pregunta) o para devolverla a completa.</p>}
              <footer className="ring-go">
                <p>
                  <strong>{total} {total === 1 ? 'ronda' : 'rondas'} · {total * bases.length} cruces</strong>
                  <small className="muted">
                    {missing > 0 ? `Faltan ${missing} ${missing === 1 ? 'puesto' : 'puestos'} por elegir.` : `${resting.length === 0 ? 'Sin descansos' : resting.length === 1 ? '1 de descanso' : `${resting.length} de descanso`}.${scheduled > 0 ? ' Reemplaza los cruces de abajo.' : ''}`}
                  </small>
                </p>
                <button type="button" disabled={busy || missing > 0} onClick={() => onBuild(bases.map((b) => ({ baseId: b.id, clockwise: picked[`${b.id}:cw`], counter: picked[`${b.id}:ccw`] })), total, resting)}>
                  <Wand2 size={17} aria-hidden="true" /> {scheduled > 0 ? 'Volver a armar' : 'Armar'} {total === 1 ? 'la ronda' : 'las rondas'}
                </button>
              </footer>
            </div>
          )}
        </>
      )}
    </section>
  )
}
