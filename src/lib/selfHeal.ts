// The app repairs itself when it cannot load. A phone or a browser can keep an old or half-copied version of the app (the service worker and its cache,
// for instance after reloading many times while a new version installed): the page stays blank. Clearing that copy and reloading brings the new one;
// the sign-in is not touched. It is tried once a minute at most, so a real fault can never make a loop.
export const HEAL_KEY = 'carreapp.healed' // the same key the watchdog of index.html uses (sessionStorage: it survives the reload)
export const HEAL_GAP_MS = 60_000

/** True when the error is a file of the app that did not arrive (the typical sign of an old copy of the app), not a bug in what it draws. */
export const isLoadFailure = (e: unknown): boolean =>
  /dynamically imported module|importing a module script failed|error loading dynamically|ChunkLoadError|unable to preload/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e ?? ''))

/** A repair is allowed when the last one was long enough ago. */
export const canHeal = (last: number, now: number): boolean => !(now - last < HEAL_GAP_MS)

/** Forgets the copy of the app kept by the browser: service workers and caches. */
export async function clearAppCache(): Promise<void> {
  const jobs: Promise<unknown>[] = []
  if ('serviceWorker' in navigator) jobs.push(navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))))
  if ('caches' in window) jobs.push(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))))
  await Promise.allSettled(jobs)
}

/** Clears the copy and reloads, unless it was already tried a moment ago. Returns whether it did. */
export async function healAndReload(): Promise<boolean> {
  try {
    const last = Number(sessionStorage.getItem(HEAL_KEY) ?? 0)
    if (!canHeal(last, Date.now())) return false
    sessionStorage.setItem(HEAL_KEY, String(Date.now())) // without storage there is no way to know it was tried: better not to try
  } catch {
    return false
  }
  await clearAppCache()
  location.reload()
  return true
}

/** Listens for the files that fail to load after the page opened (a screen opened for the first time, for instance). */
export function installSelfHeal() {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    void healAndReload()
  })
  window.addEventListener('unhandledrejection', (event) => {
    if (isLoadFailure(event.reason)) void healAndReload()
  })
}
