import { Stamp } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BadgeArt from '../../components/BadgeArt'
import { loadBadgeItems, type BadgeItem } from '../../lib/badges'
import { toneOf } from '../../lib/groupTone'
import { workshopLink } from '../../lib/sealElements'
import { supabase } from '../../lib/supabase'
import PageTitle from './PageTitle'

// GLOBAL: the insignias are the logo of each group of careers (the little plant of Biomec, the circuit of Tronicas…) and the general one, for the
// careers that are not engineerings. They are shared by every carrera; they are not stamps (those belong to one carrera). They are not created by
// hand: a group of careers brings its own when it is created (Carreras y temáticas) and the general one is always there. Here they are shown, three to
// a row, with the careers each one stands for; its picture is given in the seal workshop (Sellos → Insignias).
export default function Insignias() {
  const [items, setItems] = useState<BadgeItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const list = await loadBadgeItems()
    if (!list) return setError('Falta aplicar la migración 0036.')
    setError(null)
    setItems(list)
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  return <InsigniasView items={items ?? []} loading={items === null && !error} error={error} />
}

export function InsigniasView({ items, loading = false, error = null }: { items: BadgeItem[]; loading?: boolean; error?: string | null }) {
  const groups = items.filter((i) => i.group).map((i) => i.group!)
  const keyOf = (id: string) => items.find((i) => i.group?.id === id)?.badge?.key
  const missing = items.some((i) => !i.badge) // the database has not got the general insignia (or one of the groups) yet: migration 0055
  return (
    <>
      <PageTitle>Insignias</PageTitle>
      {error && <p className="error" role="alert">{error}</p>}
      {missing && !error && <p className="warn">Falta aplicar la migración 0055 (una insignia por grupo de carreras y la general) en Supabase.</p>}
      <p className="muted badge-note">Una insignia por cada grupo de carreras y la general. Salen solas de los grupos de <Link to="/admin/programas">Carreras y temáticas</Link>; su imagen se sube en <Link to={workshopLink('badge', null)}>Sellos</Link>.</p>

      <div className="badge-grid">
        {items.map((item) => {
          const tone = item.group ? toneOf(groups, item.group, keyOf) : {}
          return (
            <section key={item.key} className={`card badge-card${tone.className ? ` ${tone.className}` : ''}`} style={tone.style}>
              <div className="badge-art"><BadgeArt item={item} size={140} /></div>
              <div className="badge-info">
                <h2>{item.general ? 'Insignia general' : item.name}</h2>
                <small className="muted">{item.general ? 'Las carreras que no son ingenierías' : item.careers.length === 0 ? 'Sin carreras todavía' : item.careers.length === 1 ? '1 carrera' : `${item.careers.length} carreras`}</small>
              </div>
              {item.careers.length > 0 && (
                <ul className="badge-careers" aria-label={`Carreras de ${item.name}`}>
                  {item.careers.map((c) => <li key={c} className="person-chip">{c}</li>)}
                </ul>
              )}
              <Link className="ghost btn-like badge-edit" to={workshopLink('badge', null, item.key)}><Stamp size={16} aria-hidden="true" /> {item.badge?.image_path ? 'Cambiar imagen' : 'Subir imagen'}</Link>
            </section>
          )
        })}
        {loading && <p className="muted">Cargando…</p>}
      </div>
    </>
  )
}
