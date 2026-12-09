import { ArrowRight, CircleAlert, CircleCheck, ImageUp, LoaderCircle, MapPin, Plus, Trash2, Upload } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { MythPicture } from './InkSeals'
import SealCard from './SealCard'
import SealEditor, { ColorField, type SealImage } from './SealEditor'
import SealModal from './SealModal'
import { hslToHex } from '../lib/color'
import { confirmDialog } from '../lib/dialog'
import { loadCustomSeals, pictureToInk, removeSeal, updateSeal, uploadSeal } from '../lib/customSeals'
import { imageUrl, removeEventSeal, saveEventSeal, type EventSeal } from '../lib/eventSeals'
import { SEAL_ORDER, sealOf, type CustomSealRow, type FrameKind, type MythSeal } from '../lib/seals'
import { photoUrl } from '../lib/storage'

/** A subtheme of the carrera an uploaded seal can belong to (0061); «otra» = none. */
export interface SealSubtheme {
  key: string
  name: string
}

// One seal at its real size, in its own ink.
export function SealFace({ seal, color }: { seal: MythSeal; color: string }) {
  return (
    <span className="seal-face" style={{ '--stamp-ink': color } as CSSProperties}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        <g className="stamp-ink">
          <MythPicture seal={seal} />
        </g>
      </svg>
    </span>
  )
}
const faceOf = (id: string, name: string, file: string, color: string, culture = 'otra', story = ''): MythSeal => ({ key: id, name, story, culture, frame: 'circle', file, color })

/** The most seals of bases a carrera has (0060): one per base, and no Carrera has had more than 15 bases. */
export const POOL_SIZE = 15

/** What the summary of the seals of a carrera says. The 15 are a maximum, not a goal: a carrera of 4 bases is complete with 4 seals. What is
 * missing is a seal for a base that has none (it prints the generic one); then the advice says whether to choose one of the unused seals (in the
 * Bases of the carrera) or to upload more. */
export function poolSummary(loaded: number, used: number, bases: number) {
  const room = Math.max(0, POOL_SIZE - loaded) // how many more can be uploaded
  const generic = Math.max(0, bases - used) // bases without a seal
  const unused = Math.max(0, loaded - used)
  const full = room === 0
  const covered = generic === 0 // every base prints a seal of its own
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  let advice = ''
  if (!covered) {
    if (unused > 0) advice = `Hay ${n(unused, 'sello', 'sellos')} sin usar: elige ${generic === 1 ? 'uno para esa base' : 'uno para cada una'} en las Bases de la carrera.`
    else if (!full) advice = `Sube ${n(Math.min(generic, room), 'sello más', 'sellos más')} para que cada base tenga el suyo.`
    else advice = 'La carrera tiene más bases que los 15 sellos posibles: las que sobran imprimen el genérico.'
  }
  return {
    loaded: `${loaded} de ${POOL_SIZE}`,
    room: full ? 'Están los 15: ya no se pueden subir más' : covered && bases > 0 ? `Cada base tiene el suyo · caben ${n(room, 'más', 'más')}` : `Caben ${n(room, 'sello más', 'sellos más')}`,
    used: bases === 0 ? 'Esta carrera no tiene bases todavía' : `${used === 1 ? 'Lo usa' : 'Los usan'} ${used} de ${bases === 1 ? 'su única base' : `sus ${bases} bases`} · ${unused} sin usar`,
    generic: generic === 0 ? '' : `${n(generic, 'base imprime', 'bases imprimen')} el sello genérico con su nombre`,
    title: covered ? '' : `${n(generic, 'base sin sello propio', 'bases sin sello propio')}`,
    advice,
    full,
    covered,
  }
}

export interface PoolBase {
  id: string
  name: string
  sealKey?: string | null
}
interface PoolEntry {
  key: string
  seal: MythSeal
  color: string
  edit?: EventSeal // one of the 15 of the app, edited for this carrera
  row?: CustomSealRow // a seal uploaded for this carrera
}

// The seals of the bases of ONE carrera, inside the Bases section of the seal workshop. Here they are only LOADED and EDITED: a carrera has up to
// fifteen (the 15 of the app when its theme is Mitologías, or the ones uploaded for it); the summary says how many there are and how many bases
// print them. Which base prints which seal is chosen inside the carrera, in its Bases step (0060).
export default function CustomSealsManager({ eventId, eventName, induction, appSeals, bases, seals, subthemes = [], locked = false, onChanged }: {
  eventId: string
  eventName: string
  induction: string // «de 2710»: names the drawing the app brings
  appSeals: boolean
  bases: PoolBase[]
  seals: EventSeal[]
  subthemes?: SealSubtheme[] // the subthemes of the theme of this carrera (Frutería in the test one, Mitologías in 2710…)
  locked?: boolean
  onChanged?: () => Promise<void>
}) {
  const [custom, setCustom] = useState<CustomSealRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null) // 'new' or the key of the seal being edited

  const load = useCallback(async () => {
    setCustom((await loadCustomSeals()).filter((r) => r.event_id === eventId))
  }, [eventId])
  useEffect(() => {
    void load()
  }, [load])
  const changed = async () => {
    await load()
    await onChanged?.()
  }

  const pool: PoolEntry[] = [
    ...(appSeals
      ? SEAL_ORDER.map((key) => {
          const base = sealOf(key)
          const edit = seals.find((x) => x.kind === 'seal' && x.ref === key)
          const seal: MythSeal = edit ? { ...base, frame: edit.shape as FrameKind, color: edit.color, file: imageUrl(edit.image_path) ?? base.file } : base
          return { key: key as string, seal, color: edit?.color ?? `var(--seal-${key})`, edit }
        })
      : []),
    ...custom.map((r) => ({ key: r.id, seal: faceOf(r.id, r.name, photoUrl(r.path) ?? '', r.color, r.culture, r.story ?? ''), color: r.color, row: r })),
  ]
  const userOf = new Map(bases.filter((b) => b.sealKey).map((b) => [b.sealKey as string, b.name]))
  const used = pool.filter((x) => userOf.has(x.key)).length
  const sum = poolSummary(pool.length, used, bases.length)
  const editing = pool.find((x) => x.key === open)
  const close = () => setOpen(null)

  async function remove(row: CustomSealRow): Promise<string | null> {
    if (!(await confirmDialog({ title: `¿Borrar el sello «${row.name}»?`, message: 'Deja de estar entre los sellos de esta carrera. Esto no se puede deshacer.', confirmLabel: 'Sí, borrar sello', cancelLabel: 'No, dejarlo', tone: 'danger', icon: 'trash' }))) return null
    const err = await removeSeal(row)
    if (!err) {
      close()
      setNotice(`Sello «${row.name}» borrado.`)
      await changed()
    }
    return err
  }

  return (
    <section className="custom-seals base-pool" aria-label={`Sellos de las bases de ${eventName}`}>
      <div className="pool-summary">
        <div className={`card pool-stat${sum.covered ? ' full' : ' short'}`}>
          <span className="pool-stat-icon" aria-hidden="true">{sum.covered ? <CircleCheck size={22} /> : <CircleAlert size={22} />}</span>
          <div className="pool-stat-text">
            <strong className="pool-stat-number">{sum.loaded}</strong>
            <span className="pool-stat-label">sellos cargados</span>
            <small>{sum.room}</small>
          </div>
          <span className="pool-meter" aria-hidden="true">
            {Array.from({ length: POOL_SIZE }, (_, i) => <i key={i} className={i < pool.length ? 'on' : ''} />)}
          </span>
        </div>
        <div className={`card pool-stat${sum.covered ? '' : ' short'}`}>
          <span className="pool-stat-icon" aria-hidden="true"><MapPin size={22} /></span>
          <div className="pool-stat-text">
            <strong className="pool-stat-number">{used}</strong>
            <span className="pool-stat-label">{used === 1 ? 'sello en uso' : 'sellos en uso'}</span>
            <small>{sum.used}</small>
            {sum.generic && <small className="pool-stat-warn">{sum.generic}</small>}
          </div>
        </div>
      </div>
      {!sum.covered && !locked && (
        <aside className="card pool-missing" role="status">
          <span className="pool-missing-icon" aria-hidden="true"><CircleAlert size={22} /></span>
          <span className="pool-missing-text">
            <strong>{sum.title}</strong>
            <small>Mientras tanto imprime{bases.length - used === 1 ? '' : 'n'} un sello genérico con su nombre. {sum.advice}</small>
          </span>
          {bases.length - used > 0 && pool.length > used && (
            <Link to={`/admin/carreras/${eventId}/bases`} className="btn-like">Elegir en Bases <ArrowRight size={16} aria-hidden="true" /></Link>
          )}
        </aside>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="ok-box">{notice}</p>}
      <ul className="seal-grid">
        {pool.map((x) => {
          const user = userOf.get(x.key)
          return (
            <SealCard
              key={x.key}
              art={<SealFace seal={x.seal} color={x.color} />}
              zoom={{ art: <span className="seal-zoom-face"><SealFace seal={x.seal} color={x.color} /></span>, eyebrow: 'Sello de las bases', subtitle: eventName, color: x.color }}
              title={x.seal.name}
              note={user ? `Lo usa: ${user}` : 'Sin usar'}
              accent={{ ['--accent' as string]: x.color }}
              action={locked ? undefined : 'Editar'}
              disabled={locked}
              popup
              onToggle={() => { setNotice(null); setError(null); setOpen(x.key) }}
            />
          )
        })}
        {!locked && (
          <li className="card seal-card seal-card-add">
            <button type="button" className="seal-add" aria-haspopup="dialog" disabled={sum.full} onClick={() => { setNotice(null); setOpen('new') }}>
              <span className="seal-add-icon" aria-hidden="true"><Plus size={26} /></span>
              <strong>Subir un sello</strong>
              <small>{sum.full ? 'Ya están los 15 de esta carrera' : sum.room}</small>
            </button>
          </li>
        )}
      </ul>
      {open === 'new' && !sum.full && (
        <SealModal eyebrow="Sello de las bases" title="Nuevo sello" subtitle={eventName} onClose={close}>
          <CustomSealEditor
            eventId={eventId}
            subthemes={subthemes}
            onCancel={close}
            onDone={async (name) => {
              close()
              setNotice(`Sello «${name}» agregado.`)
              await changed()
            }}
          />
        </SealModal>
      )}
      {editing?.row && (
        <SealModal eyebrow="Sello de las bases" title={editing.row.name} subtitle={eventName} accent={editing.color} onClose={close}>
          <CustomSealEditor
            eventId={eventId}
            subthemes={subthemes}
            row={editing.row}
            onCancel={close}
            onRemove={() => remove(editing.row!)}
            onDone={async (name) => {
              close()
              setNotice(`Sello «${name}» guardado.`)
              await changed()
            }}
          />
        </SealModal>
      )}
      {editing && !editing.row && (
        <SealModal eyebrow="Sello de las bases" title={editing.seal.name} subtitle={eventName} accent={editing.color} onClose={close}>
          <SealEditor
            name={editing.seal.name}
            design={editing.edit ? { shape: editing.edit.shape, color: editing.edit.color, imagePath: editing.edit.image_path, imageUrl: imageUrl(editing.edit.image_path) } : null}
            fallbackImage={sealOf(editing.key).file}
            defaultColor={hslToHex(((SEAL_ORDER as string[]).indexOf(editing.key) * 47 + 20) % 360, 62, 40)}
            others={seals.filter((x) => x.kind === 'seal' && x.ref !== editing.key)}
            resetLabel={`Volver al ${induction}`}
            onReset={
              editing.edit
                ? async () => {
                    const err = await removeEventSeal(editing.edit!)
                    if (!err) {
                      close()
                      await changed()
                    }
                    return err
                  }
                : undefined
            }
            onSave={async (shape, color, image: SealImage) => {
              const err = await saveEventSeal(editing.edit, { event_id: eventId, kind: 'seal', ref: editing.key, shape, color }, image)
              if (!err) {
                close()
                setNotice(`Sello «${editing.seal.name}» guardado.`)
                await changed()
              } else setError(err)
              return err
            }}
            onCancel={close}
          />
        </SealModal>
      )}
    </section>
  )
}

/** Uploading ONE seal of the bases, or changing one already uploaded (`row`): the same studio as the editor of the workshop (the seal big on the
 * left; the picture, its name and its colour). */
function CustomSealEditor({ eventId, subthemes, row, onCancel, onDone, onRemove }: { eventId: string; subthemes: SealSubtheme[]; row?: CustomSealRow; onCancel: () => void; onDone: (name: string) => Promise<void>; onRemove?: () => Promise<string | null> }) {
  const [file, setFile] = useState<File | null>(null)
  const [invert, setInvert] = useState(false)
  const [name, setName] = useState(row?.name ?? '')
  const [culture, setCulture] = useState(row?.culture ?? 'otra')
  const [color, setColor] = useState(() => row?.color ?? hslToHex(170, 60, 35))
  const [story, setStory] = useState(row?.story ?? '')
  const [preview, setPreview] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const pick = () => document.getElementById(`custom-seal-file-${eventId}`)?.click()

  // the picture turned into ink, shown before uploading
  useEffect(() => {
    let url: string | null = null
    let cancelled = false
    if (!file) {
      setPreview(null)
      setPreparing(false)
      return
    }
    setPreparing(true)
    void pictureToInk(file, invert, 256)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setPreview(url)
      })
      .catch(() => {
        if (cancelled) return
        setFile(null)
        setMsg('No se pudo leer esa imagen. Prueba con una PNG, JPG o WebP.')
      })
      .finally(() => !cancelled && setPreparing(false))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [file, invert])

  const current = row ? photoUrl(row.path) : null // the picture it already has
  async function upload() {
    if ((!file && !row) || !name.trim()) return
    setBusy(true)
    setMsg(null)
    try {
      const blob = file ? await pictureToInk(file, invert) : null
      const err = row ? await updateSeal(row, { name, culture, color, story }, blob) : await uploadSeal(blob!, { name, culture, color, story, event_id: eventId })
      if (err) setMsg(err)
      else await onDone(name.trim())
    } catch {
      setMsg('No se pudo leer la imagen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="seal-editor seal-studio">
      <div className={`seal-stage${preparing ? ' preparing' : ''}`} style={{ ['--stage' as string]: color }}>
        {preview || current ? (
          <span className="seal-stage-face"><SealFace seal={faceOf('preview', name, (preview ?? current)!, color)} color={color} /></span>
        ) : (
          <span className="seal-stage-empty" aria-hidden="true"><ImageUp size={40} /></span>
        )}
        <small>{preparing ? <><LoaderCircle size={14} className="spin" aria-hidden="true" /> Preparando la imagen…</> : preview ? 'Así se verá el sello' : 'Sube la imagen para verlo'}</small>
      </div>

      <div className="seal-fields">
        <section className="seal-field">
          <h4>Imagen</h4>
          <input id={`custom-seal-file-${eventId}`} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="Imagen del sello extra" onChange={(e) => { setMsg(null); setFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
          {file || current ? (
            <>
              <div className="image-row">
                <button type="button" className="ghost" disabled={busy || preparing} onClick={pick}><Upload size={16} aria-hidden="true" /> Elegir otra imagen</button>
              </div>
              {file && (
                <>
                  <small className="muted file-name">{file.name}</small>
                  <label className="switch-row">
                    <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} />
                    <span>Mi dibujo es claro sobre fondo oscuro</span>
                  </label>
                </>
              )}
            </>
          ) : (
            <button type="button" className="upload-drop compact" disabled={busy} onClick={pick}>
              <ImageUp size={26} aria-hidden="true" />
              <strong>Subir la imagen del sello</strong>
              <small>PNG, JPG o WebP; mejor un dibujo oscuro sobre fondo claro o transparente</small>
            </button>
          )}
        </section>

        <div className="seal-field-pair name-first">
          <section className="seal-field">
            <h4>Nombre</h4>
            <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Colibrí" aria-label="Nombre del sello" />
            <select value={culture} onChange={(e) => setCulture(e.target.value)} aria-label="Subtemática del sello">
              <option value="otra">Sin subtemática</option>
              {subthemes.map((t) => <option key={t.key} value={t.key}>Subtemática: {t.name}</option>)}
              {culture !== 'otra' && !subthemes.some((t) => t.key === culture) && <option value={culture}>{culture}</option>}
            </select>
            <input value={story} maxLength={400} onChange={(e) => setStory(e.target.value)} placeholder="Qué es (opcional): una frase para el inductor" aria-label="Qué es el sello (opcional)" />
          </section>
          <section className="seal-field">
            <h4>Color</h4>
            <ColorField color={color} onChange={setColor} disabled={busy} />
            <small className="muted">Distinto al de los demás sellos de esta carrera.</small>
          </section>
        </div>
        {msg && <p className="error" role="alert">{msg}</p>}
      </div>

      <footer className="seal-actions">
        {onRemove && (
          <button type="button" className="ghost danger seal-remove" disabled={busy} onClick={async () => { setMsg(null); const err = await onRemove(); if (err) setMsg(err) }}>
            <Trash2 size={16} aria-hidden="true" /> Borrar sello
          </button>
        )}
        <button type="button" className="ghost danger" disabled={busy} onClick={onCancel}>Cancelar</button>
        <button type="button" className="seal-save" disabled={busy || preparing || (!file && !row) || !name.trim()} onClick={() => void upload()}>{busy ? 'Guardando…' : row ? 'Guardar sello' : 'Subir sello'}</button>
      </footer>
    </div>
  )
}
