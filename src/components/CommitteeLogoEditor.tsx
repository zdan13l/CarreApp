import { Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { committeeColour, type Committee } from '../lib/committees'
import { committeeLogoSvg, hexOfColour, logoInk } from '../lib/committeeLogo'
import { errMsg } from '../pages/admin/AdminContext'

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
}: {
  committee: Committee
  resetLabel: string
  onSave: (blob: Blob) => Promise<string | null>
  onReset?: () => Promise<string | null>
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
    setBusy(true)
    const err = await onReset()
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <div className="seal-editor committee-logo-editor">
      <p className="muted">
        Sube solo la imagen: el círculo, los aros, las estrellas y el nombre «{committee.name}» ya están definidos, así todos los comités siguen la misma dinámica. De la imagen se hacen solos los tres logos.
      </p>
      <div className="logo-editor-pick">
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { setFile(e.target.files?.[0] ?? null); setInvert(null); e.target.value = '' }} aria-label={`Imagen del logo del comité ${committee.name}`} />
        <button type="button" className="ghost" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" /> {file ? 'Elegir otra imagen' : 'Subir imagen'}</button>
        {ink && (
          <label className="logo-editor-invert">
            <input type="checkbox" checked={ink.inverted} onChange={(e) => setInvert(e.target.checked)} disabled={busy} />
            Mi dibujo es claro sobre fondo oscuro
          </label>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {url ? (
        <ul className="logo-versions" aria-label="Los tres logos que se crean">
          {VERSIONS.map((v) => (
            <li key={v.key} className={`logo-version ${v.surface}`}>
              <span role="img" aria-label={`${v.title}: ${committee.name}`} dangerouslySetInnerHTML={{ __html: committeeLogoSvg({ art: url, name: committee.name, ink: v.gold ? 'gold' : colour, surface: v.surface, uid: `${uid}${v.key}` }, 132) }} />
              <strong>{v.title}</strong>
              <small>{v.note}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Elige la imagen para ver los tres logos.</p>
      )}
      <div className="row-edit">
        <button type="button" disabled={busy || !ink} onClick={() => void save()}>{busy ? 'Guardando…' : 'Guardar logo'}</button>
        {onReset && <button type="button" className="ghost danger" disabled={busy} onClick={() => void reset()}>{resetLabel}</button>}
      </div>
    </div>
  )
}
