// The pictures the coordinator gave to the insignias (the logo inside the medal), by the key of the insignia: the five groups of careers the app was made
// with (sistemas, tronicas, industrial, biomec, civil) and the general one. They are read into this module at sign-in (loadCatalog) so the medal of the
// passport can use them wherever it is drawn. The PDF draws its pages apart from the page and cannot fetch a picture: it embeds them as data URLs first.
let pictures: Record<string, string> = {}
let embedded: Record<string, string> = {}

export function setBadgePictures(rows: { key: string; image_path: string | null }[], urlOf: (path: string) => string | null) {
  const next: Record<string, string> = {}
  for (const r of rows) {
    const url = r.image_path ? urlOf(r.image_path) : null
    if (url) next[r.key] = url
  }
  if (JSON.stringify(next) !== JSON.stringify(pictures)) embedded = {} // a changed picture is fetched again for the PDF
  pictures = next
}

/** The picture of the insignia with this key, or null: it keeps its drawing. */
export const badgePicture = (key: string): string | null => embedded[key] ?? pictures[key] ?? null

/** Fetches the pictures and keeps them as data URLs, so a medal drawn inside an isolated SVG (the PDF) shows them. */
export async function embedBadgePictures(): Promise<void> {
  const next: Record<string, string> = {}
  await Promise.all(
    Object.entries(pictures).map(async ([key, url]) => {
      try {
        const res = await fetch(url)
        if (!res.ok) return
        const blob = await res.blob()
        next[key] = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(reader.error)
          reader.readAsDataURL(blob)
        })
      } catch {
        /* no picture (or no network): the medal keeps its drawing */
      }
    }),
  )
  embedded = next
}
