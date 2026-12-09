import { Clock, Settings2, Upload } from 'lucide-react'
import InfoBox from '../../components/InfoBox'
import PageTitle from './PageTitle'
import { useAdmin } from './AdminContext'
import BulkImport from './BulkImport'
import TravelTimes from './TravelTimes'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'

// Settings of ONE carrera (the one open in the address): loading it from a file and the delay times. Nothing else: the state and the list of what
// is missing live in "Resumen y control" (one place), and what happens DURING the race too. Creating a carrera is done in "Todas las carreras".
export default function Carrera() {
  const { event, reload } = useAdmin()
  return (
    <>
      <PageTitle step={1}>Configuración</PageTitle>
      <InfoBox icon={<Settings2 size={24} aria-hidden="true" />} title="¿Qué se configura aquí?">
        <p>Los ajustes de esta carrera que no son de un grupo ni de una base: cuánto puede tardar un grupo en llegar a la siguiente base, y la carga de todo desde un archivo.</p>
        <p>Si un grupo pasa más del tiempo permitido entre que termina una base y llega a la siguiente, suena una alerta a sus corredores y la ves en «En vivo». Hay un tiempo general y cada tramo puede tener el suyo.</p>
        <p>Con una plantilla de Word o Excel puedes cargar de una vez los grupos, las bases, las personas, los cruces y los tiempos; antes de crear nada ves una vista previa con los errores.</p>
      </InfoBox>
      {/* two sections, each the full width: a long list of legs never leaves an empty column beside it */}
      <section className="config-section" aria-labelledby="cfg-alerts">
        <header className="config-section-head">
          <span className="config-section-icon" aria-hidden="true"><Clock size={20} /></span>
          <h2 id="cfg-alerts">Alertas de demora</h2>
        </header>
        {event && <TravelSetting key={event.id} eventId={event.id} minutes={event.max_travel_minutes} onSaved={reload} />}
        {event && <TravelTimes key={`t-${event.id}`} eventId={event.id} defaultMinutes={event.max_travel_minutes} />}
      </section>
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

// Maximum time a group may take between two bases before the alerts go off: one compact row (what it is, the minutes and Guardar).
export function TravelSetting({ eventId, minutes, onSaved }: { eventId: string; minutes: number; onSaved: () => Promise<void> }) {
  const [value, setValue] = useState(String(minutes))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const parsed = Number(value)
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 120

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
    <section className="card travel-general">
      <div className="travel-general-text">
        <h3>Tiempo general de traslado</h3>
        <p className="muted">
          Si un grupo tarda más que esto entre terminar una base y llegar a la siguiente, a sus corredores les suena una alerta (cada 30 s y al
          teléfono) y la ves en Resumen y control. Vale para los tramos sin tiempo propio.
        </p>
      </div>
      <div className="travel-general-field">
        <label className="leg-input big">
          <input type="number" inputMode="numeric" min={1} max={120} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Tiempo máximo general en minutos" />
          <span>min</span>
        </label>
        <button disabled={busy || !valid || parsed === minutes} onClick={() => void save()}>Guardar</button>
      </div>
      {!valid && <p className="error">Escribe un número entero entre 1 y 120.</p>}
      {message && <p className="ok-text">{message}</p>}
      {error && <p className="error">{error}</p>}
    </section>
  )
}
