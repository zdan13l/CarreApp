import { ImageUp, LoaderCircle, Plus, Stamp, Upload } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { MythPicture } from './InkSeals'
import SealCard from './SealCard'
import { ColorField } from './SealEditor'
import SealModal from './SealModal'
import { hslToHex } from '../lib/color'
import { confirmDialog } from '../lib/dialog'
import { loadCustomSeals, pictureToInk, removeSeal, uploadSeal } from '../lib/customSeals'
import { sealCount, type CustomSealRow, type MythSeal } from '../lib/seals'
import { supabase } from '../lib/supabase'
import { photoUrl } from '../lib/storage'

const CULTURES: Record<string, string> = { egipcia: 'Egipcia', nordica: 'Nórdica', griega: 'Griega', mexicana: 'Mexicana', china: 'China', otra: 'Otra' }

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

/** What the line of the extra seals says: how many bases the carrera has against the seals it can print, and what to do when they run out. */
export function capacityLine(bases: number, seals: number): { text: string; full: boolean } {
  const free = seals - bases
  if (free <= 0) return { text: `${bases} bases y ${seals} sellos: ya no caben más bases, sube un sello antes de crear otra`, full: true }
  return { text: `${bases} ${bases === 1 ? 'base' : 'bases'} y ${seals} sellos: caben ${free} ${free === 1 ? 'base más' : 'bases más'}`, full: false }
}

// The extra seals of the bases of ONE carrera, inside the Bases section of the seal workshop. Every base prints a different seal: the app brings
// fifteen (the ones of always) and here more are uploaded, only for this carrera (a carrera cannot have more bases than seals, migration 0034).
// Each extra seal is a card like the others; the last card uploads a new one in the pop-up of the workshop.
export default function CustomSealsManager({ eventId, eventName }: { eventId: string; eventName: string }) {
  const [custom, setCustom] = useState<CustomSealRow[]>([])
  const [bases, setBases] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  const load = useCallback(async () => {
    setCustom((await loadCustomSeals()).filter((r) => r.event_id === eventId))
    if (!supabase) return
    const { count } = await supabase.from('bases').select('id', { count: 'exact', head: true }).eq('event_id', eventId)
    setBases(count ?? 0)
  }, [eventId])
  useEffect(() => {
    void load()
  }, [load])

  const capacity = sealCount(eventId)
  const line = capacityLine(bases, capacity)

  async function remove(row: CustomSealRow) {
    if (!(await confirmDialog({ title: `¿Borrar el sello «${row.name}»?`, message: 'Las bases que lo tenían reciben otro sello. Esto no se puede deshacer.', confirmLabel: 'Sí, borrar sello', cancelLabel: 'No, dejarlo', tone: 'danger', icon: 'trash' }))) return
    setError(null)
    setNotice(null)
    const err = await removeSeal(row)
    if (err) setError(err)
    else await load()
  }

  return (
    <section className="custom-seals" aria-label={`Sellos extra de las bases de ${eventName}`}>
      <header className="custom-seals-head">
        <span className="seal-more-icon" aria-hidden="true"><Stamp size={22} /></span>
        <div className="custom-seals-title">
          <h3>Sellos extra para las bases</h3>
          <small>Cada base imprime un sello único, si esta carrera necesita más súbelos aquí</small>
        </div>
        <span className={`badge${line.full ? ' warn-tone' : ''}`}>{line.text}</span>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="ok-box">{notice}</p>}
      <ul className="seal-grid">
        {custom.map((r) => (
          <SealCard
            key={r.id}
            art={<SealFace seal={faceOf(r.id, r.name, photoUrl(r.path) ?? '', r.color, r.culture, r.story ?? '')} color={r.color} />}
            zoom={{ art: <span className="seal-zoom-face"><SealFace seal={faceOf(r.id, r.name, photoUrl(r.path) ?? '', r.color, r.culture, r.story ?? '')} color={r.color} /></span>, eyebrow: 'Sello extra de las bases', subtitle: eventName, color: r.color }}
            title={r.name}
            note={`${CULTURES[r.culture] ?? r.culture} · sello extra`}
            accent={{ ['--accent' as string]: r.color }}
            action="Borrar sello"
            onToggle={() => void remove(r)}
          />
        ))}
        <li className="card seal-card seal-card-add">
          <button type="button" className="seal-add" aria-haspopup="dialog" onClick={() => { setNotice(null); setOpen(true) }}>
            <span className="seal-add-icon" aria-hidden="true"><Plus size={26} /></span>
            <strong>Subir un sello extra</strong>
            <small>{custom.length === 0 ? 'Esta carrera usa solo los de la app' : `${custom.length} ${custom.length === 1 ? 'sello extra' : 'sellos extra'} en esta carrera`}</small>
          </button>
        </li>
      </ul>
      {open && (
        <SealModal eyebrow="Sello extra de las bases" title="Nuevo sello" subtitle={eventName} onClose={() => setOpen(false)}>
          <CustomSealEditor
            eventId={eventId}
            onCancel={() => setOpen(false)}
            onDone={async (name) => {
              setOpen(false)
              setNotice(`Sello «${name}» agregado.`)
              await load()
            }}
          />
        </SealModal>
      )}
    </section>
  )
}

/** Uploading ONE extra seal: the same studio as the editor of the workshop (the seal big on the left; the picture, its name and its colour). */
function CustomSealEditor({ eventId, onCancel, onDone }: { eventId: string; onCancel: () => void; onDone: (name: string) => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null)
  const [invert, setInvert] = useState(false)
  const [name, setName] = useState('')
  const [culture, setCulture] = useState('otra')
  const [color, setColor] = useState(() => hslToHex(170, 60, 35))
  const [story, setStory] = useState('')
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

  async function upload() {
    if (!file || !name.trim()) return
    setBusy(true)
    setMsg(null)
    try {
      const blob = await pictureToInk(file, invert)
      const err = await uploadSeal(blob, { name, culture, color, story, event_id: eventId })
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
        {preview ? (
          <span className="seal-stage-face"><SealFace seal={faceOf('preview', name, preview, color)} color={color} /></span>
        ) : (
          <span className="seal-stage-empty" aria-hidden="true"><ImageUp size={40} /></span>
        )}
        <small>{preparing ? <><LoaderCircle size={14} className="spin" aria-hidden="true" /> Preparando la imagen…</> : preview ? 'Así se verá el sello' : 'Sube la imagen para verlo'}</small>
      </div>

      <div className="seal-fields">
        <section className="seal-field">
          <h4>Imagen</h4>
          <input id={`custom-seal-file-${eventId}`} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="Imagen del sello extra" onChange={(e) => { setMsg(null); setFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
          {file ? (
            <>
              <div className="image-row">
                <button type="button" className="ghost" disabled={busy || preparing} onClick={pick}><Upload size={16} aria-hidden="true" /> Elegir otra imagen</button>
              </div>
              <small className="muted file-name">{file.name}</small>
              <label className="switch-row">
                <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} />
                <span>Mi dibujo es claro sobre fondo oscuro</span>
              </label>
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
            <select value={culture} onChange={(e) => setCulture(e.target.value)} aria-label="Cultura del sello">
              {Object.entries(CULTURES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
        <button type="button" className="ghost danger" disabled={busy} onClick={onCancel}>Cancelar</button>
        <button type="button" className="seal-save" disabled={busy || preparing || !file || !name.trim()} onClick={() => void upload()}>{busy ? 'Subiendo…' : 'Subir sello'}</button>
      </footer>
    </div>
  )
}
