import { Medal, RotateCcw, Upload } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BadgeArt from '../../components/BadgeArt'
import InfoBox from '../../components/InfoBox'
import { clearBadgeImage, loadBadgeItems, saveBadgeImage, type BadgeItem } from '../../lib/badges'
import { loadCatalog } from '../../lib/catalog'
import { inductorsFilterLink } from '../../lib/inductors'
import { confirmDialog } from '../../lib/dialog'
import { toneOf } from '../../lib/groupTone'
import { supabase } from '../../lib/supabase'
import { errMsg } from './AdminContext'
import PageTitle from './PageTitle'

// GLOBAL: the insignias are the logo of each group of careers (the little plant of Biomec, the circuit of Tronicas…) and the general one, for the
// careers that are not engineerings. They are shared by every carrera; they are not stamps (those belong to one carrera). They are not created by
// hand: a group of careers brings its own when it is created (Carreras y temáticas) and the general one is always there. Each one is the medal of the
// Javeriana, and the only thing to give it is the picture that goes in the middle as its logo: it is uploaded right here, in its card.
export default function Insignias() {
  const [items, setItems] = useState<BadgeItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const list = await loadBadgeItems()
    if (!list) return setError('Falta aplicar la migración 0036.')
    setItems(list)
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => Promise<string | null>) {
    setBusy(true)
    setError(null)
    try {
      const err = await action()
      if (err) setError(err)
      await load()
      await loadCatalog() // the medal of the passports reads the pictures from the catalog
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <InsigniasView
      items={items ?? []}
      loading={items === null && !error}
      error={error}
      busy={busy}
      onImage={(item, file) => item.badge && void run(() => saveBadgeImage(item.badge!, file))}
      onClear={async (item) => {
        if (!item.badge?.image_path) return
        if (!(await confirmDialog({ title: `¿Quitar la imagen de ${item.general ? 'la insignia general' : item.name}?`, message: 'La medalla vuelve a verse con su dibujo de siempre.', confirmLabel: 'Quitar imagen', tone: 'danger', icon: 'trash' }))) return
        void run(() => clearBadgeImage(item.badge!))
      }}
    />
  )
}

interface ViewProps {
  items: BadgeItem[]
  loading?: boolean
  error?: string | null
  busy?: boolean
  onImage?: (item: BadgeItem, file: File) => void
  onClear?: (item: BadgeItem) => void
}

export function InsigniasView({ items, loading = false, error = null, busy = false, onImage, onClear }: ViewProps) {
  const groups = items.filter((i) => i.group).map((i) => i.group!)
  const keyOf = (id: string) => items.find((i) => i.group?.id === id)?.badge?.key
  const missing = items.some((i) => !i.badge) // the database has not got the general insignia (or one of the groups) yet: migration 0055
  return (
    <>
      <PageTitle>Insignias</PageTitle>
      <InfoBox icon={<Medal size={24} aria-hidden="true" />} title="¿Qué es una insignia?" footer="Amar y servir">
        <p>Una insignia es la medalla que identifica a un grupo de carreras en la Javeriana.</p>
        <p>Hay una por cada grupo y la insignia general, para las carreras que no son ingenierías. Se ve en el pasaporte de cada persona, con la imagen que se sube aquí en el centro.</p>
        <p>Se representa con la Cruz San Pedro Claver porque es la distinción de la Javeriana que honra el servicio a los demás: sus ocho brazos abiertos son como un sol que se reparte y su cinta lleva los colores de la bandera de la Universidad, amarillo, blanco y azul.</p>
        <p>Llevarla es recordar que el saber vale por lo que se pone al servicio de otros.</p>
      </InfoBox>
      {error && <p className="error" role="alert">{error}</p>}
      {missing && !error && <p className="warn">Falta aplicar la migración 0055 (una insignia por grupo de carreras y la general) en Supabase.</p>}

      <div className="badge-grid">
        {items.map((item) => {
          const tone = item.group ? toneOf(groups, item.group, keyOf) : {}
          const has = Boolean(item.badge?.image_path)
          return (
            <section key={item.key} className={`card badge-card${item.general ? ' general' : ''}${tone.className ? ` ${tone.className}` : ''}`} style={tone.style}>
              <div className="badge-art"><BadgeArt item={item} size={140} /></div>
              <div className="badge-info">
                <h2>{item.general ? 'Insignia general' : item.name}</h2>
                <small className="muted">{item.general ? 'Las carreras que no son ingenierías' : item.careers.length === 0 ? 'Sin carreras todavía' : <Link to={inductorsFilterLink({ careers: item.careers })} title={`Ver en Inductores a quienes son de ${item.name}`}>{item.careers.length === 1 ? '1 carrera' : `${item.careers.length} carreras`}</Link>}</small>
              </div>
              {item.careers.length > 0 && (
                <ul className="badge-careers" aria-label={`Carreras de ${item.name}`}>
                  {item.careers.map((c) => <li key={c}><Link to={inductorsFilterLink({ careers: [c] })} className="person-chip" title={`Ver en Inductores a quienes son de ${c}`}>{c}</Link></li>)}
                </ul>
              )}
              <div className="badge-actions">
                <label className={`ghost btn-like badge-edit${busy || !item.badge ? ' disabled' : ''}`} title={item.badge ? 'Sube la imagen que va en el centro de la medalla' : 'Falta aplicar la migración 0055'}>
                  <Upload size={16} aria-hidden="true" /> {has ? 'Cambiar imagen' : 'Subir imagen'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy || !item.badge} aria-label={`Imagen de la insignia ${item.name}`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onImage?.(item, f) }} />
                </label>
                {has && <button type="button" className="ghost icon-btn" disabled={busy} onClick={() => onClear?.(item)} aria-label={`Quitar la imagen de ${item.name}`} title="Volver al dibujo de siempre"><RotateCcw size={16} /></button>}
              </div>
            </section>
          )
        })}
        {loading && <p className="muted">Cargando…</p>}
      </div>
    </>
  )
}
