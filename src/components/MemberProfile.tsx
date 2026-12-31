import { AtSign, Camera, Check, Download, GraduationCap, KeyRound, Sparkles, Trash2, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { confirmDialog } from '../lib/dialog'
import type { PassportPerson } from '../lib/passports'
import { normalizeUsername, USERNAME_PATTERN } from '../lib/username'
import Avatar from './Avatar'
import PasswordInput from './PasswordInput'
import PhotoCropDialog from './PhotoCropDialog'

// "Mi perfil" of the personal passport: their photo, their @ and password (these two asked with the current password) and the PDF of the
// passport as a keepsake. The rest of the identity (who they are) is set by the coordinator and is not edited here. If a password is
// forgotten the coordinator resets it.
export interface MemberActions {
  busy: boolean
  error: string | null
  notice: string | null
  changePhoto: (file: File) => void
  removePhoto: () => void
  changeUsername: (username: string, currentPassword: string) => void
  changePassword: (currentPassword: string, newPassword: string) => void
  downloadPdf: () => void
  pdfBusy: boolean
}

export const NO_ACTIONS: MemberActions = {
  busy: false,
  error: null,
  notice: null,
  changePhoto: () => undefined,
  removePhoto: () => undefined,
  changeUsername: () => undefined,
  changePassword: () => undefined,
  downloadPdf: () => undefined,
  pdfBusy: false,
}

type Section = 'photo' | 'username' | 'password' | 'pdf'

/** A rule of a field: quiet while there is nothing to judge, green when it holds, red when it does not. */
function Rule({ state, children }: { state: 'idle' | 'ok' | 'bad'; children: ReactNode }) {
  return (
    <span className={`field-rule ${state}`}>
      {state === 'bad' ? <X size={15} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
      {children}
    </span>
  )
}

function CardHead({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <header className="profile-card-head">
      <span className="profile-card-icon" aria-hidden="true">{icon}</span>
      <div>
        <h2>{title}</h2>
        <p className="muted">{children}</p>
      </div>
    </header>
  )
}

export default function MemberProfile({ person, actions }: { person: PassportPerson; actions: MemberActions }) {
  const [username, setUsername] = useState(person.username)
  const [userPassword, setUserPassword] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [local, setLocal] = useState<string | null>(null)
  const [section, setSection] = useState<Section | null>(null) // where the last answer belongs: it is shown in that card, not up in the page
  const [cropping, setCropping] = useState<File | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const { busy } = actions

  const wanted = normalizeUsername(username)
  const usernameOk = USERNAME_PATTERN.test(wanted) && wanted !== person.username

  const answer = (where: Section) => {
    if (section !== where) return null
    const problem = local ?? actions.error
    if (problem) return <p className="error" role="alert">{problem}</p>
    return actions.notice ? <p className="notice" role="status">{actions.notice}</p> : null
  }
  const start = (where: Section) => {
    setSection(where)
    setLocal(null)
  }

  function onUsername(e: FormEvent) {
    e.preventDefault()
    start('username')
    actions.changeUsername(wanted, userPassword)
    setUserPassword('')
  }
  function onPassword(e: FormEvent) {
    e.preventDefault()
    start('password')
    if (next !== again) {
      setLocal('Las dos contraseñas nuevas no coinciden.')
      return
    }
    actions.changePassword(current, next)
    setCurrent('')
    setNext('')
    setAgain('')
  }
  async function onRemovePhoto() {
    if (!(await confirmDialog({ title: '¿Quitar tu foto?', message: 'Tu pasaporte mostrará tus iniciales hasta que pongas otra.', confirmLabel: 'Quitar foto', tone: 'danger', icon: 'trash' }))) return
    start('photo')
    actions.removePhoto()
  }

  return (
    <div className="member-profile">
      <h1 className="page-title">Mi perfil</h1>

      <section className="profile-hero" aria-label="Mi foto">
        <div className="profile-photo">
          <span className="account-photo">
            <Avatar name={person.full_name} photoPath={person.photo_path} size={132} />
          </span>
          <button type="button" className="ghost photo-badge" onClick={() => picker.current?.click()} disabled={busy} aria-label="Cambiar mi foto" title="Cambiar mi foto">
            <Camera size={20} aria-hidden="true" />
          </button>
          <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) setCropping(file) }} />
        </div>
        <h2>{person.full_name}</h2>
        <p className="profile-handle">@{person.username}</p>
        {(person.career || person.generation) && (
          <ul className="profile-chips">
            {person.career && <li><GraduationCap size={15} aria-hidden="true" /> {person.career}</li>}
            {person.generation && <li><Sparkles size={15} aria-hidden="true" /> {person.generation}</li>}
          </ul>
        )}
        <div className="profile-photo-actions">
          <button type="button" className="ghost" onClick={() => picker.current?.click()} disabled={busy}>
            <Camera size={18} aria-hidden="true" /> {person.photo_path ? 'Cambiar foto' : 'Agregar foto'}
          </button>
          {person.photo_path && (
            <button type="button" className="ghost" onClick={() => void onRemovePhoto()} disabled={busy}>
              <Trash2 size={18} aria-hidden="true" /> Quitar
            </button>
          )}
        </div>
        {answer('photo')}
      </section>
      {cropping && <PhotoCropDialog file={cropping} title="Acomoda tu foto" onCancel={() => setCropping(null)} onConfirm={(cropped) => { setCropping(null); start('photo'); actions.changePhoto(cropped) }} />}

      <section className="card profile-card">
        <CardHead icon={<AtSign size={20} />} title="Mi usuario">
          Con él entras a tu pasaporte. Puedes cambiarlo si el nuevo está libre.
        </CardHead>
        <form className="form" onSubmit={onUsername}>
          <label>
            Usuario
            <span className="at-field">
              <AtSign size={18} aria-hidden="true" />
              <input value={username} maxLength={30} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" onChange={(e) => setUsername(e.target.value)} />
            </span>
            {wanted === person.username ? (
              <Rule state="idle">Es tu usuario de ahora.</Rule>
            ) : usernameOk ? (
              <Rule state="ok">Quedarás como @{wanted}</Rule>
            ) : (
              <Rule state="bad">De 3 a 30 letras minúsculas, números, punto o guion.</Rule>
            )}
          </label>
          <label>
            Contraseña actual
            <PasswordInput value={userPassword} autoComplete="current-password" onChange={(e) => setUserPassword(e.target.value)} />
          </label>
          <button type="submit" className="btn-block" disabled={busy || !usernameOk || !userPassword}>
            <Check size={18} aria-hidden="true" /> Cambiar mi usuario
          </button>
          {answer('username')}
        </form>
      </section>

      <section className="card profile-card">
        <CardHead icon={<KeyRound size={20} />} title="Contraseña">
          Si la olvidas, el coordi te genera una nueva.
        </CardHead>
        <form className="form" onSubmit={onPassword}>
          <label>
            Contraseña actual
            <PasswordInput value={current} autoComplete="current-password" onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label>
            Contraseña nueva
            <PasswordInput value={next} autoComplete="new-password" onChange={(e) => setNext(e.target.value)} />
            <Rule state={!next ? 'idle' : next.length >= 8 ? 'ok' : 'bad'}>Mínimo 8 caracteres</Rule>
          </label>
          <label>
            Repite la contraseña nueva
            <PasswordInput value={again} autoComplete="new-password" onChange={(e) => setAgain(e.target.value)} />
            <Rule state={!again ? 'idle' : next === again ? 'ok' : 'bad'}>{again && next !== again ? 'Todavía no coinciden' : 'Las dos coinciden'}</Rule>
          </label>
          <button type="submit" className="btn-block" disabled={busy || !current || next.length < 8 || !again}>
            <KeyRound size={18} aria-hidden="true" /> Cambiar mi contraseña
          </button>
          {answer('password')}
        </form>
      </section>

      <section className="card profile-card">
        <CardHead icon={<Download size={20} />} title="Recuerdo en PDF">
          Tu pasaporte completo, con tus sellos y tu historial, para guardarlo.
        </CardHead>
        <button type="button" className="btn-block" onClick={() => { start('pdf'); actions.downloadPdf() }} disabled={actions.pdfBusy}>
          <Download size={18} aria-hidden="true" />
          {actions.pdfBusy ? 'Armando tu pasaporte…' : 'Descargar en PDF'}
        </button>
        {answer('pdf')}
      </section>
    </div>
  )
}
