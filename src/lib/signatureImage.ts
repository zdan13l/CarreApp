// A picture of a signature (a photo of paper, a scan, a PNG) turned into ink on a transparent background, cut to the strokes and fitted to the
// size every signature has.
import { SIGNATURE_HEIGHT, SIGNATURE_WIDTH } from './passportWords'

/** Dark pixels become ink and light ones transparent, in place. Returns the box of the ink, or null when there is none. */
export function inkFromPixels(data: Uint8ClampedArray, width: number, height: number): { x: number; y: number; w: number; h: number } | null {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const light = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
      // paper (light) disappears; between paper and ink a soft edge
      const ink = Math.min(1, Math.max(0, (190 - light) / 90)) * (data[i + 3] / 255)
      data[i] = 20
      data[i + 1] = 33
      data[i + 2] = 61
      data[i + 3] = Math.round(ink * 255)
      if (ink > 0.35) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 }
}

export async function signatureFromImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo debe ser una imagen.')
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
  const source = document.createElement('canvas')
  source.width = Math.max(1, Math.round(bitmap.width * scale))
  source.height = Math.max(1, Math.round(bitmap.height * scale))
  const from = source.getContext('2d')
  const out = document.createElement('canvas')
  out.width = SIGNATURE_WIDTH
  out.height = SIGNATURE_HEIGHT
  const to = out.getContext('2d')
  if (!from || !to) throw new Error('No se pudo procesar la imagen.')
  from.drawImage(bitmap, 0, 0, source.width, source.height)
  bitmap.close()
  const pixels = from.getImageData(0, 0, source.width, source.height)
  const box = inkFromPixels(pixels.data, source.width, source.height)
  if (!box) throw new Error('No se ve ninguna firma en la imagen: usa una firma oscura sobre fondo claro.')
  from.putImageData(pixels, 0, 0)
  const fit = Math.min(SIGNATURE_WIDTH / box.w, SIGNATURE_HEIGHT / box.h)
  to.drawImage(source, box.x, box.y, box.w, box.h, (SIGNATURE_WIDTH - box.w * fit) / 2, (SIGNATURE_HEIGHT - box.h * fit) / 2, box.w * fit, box.h * fit)
  return out.toDataURL('image/png')
}
