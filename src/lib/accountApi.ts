import { apiFetch } from './apiFetch'
import { resizeImage } from './image'

// An inductor changes their own @, password and photo through the server (api/account.ts): the @ and the password ask for the current
// password. Nobody writes their own passport row from the browser.
async function patchAccount<T>(body: object): Promise<T> {
  const res = await apiFetch('/api/account', { method: 'PATCH', body })
  const payload = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(payload.error ?? 'No se pudo completar la acción.')
  return payload as T
}

export function updateAccount(body: { current_password: string; username?: string; new_password?: string }): Promise<{ username: string }> {
  return patchAccount(body)
}

const base64Of = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    reader.readAsDataURL(blob)
  })

/** The photo of the person, in the same two sizes as every other photo (1000 px and the 240 px copy). */
export async function updatePhoto(file: File): Promise<void> {
  const [photo, photo_small] = await Promise.all([resizeImage(file).then(base64Of), resizeImage(file, 240, 0.8).then(base64Of)])
  await patchAccount({ photo, photo_small })
}

export async function removeMyPhoto(): Promise<void> {
  await patchAccount({ remove_photo: true })
}
