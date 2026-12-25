import { useEffect, useState } from 'react'

// Pictures that are still downloading must not be seen: a photo painted halfway leaves its golden frame empty at the bottom, and a seal
// stamped before its picture arrives shows an empty frame that fills in later.
const loaded = new Set<string>()

/** True when this picture is already on the phone, so it can be drawn whole at once. */
export const isImageReady = (url: string) => loaded.has(url)

/** Downloads the pictures and says when all of them are settled (arrived, or failed: nothing waits for ever). */
export function useImagesReady(urls: (string | null | undefined)[]): boolean {
  const list = urls.filter((u): u is string => Boolean(u))
  const key = list.join('\n')
  const [settled, setSettled] = useState('')
  useEffect(() => {
    let alive = true
    const missing = key ? key.split('\n').filter((u) => !loaded.has(u)) : []
    void Promise.all(
      missing.map(
        (url) =>
          new Promise<void>((resolve) => {
            const img = new Image()
            img.onload = () => {
              loaded.add(url)
              resolve()
            }
            img.onerror = () => resolve()
            img.src = url
          }),
      ),
    ).then(() => {
      if (alive) setSettled(key)
    })
    return () => {
      alive = false
    }
  }, [key])
  return settled === key || list.every(isImageReady)
}
