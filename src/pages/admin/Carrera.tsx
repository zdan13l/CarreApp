import { CircleCheck, Clock, Minus, Plus, Settings2, Upload } from 'lucide-react'
import { useState } from 'react'
import InfoBox from '../../components/InfoBox'
import { supabase } from '../../lib/supabase'
import type { EventRow } from '../../types'
import { useAdmin } from './AdminContext'
import BulkImport from './BulkImport'
import PageTitle from './PageTitle'

// The summary on top: the general time. The time of each leg is set in Cruces (step 6), where the legs exist once the schedule is written, so
// this step never waits for a later one.
export function ConfigHero({ name, minutes }: { name: string; minutes: number }) {
  return (
    <section className="card step-hero full" aria-label="Los ajustes de esta carrera">
      <div className="step-hero-name">
        <span className="step-hero-kicker">Ajustes de {name}</span>
        <strong className="step-hero-title">Máximo {minutes} min entre bases</strong>
      </div>
      <div className="step-hero-status" role="status">
        <p className="step-ok"><CircleCheck size={18} aria-hidden="true" /> Listo: si un grupo pasa de {minutes} min entre una base y la siguiente, a sus corredores les suena una alerta. El tiempo de cada tramo se pone en Cruces.</p>
      </div>
    </section>
  )
}

function Delays({ event, reload }: { event: EventRow; reload: () => Promise<void> }) {
  return (
    <>
      <ConfigHero name={event.name} minutes={event.max_travel_minutes} />
      <section className="config-section" aria-labelledby="cfg-alerts">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Clock size={20} /></span>
          <h2 id="cfg-alerts">Alertas de demora</h2>
        </header>
        <TravelSetting eventId={event.id} minutes={event.max_travel_minutes} onSaved={reload} />
      </section>
    </>
  )
}

// Settings of ONE carrera (the one open in the address): the general delay time and loading it from a file. Nothing else: the state and the list of what
// is missing live in "Resumen y control" (one place), and what happens DURING the race too. Creating a carrera is done in "Todas las carreras".
export default function Carrera() {
  const { event, reload } = useAdmin()
  return (
    <>
      <PageTitle step={1}>Configuración</PageTitle>
      <InfoBox icon={<Settings2 size={24} aria-hidden="true" />} title="¿Qué se configura aquí?">
        <p>Los ajustes de esta carrera que no son de un grupo ni de una base: cuánto puede tardar, en general, un grupo en llegar a la siguiente base, y la carga de todo desde un archivo.</p>
        <p>Si un grupo pasa más del tiempo permitido entre que termina una base y llega a la siguiente, a sus corredores les suena una alerta (cada 30 s y al teléfono) y la ves en «Resumen y control». Aquí pones el tiempo general; cuando armes los cruces, cada tramo puede tener el suyo (paso 6).</p>
        <p>Con una plantilla de Word o Excel puedes cargar de una vez los grupos, las bases, las personas y los tiempos; antes de crear nada ves una vista previa con los errores.</p>
      </InfoBox>
      {event && <Delays key={event.id} event={event} reload={reload} />}
      <section className="config-section" aria-labelledby="cfg-file">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Upload size={20} /></span>
          <h2 id="cfg-file">Cargar desde un archivo</h2>
        </header>
        <BulkImport />
      </section>
    </>
  )
}

const QUICK = [5, 8, 10, 15]

// Maximum time a group may take between two bases before the alerts go off: big minus and plus, the usual values one tap away and Guardar.
export function TravelSetting({ eventId, minutes, onSaved }: { eventId: string; minutes: number; onSaved: () => Promise<void> }) {
  const [value, setValue] = useState(String(minutes))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const parsed = Number(value)
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 120
  const set = (n: number) => {
    setMessage(null)
    setValue(String(Math.min(120, Math.max(1, n))))
  }

  async function save() {
    if (!supabase || !valid) return
    setBusy(true)
    setError(null)
    setMessage(null)
    const { error: err } = await supabase.from('events').update({ max_travel_minutes: parsed }).eq('id', eventId)
    if (err) setError('No se pudo guardar.')
    else {
      setMessage('Guardado.')
      await onSaved()
    }
    setBusy(false)
  }

  return (
    <section className="card travel-general" aria-labelledby="cfg-general">
      <div className="travel-general-text">
        <h3 id="cfg-general">Tiempo general de traslado</h3>
        <p className="muted">Lo que puede tardar un grupo de una base a la siguiente antes de que suene la alerta. Vale para los tramos sin tiempo propio.</p>
      </div>
      <div className="travel-dial">
        <button type="button" className="ghost travel-step" disabled={busy || parsed <= 1} onClick={() => set(parsed - 1)} aria-label="Un minuto menos"><Minus size={20} aria-hidden="true" /></button>
        <label className="travel-dial-value">
          <input type="number" inputMode="numeric" min={1} max={120} value={value} onChange={(e) => { setMessage(null); setValue(e.target.value) }} aria-label="Tiempo máximo general en minutos" />
          <span>minutos</span>
        </label>
        <button type="button" className="ghost travel-step" disabled={busy || parsed >= 120} onClick={() => set(parsed + 1)} aria-label="Un minuto más"><Plus size={20} aria-hidden="true" /></button>
      </div>
      <div className="travel-quick" role="group" aria-label="Tiempos usuales">
        {QUICK.map((n) => (
          <button key={n} type="button" className={`chip-btn${parsed === n ? ' active' : ''}`} aria-pressed={parsed === n} disabled={busy} onClick={() => set(n)}>{n} min</button>
        ))}
        <button type="button" className="travel-save" disabled={busy || !valid || parsed === minutes} onClick={() => void save()}>Guardar</button>
      </div>
      {!valid && <p className="error">Escribe un número entero entre 1 y 120.</p>}
      {message && <p className="ok-text" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
