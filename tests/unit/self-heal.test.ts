import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppErrorView } from '../../src/components/AppErrorBoundary'
import { HEAL_GAP_MS, HEAL_KEY, canHeal, isLoadFailure } from '../../src/lib/selfHeal'

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

describe('the app repairs itself when it cannot load', () => {
  it('knows a file that did not arrive (an old copy of the app) from a bug in what is drawn', () => {
    expect(isLoadFailure(new TypeError('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true)
    expect(isLoadFailure(new TypeError('error loading dynamically imported module'))).toBe(true)
    expect(isLoadFailure(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isLoadFailure(new Error("Cannot read properties of undefined (reading 'map')"))).toBe(false)
    expect(isLoadFailure(undefined)).toBe(false)
  })

  it('repairs at most once a minute, so a real fault never makes a loop', () => {
    expect(canHeal(0, 1_000_000)).toBe(true)
    expect(canHeal(1_000_000, 1_000_000 + HEAL_GAP_MS - 1)).toBe(false)
    expect(canHeal(1_000_000, 1_000_000 + HEAL_GAP_MS)).toBe(true)
  })

  it('replaces a blank page with what happened and the two ways out', () => {
    const html = renderToStaticMarkup(createElement(AppErrorView, { message: 'boom', onReload: () => {}, onRepair: () => {} }))
    expect(html).toContain('role="alert"')
    expect(html).toContain('Algo salió mal')
    expect(html).toContain('Recargar')
    expect(html).toContain('Reparar')
    expect(html).toContain('boom')
  })

  it('is wired in: the boundary around the app, the listener of failed files and the watchdog of the page (same key, same minute)', () => {
    const main = read('src/main.tsx')
    expect(main).toMatch(/<AppErrorBoundary>\s*<App \/>\s*<\/AppErrorBoundary>/)
    expect(main).toContain('installSelfHeal()')
    const html = read('index.html')
    expect(html).toContain(`sessionStorage.getItem('${HEAL_KEY}')`)
    expect(html).toContain(String(HEAL_GAP_MS))
    expect(html).toMatch(/getRegistrations\(\)/)
    expect(html).toMatch(/caches\.keys\(\)/)
    // the sign-in lives in localStorage: repairing never touches it
    expect(read('src/lib/selfHeal.ts')).not.toMatch(/localStorage/)
  })
})
