import { Eraser, ImageUp } from 'lucide-react'
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { SIGNATURE_HEIGHT as H, signaturePath, SIGNATURE_WIDTH as W, type Stroke } from '../lib/passportWords'
import { signatureFromImage } from '../lib/signatureImage'
import Signature from './Signature'

// Where the person signs with a finger or the mouse. What was already signed is shown until it is erased; a picture of the signature can be
// uploaded instead of drawing it.
export default function SignaturePad({ value, onChange }: { value: string | null; onChange: (signature: string | null) => void }) {
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [failed, setFailed] = useState<string | null>(null)
  const drawing = useRef<number | null>(null)
  const line = useRef<Stroke[]>([])
  const saved = value !== null && strokes.length === 0

  const at = (e: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const box = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H]
  }
  // The points are read from the event here, while it lasts, and kept in a ref so that lifting the finger sees all of them.
  const draw = (next: Stroke[]) => {
    line.current = next
    setStrokes(next)
  }
  function down(e: ReactPointerEvent<SVGSVGElement>) {
    if (saved) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = e.pointerId
    draw([...line.current, [at(e)]])
  }
  function move(e: ReactPointerEvent<SVGSVGElement>) {
    if (drawing.current !== e.pointerId) return
    const point = at(e)
    const stroke = line.current[line.current.length - 1]
    const last = stroke[stroke.length - 1]
    if (Math.hypot(point[0] - last[0], point[1] - last[1]) < 3) return
    draw([...line.current.slice(0, -1), [...stroke, point]])
  }
  function up(e: ReactPointerEvent<SVGSVGElement>) {
    if (drawing.current !== e.pointerId) return
    drawing.current = null
    onChange(signaturePath(line.current) || null)
  }
  function erase() {
    draw([])
    setFailed(null)
    onChange(null)
  }
  async function upload(file: File) {
    setFailed(null)
    try {
      const picture = await signatureFromImage(file)
      draw([])
      onChange(picture)
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'No se pudo leer la imagen.')
    }
  }

  return (
    <div className="signature-pad">
      <div className="signature-sheet">
        {saved ? (
          <Signature data={value} />
        ) : (
          <svg className="signature signature-draw" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Firma aquí con el dedo o el mouse" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <path d={signaturePath(strokes)} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        <span className="signature-line" aria-hidden="true">{saved || strokes.length ? 'Firma' : 'Firma aquí'}</span>
      </div>
      <div className="signature-actions">
        <button type="button" className="ghost" disabled={!value && strokes.length === 0} onClick={erase}><Eraser size={16} aria-hidden="true" /> {saved ? 'Firmar de nuevo' : 'Borrar firma'}</button>
        <label className="btn-like ghost">
          <ImageUp size={16} aria-hidden="true" /> Subir imagen
          <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f) }} />
        </label>
      </div>
      {failed && <p className="error" role="alert">{failed}</p>}
    </div>
  )
}
