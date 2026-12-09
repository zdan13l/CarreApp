import { Check, Copy, Download, KeyRound, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { confirmDialog } from '../lib/dialog'
import { useScrollLock } from '../lib/scrollLock'

/** The passwords just made: shown once. */
export interface Credentials {
  label: string
  items: { full_name: string; username: string; password: string }[]
}

const text = (items: Credentials['items']) => items.map((x) => `${x.full_name}\nUsuario: ${x.username}\nContraseña: ${x.password}`).join('\n\n')
function csvFile(items: Credentials['items']) {
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`
  const csv = ['Nombre;Usuario;Contraseña', ...items.map((x) => [x.full_name, x.username, x.password].map(cell).join(';'))].join('\r\n')
  return new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' })
}

// A window over the page so the coordinator does not forget the passwords: it only closes with its button, and asks first when nothing was copied
// or downloaded (they cannot be read again).
export default function CredsDialog({ creds, onClose }: { creds: Credentials; onClose: () => void }) {
  const [saved, setSaved] = useState(false)
  const first = useRef<HTMLButtonElement>(null)
  useScrollLock(true)

  async function close() {
    if (!saved && !(await confirmDialog({ title: '¿Cerrar sin copiar?', message: 'Las contraseñas no se pueden volver a ver: habría que generar otras nuevas.', confirmLabel: 'Sí, cerrar', tone: 'danger' }))) return
    onClose()
  }
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })
  useEffect(() => {
    first.current?.focus()
    // a confirmation over this window takes its own Escape
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && document.querySelectorAll('.dialog-backdrop').length === 1) void closeRef.current() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const many = creds.items.length > 1
  function copy() {
    void navigator.clipboard?.writeText(text(creds.items)).then(() => setSaved(true))
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(csvFile(creds.items))
    a.download = 'usuarios-carreapp.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    setSaved(true)
  }

  const view = (
    <div className="dialog-backdrop creds-backdrop">
      <div className="dialog creds-dialog" role="dialog" aria-modal="true" aria-label={creds.label}>
        <header className="creds-head">
          <span className="creds-seal" aria-hidden="true"><KeyRound size={24} /></span>
          <span className="creds-kicker">Se muestran una sola vez</span>
          <h2>{creds.label}</h2>
        </header>
        <ul className="creds-list">
          {creds.items.map((x) => (
            <li key={x.username}>
              <span className="creds-who">{x.full_name}</span>
              <span><small>Usuario</small> <strong className="mono">{x.username}</strong></span>
              <span><small>Contraseña</small> <strong className="mono">{x.password}</strong></span>
            </li>
          ))}
        </ul>
        <p className={`creds-note${saved ? ' ok' : ''}`} role="status">
          {saved ? <><Check size={16} aria-hidden="true" /> Guardadas. Ya puedes cerrar.</> : <><TriangleAlert size={16} aria-hidden="true" /> Copia {many ? 'las contraseñas' : 'la contraseña'} antes de cerrar.</>}
        </p>
        <div className="creds-actions">
          <button ref={first} type="button" onClick={copy}><Copy size={18} aria-hidden="true" /> {many ? 'Copiar todo' : 'Copiar'}</button>
          {many && <button type="button" className="ghost" onClick={download}><Download size={18} aria-hidden="true" /> Descargar</button>}
          <button type="button" className="ghost" onClick={() => void close()}>Cerrar</button>
        </div>
      </div>
    </div>
  )
  return typeof document === 'undefined' ? view : createPortal(view, document.body)
}
