import { Check, ImageOff, LoaderCircle, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { hslToHex } from '../lib/color'
import { pictureToInk } from '../lib/customSeals'
import { confirmDialog } from '../lib/dialog'
import { SHAPES, SHAPE_LABEL, type SealShape } from '../lib/eventSeals'
import { errMsg } from '../pages/admin/AdminContext'
import ColorPick from './ColorPick'
import EventSealView from './EventSealView'

export interface SealDesign {
  shape: SealShape
  color: string
  imagePath: string | null // the picture uploaded for it (null: none)
  imageUrl: string | null
}
export type SealImage = { blob: Blob } | 'keep' | 'remove'

// A handful of colours to start from (the colour wheel of ColorPick is there for any other)
const PALETTE = [0, 28, 48, 140, 178, 214, 262, 318].map((h) => hslToHex(h, 62, 42))

/** The colour of a seal: the colour wheel (ColorPick) and a few colours to start from. */
export function ColorField({ color, onChange, disabled }: { color: string; onChange: (hex: string) => void; disabled?: boolean }) {
  return (
    <div className="color-row">
      <ColorPick value={color} onChange={onChange} disabled={disabled} label="Color del sello" />
      <div className="swatches" role="group" aria-label="Colores para empezar">
        {PALETTE.map((c) => (
          <button key={c} type="button" className={`swatch${color.toLowerCase() === c.toLowerCase() ? ' on' : ''}`} style={{ background: c }} aria-label={`Usar el color ${c}`} title={c} disabled={disabled} onClick={() => onChange(c)}>
            {color.toLowerCase() === c.toLowerCase() && <Check size={14} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  )
}

/** What the confirmation of the reset button says: going back to the seal the app brings, or taking the seal away. */
export function resetQuestion(name: string, label: string): { title: string; message: string; confirmLabel: string } {
  // «Volver al de siempre» / «Volver al de 2710»: back to the seal the app brings (for a carrera, named by its induction)
  const back = /^volver al de (.+)$/i.exec(label.trim())
  return back
    ? { title: `¿Volver al sello de ${back[1]}?`, message: `Se borra el sello editado de «${name}» y vuelve el que trae la app. Esto no se puede deshacer.`, confirmLabel: `Sí, volver al de ${back[1]}` }
    : { title: `¿${label}?`, message: `Se borra el sello de «${name}». Esto no se puede deshacer.`, confirmLabel: `Sí, ${label.charAt(0).toLowerCase()}${label.slice(1)}` }
}

// The editor of ONE seal, as a small studio inside the pop-up of the workshop (SealModal): the seal big on the left, and on the right its three
// decisions in order: the shape (every one drawn), then the colour and the picture (turned into ink) side by side, with the buttons at the bottom.
// It does not know what the seal is for: the page that opens it saves it. `fallbackImage` is the picture the app brings, kept while none is uploaded.
export default function SealEditor({
  name,
  design,
  fallbackImage,
  builtIn,
  defaultColor,
  others = [],
  resetLabel,
  onSave,
  onReset,
  onCancel,
}: {
  name: string
  design?: SealDesign | null
  fallbackImage?: string | null
  builtIn?: ReactNode // a whole logo the app brings for it (a generation): shown as it is until the coordi chooses something else
  defaultColor: string
  others?: { shape: string; color: string; image_path: string | null }[] // the other seals of the same kind in the same carrera: two cannot look alike
  resetLabel?: string
  onSave: (shape: SealShape, color: string, image: SealImage) => Promise<string | null>
  onReset?: () => Promise<string | null>
  onCancel?: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [shape, setShape] = useState<SealShape>(design?.shape ?? 'circle')
  const [color, setColor] = useState(design?.color ?? defaultColor)
  const [file, setFile] = useState<File | null>(null)
  const [invert, setInvert] = useState(false)
  const [removeImage, setRemoveImage] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const showsLogo = Boolean(builtIn) && !design && !touched // nothing was chosen: what everybody sees is the logo, and saving would hide it

  // the picture is turned into ink in the browser for the preview; a picture the browser cannot read (a HEIC, a broken file) says so instead of
  // leaving the seal waiting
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
        setPreview(null)
        setFile(null)
        setMsg('No se pudo leer esa imagen. Prueba con una PNG, JPG o WebP.')
      })
      .finally(() => !cancelled && setPreparing(false))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [file, invert])

  const shownImage = file ? preview : removeImage ? null : (design?.imageUrl ?? fallbackImage ?? null)
  const keepsImage = !file && !removeImage ? (design?.imagePath ?? null) : null
  const hasImage = Boolean(file || (design?.imagePath && !removeImage))
  const duplicate = others.find((o) => o.shape === shape && o.color.toLowerCase() === color.toLowerCase() && (o.image_path ?? '') === (file ? '\0new' : (keepsImage ?? '')))

  async function save() {
    setBusy(true)
    setMsg(null)
    try {
      const image: SealImage = file ? { blob: await pictureToInk(file, invert) } : removeImage ? 'remove' : 'keep'
      const err = await onSave(shape, color, image)
      if (err) setMsg(err)
    } catch (e) {
      setMsg(errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  async function reset() {
    if (!onReset) return
    if (!(await confirmDialog({ ...resetQuestion(name, resetLabel ?? 'Quitar sello'), tone: 'danger', icon: 'warning', cancelLabel: 'No, dejarlo como está' }))) return
    setBusy(true)
    setMsg(null)
    const err = await onReset()
    if (err) setMsg(err)
    setBusy(false)
  }

  return (
    <div className="seal-editor seal-studio">
      <div className={`seal-stage${preparing ? ' preparing' : ''}`} style={{ ['--stage' as string]: color }}>
        {showsLogo ? builtIn : <EventSealView shape={shape} color={color} imageUrl={shownImage} initial={name} size={168} label="Previsualización del sello" />}
        <small>{preparing ? <><LoaderCircle size={14} className="spin" aria-hidden="true" /> Preparando la imagen…</> : showsLogo ? 'El logo que trae la app' : builtIn && !design ? 'Si lo guardas, reemplaza al logo' : 'Así se verá el sello'}</small>
      </div>

      <div className="seal-fields">
        {Boolean(builtIn) && (showsLogo
          ? <p className="muted">Este es el sello de «{name}». Para cambiarlo, elige una forma, un color o una imagen.</p>
          : design ? <p className="warn">La app trae un logo para «{name}» y este sello lo tapa. Con «{resetLabel}» vuelve el logo.</p> : null)}
        <section className="seal-field">
          <h4>Forma</h4>
          <div className="shape-grid" role="radiogroup" aria-label="Forma">
            {SHAPES.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={!showsLogo && shape === s} aria-label={SHAPE_LABEL[s]} className={`shape-option${!showsLogo && shape === s ? ' on' : ''}`} onClick={() => { setShape(s); setTouched(true) }}>
                <EventSealView shape={s} color={color} initial={name} size={36} label="" />
                <span>{SHAPE_LABEL[s]}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="seal-field-pair">
          <section className="seal-field">
            <h4>Color</h4>
            <ColorField color={color} onChange={(c) => { setColor(c); setTouched(true) }} disabled={busy} />
          </section>

          <section className="seal-field">
            <h4>Imagen</h4>
            <div className="image-row">
              <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="Imagen del sello" onChange={(e) => { setMsg(null); setFile(e.target.files?.[0] ?? null); setRemoveImage(false); setTouched(true); e.target.value = '' }} />
              <button type="button" className="ghost" disabled={busy || preparing} onClick={() => input.current?.click()}>
                <Upload size={16} aria-hidden="true" /> {file ? 'Elegir otra imagen' : hasImage ? 'Cambiar imagen' : 'Subir imagen'}
              </button>
              {hasImage && (
                <button type="button" className="ghost" disabled={busy || preparing} onClick={() => { setFile(null); setRemoveImage(true) }}>
                  <ImageOff size={16} aria-hidden="true" /> Quitar imagen
                </button>
              )}
            </div>
            {file && <small className="muted file-name">{file.name}</small>}
            {hasImage && (
              <label className="switch-row">
                <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} />
                <span>Mi dibujo es claro sobre fondo oscuro</span>
              </label>
            )}
            <small className="muted">PNG, JPG o WebP. La imagen se vuelve tinta del color del sello.</small>
          </section>
        </div>

        {duplicate && <p className="warn">Otro sello de este tipo en esta carrera ya usa este diseño: cambia la forma, el color o la imagen.</p>}
        {msg && <p className="error" role="alert">{msg}</p>}
      </div>

      <footer className="seal-actions">
        {onReset && <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={() => void reset()}>{resetLabel ?? 'Quitar sello'}</button>}
        {onCancel && <button type="button" className="ghost danger" disabled={busy} onClick={onCancel}>Cancelar</button>}
        <button type="button" className="seal-save" disabled={busy || preparing || showsLogo || Boolean(duplicate)} onClick={() => void save()}>{busy ? 'Guardando…' : 'Guardar sello'}</button>
      </footer>
    </div>
  )
}
