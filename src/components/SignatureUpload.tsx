import { ImageUp, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { signatureFromImage } from '../lib/signatureImage'
import Signature from './Signature'

// The signature of the author: a picture of it is uploaded and turned into ink (the paper of the photo is removed).
export default function SignatureUpload({ value, name, onChange }: { value: string | null; name: string; onChange: (signature: string | null) => void }) {
  const [reading, setReading] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  async function upload(file: File) {
    setFailed(null)
    setReading(true)
    try {
      onChange(await signatureFromImage(file))
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'No se pudo leer la imagen.')
    }
    setReading(false)
  }
  return (
    <div className="signature-upload">
      <div className={`signature-sheet${value ? '' : ' empty'}`}>
        {value ? <Signature data={value} name={name} /> : <p>Todavía no hay firma. Sube una foto de la firma sobre papel blanco.</p>}
      </div>
      <div className="signature-actions">
        <label className="btn-like ghost">
          <ImageUp size={16} aria-hidden="true" /> {reading ? 'Leyendo…' : value ? 'Cambiar firma' : 'Subir firma'}
          <input type="file" accept="image/*" hidden disabled={reading} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f) }} />
        </label>
        {value && <button type="button" className="ghost" onClick={() => onChange(null)}><Trash2 size={16} aria-hidden="true" /> Quitar firma</button>}
      </div>
      {failed && <p className="error" role="alert">{failed}</p>}
    </div>
  )
}
