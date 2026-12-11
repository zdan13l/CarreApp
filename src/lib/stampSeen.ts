// Which stamps this phone has already shown stamped: a new one is struck with its own little moment the first time its page is opened, and after that it is just there.
const KEY = 'carreapp.stamps-seen'

function read(): Set<string> {
  try {
    const raw = window.localStorage.getItem(KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

export const isStampSeen = (key: string): boolean => read().has(key)

export function markStampsSeen(keys: string[]): void {
  if (!keys.length) return
  try {
    const seen = read()
    keys.forEach((k) => seen.add(k))
    window.localStorage.setItem(KEY, JSON.stringify([...seen].slice(-400)))
  } catch {
    /* a phone without storage just strikes them again */
  }
}
