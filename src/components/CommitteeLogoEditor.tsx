import { ImageUp, LoaderCircle, Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { committeeColour, type Committee } from '../lib/committees'
import { committeeLogoSvg, hexOfColour, logoInk } from '../lib/committeeLogo'
import { confirmDialog } from '../lib/dialog'
import { errMsg } from '../pages/admin/AdminContext'
import { resetQuestion } from './SealEditor'

const VERSIONS = [
  { key: 'dorado', title: 'Dorado sobre negro', note: 'quien coordina', gold: true, surface: 'negro' as const },
  { key: 'negro', title: 'De color sobre negro', note: 'tema oscuro', gold: false, surface: 'negro' as const },
  { key: 'blanco', title: 'De color sobre blanco', note: 'tema claro y PDF', gold: false, surface: 'blanco' as const },
]

// The editor of the logo of ONE committee, used by the seal workshop: only the picture is uploaded. The circle, the rings, the stars and the name are
// always the same (the template of every logo), and the three versions (golden on black, colour on black, colour on white) are drawn from it at once.
export default function CommitteeLogoEditor({
  committee,
  resetLabel,
  onSave,
  onReset,
  onCancel,
}: {
  committee: Committee
  resetLabel: string
  onSave: (blob: Blob) => Promise<string | null>
  onReset?: () => Promise<string | null>
  onCancel?: () => void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [invert, setInvert] = useState<boolean | null>(null) // null: guessed from the corners of the picture
  const [ink, setInk] = useState<{ blob: Blob; inverted: boolean } | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const colour = hexOfColour(committeeColour(committee.key, committee.ink, committee.color)) ?? 'gold'

  useEffect(() => {
    if (!file) return
    let live = true
    setError(null)
    logoInk(file, invert)
      .then((r) => {
        if (live) setInk(r)
      })
      .catch((e) => live && setError(errMsg(e)))
    return () => {
      live = false
    }
  }, [file, invert])

  useEffect(() => {
    if (!ink) return setUrl(null)
    const u = URL.createObjectURL(ink.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [ink])

  async function save() {
    if (!ink) return
    setBusy(true)
    const err = await onSave(ink.blob)
    setBusy(false)
    if (err) setError(err)
  }
  async function reset() {
    if (!onReset) return
    if (!(await confirmDialog({ ...resetQuestion(committee.name, resetLabel), tone: 'danger', icon: 'warning', cancelLabel: 'No, dejarlo como está' }))) return
    setBusy(true)
    const err = await onReset()
    setBusy(false)
    if (err) setError(err)
  }

  const preparing = Boolean(file && !ink && !error)
  return (
    <div className="seal-editor committee-logo-editor">
      <p className="muted logo-editor-intro">
        Sube solo la imagen: el círculo, los aros, las estrellas y el nombre «{committee.name}» ya están definidos. De ella se hacen solos los tres logos.
      </p>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { setInk(null); setError(null); setFile(e.target.files?.[0] ?? null); setInvert(null); e.target.value = '' }} aria-label={`Imagen del logo del comité ${committee.name}`} />
      {file && (
        <div className="logo-editor-pick">
          <button type="button" className="ghost" disabled={busy || preparing} onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" /> Elegir otra imagen</button>
          {ink && (
            <label className="switch-row">
              <input type="checkbox" checked={ink.inverted} onChange={(e) => setInvert(e.target.checked)} disabled={busy} />
              <span>Mi dibujo es claro sobre fondo oscuro</span>
            </label>
          )}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {preparing ? (
        <p className="logo-editor-wait"><LoaderCircle size={18} className="spin" aria-hidden="true" /> Preparando los tres logos…</p>
      ) : !url ? (
        <button type="button" className="upload-drop" disabled={busy} onClick={() => input.current?.click()}>
          <ImageUp size={28} aria-hidden="true" />
          <strong>Subir la imagen del comité</strong>
          <small>PNG, JPG o WebP; mejor un dibujo sobre fondo liso</small>
        </button>
      ) : url ? (
        <ul className="logo-versions" aria-label="Los tres logos que se crean">
          {VERSIONS.map((v) => (
            <li key={v.key} className={`logo-version ${v.surface}`}>
              <span role="img" aria-label={`${v.title}: ${committee.name}`} dangerouslySetInnerHTML={{ __html: committeeLogoSvg({ art: url, name: committee.name, ink: v.gold ? 'gold' : colour, surface: v.surface, uid: `${uid}${v.key}` }, 132) }} />
              <strong>{v.title}</strong>
              <small>{v.note}</small>
            </li>
          ))}
        </ul>
      ) : null}
      <footer className="seal-actions">
        {onReset && <button type="button" className="ghost danger seal-reset" disabled={busy} onClick={() => void reset()}>{resetLabel}</button>}
        {onCancel && <button type="button" className="ghost danger" disabled={busy} onClick={onCancel}>Cancelar</button>}
        <button type="button" className="seal-save" disabled={busy || !ink} onClick={() => void save()}>{busy ? 'Guardando…' : 'Guardar logo'}</button>
      </footer>
    </div>
  )
}
