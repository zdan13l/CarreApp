import { Upload } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { badgeImageProblem, clearBadgeImage, loadBadgeItems, saveBadgeImage, type BadgeItem } from '../lib/badges'
import { toneOf } from '../lib/groupTone'
import BadgeArt from './BadgeArt'

// The workshop section of the insignias: the same way seals are managed. There is one per group of careers and the general one; none is created or
// deleted here (a group brings its own), each one only gets its picture, or goes back to the drawing the app has for it.
export default function BadgesSection({ open, onToggle, onChanged }: { open: string | null; onToggle: (key: string | null) => void; onChanged?: () => void }) {
  const [items, setItems] = useState<BadgeItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const list = await loadBadgeItems()
    if (!list) return setError('Falta aplicar la migración 0036.')
    setItems(list)
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const groups = (items ?? []).filter((i) => i.group).map((i) => i.group!)
  const keyOf = (id: string) => items?.find((i) => i.group?.id === id)?.badge?.key
  const done = async (err: string | null) => {
    setError(err)
    if (!err) onToggle(null)
    await load()
    onChanged?.()
  }

  return (
    <section className="card">
      <h2>Insignias <span className="muted">· {items?.length ?? 0}</span></h2>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="seal-rows">
        {(items ?? []).map((item) => {
          const tone = item.group ? toneOf(groups, item.group, keyOf) : {}
          return (
            <li key={item.key}>
              <div className={`seal-row${tone.className ? ` ${tone.className}` : ''}`} style={tone.style}>
                <span className="gen-seal"><BadgeArt item={item} size={64} ribbon={false} /></span>
                <div className="grow">
                  <strong>{item.general ? 'Insignia general' : item.name}</strong>
                  <small className="muted">{item.badge?.image_path ? 'con su imagen' : 'el dibujo de siempre'}{item.general ? ' · las carreras que no son ingenierías' : ''}</small>
                </div>
                <button type="button" className="ghost" disabled={!item.badge} onClick={() => onToggle(open === item.key ? null : item.key)} aria-expanded={open === item.key} title={item.badge ? undefined : 'Falta aplicar la migración 0055'}>{item.badge?.image_path ? 'Cambiar imagen' : 'Subir imagen'}</button>
              </div>
              {open === item.key && item.badge && (
                <BadgeImageEditor
                  key={item.key}
                  item={item}
                  onSave={async (file) => done(await saveBadgeImage(item.badge!, file))}
                  onReset={item.badge.image_path ? async () => done(await clearBadgeImage(item.badge!)) : undefined}
                />
              )}
            </li>
          )
        })}
      </ul>
      <p className="muted">Las insignias salen solas de los grupos: para tener una nueva, crea un grupo en <Link to="/admin/programas">Carreras y temáticas</Link>.</p>
    </section>
  )
}

function BadgeImageEditor({ item, onSave, onReset }: { item: BadgeItem; onSave: (file: File) => Promise<void>; onReset?: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return setUrl(null)
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  const pick = (f: File | undefined) => {
    const p = f ? badgeImageProblem(f) : null
    setProblem(p)
    setFile(f && !p ? f : null)
  }
  async function run(action: () => Promise<void>) {
    setBusy(true)
    await action()
    setBusy(false)
  }

  return (
    <div className="seal-editor badge-image-editor">
      <p className="muted">Sube la imagen de la insignia ({item.general ? 'la general' : item.name}): PNG, JPG o WebP de hasta 2 MB. Se ve en las tarjetas de Insignias, en las de grupos y en el pasaporte.</p>
      <div className="logo-editor-pick">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} aria-label={`Imagen de la insignia ${item.name}`} />
        <button type="button" className="ghost" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" /> {file ? 'Elegir otra imagen' : 'Elegir imagen'}</button>
        {url && <img className="badge-preview" src={url} alt={`Así se verá la insignia ${item.name}`} width={96} height={96} />}
      </div>
      {problem && <p className="error" role="alert">{problem}</p>}
      <div className="row-edit">
        <button type="button" disabled={busy || !file} onClick={() => file && void run(() => onSave(file))}>{busy ? 'Guardando…' : 'Guardar imagen'}</button>
        {onReset && <button type="button" className="ghost danger" disabled={busy} onClick={() => void run(onReset)}>Volver al dibujo de siempre</button>}
      </div>
    </div>
  )
}
