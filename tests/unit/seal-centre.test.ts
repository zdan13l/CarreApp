// A seal shown alone sits in the middle of its circle: the silhouettes that are not drawn around the middle of their box move the view to them.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import EventSealView from '../../src/components/EventSealView'
import ShapeSeal from '../../src/components/InkSeals'
import type { SealShape } from '../../src/lib/eventSeals'
import { frameMiddle, FRAMES } from '../../src/lib/seals'

const viewBoxOf = (html: string) => /viewBox="([^"]+)"/.exec(html)![1]

describe('the seals are centred', () => {
  it('the edited seals (shape, colour, picture) look at the middle of their silhouette', () => {
    for (const shape of Object.keys(FRAMES).filter((k) => k !== 'medal') as SealShape[]) {
      const html = renderToStaticMarkup(createElement(EventSealView, { shape, color: 'currentColor', initial: 'P' }))
      expect(viewBoxOf(html), shape).toBe(`0 ${frameMiddle(shape) - 50} 100 100`)
    }
    expect([frameMiddle('circle'), frameMiddle('shield'), frameMiddle('arch'), frameMiddle('pentagon')]).toEqual([40, 41, 39.5, 38.3])
  })
  it('the seals the app brings too: the arch and the shield are not drawn around the middle of their box', () => {
    const box = (kind: 'arch' | 'shield' | 'ticket' | 'block' | 'spool' | 'oval') => viewBoxOf(renderToStaticMarkup(createElement(ShapeSeal, { kind: kind, label: 'x', size: 100 })))
    expect(box('arch')).toBe('0 10 200 200')
    expect(box('shield')).toBe('0 5 200 200')
    for (const kind of ['ticket', 'block', 'spool', 'oval'] as const) expect(box(kind), kind).toBe('0 0 200 200')
  })
  it('on a short phone the box of the generation seal shrinks, not only its drawing', () => {
    const css = readFileSync(join(__dirname, '..', '..', 'src', 'index.css'), 'utf8')
    expect(css).toMatch(/\.year-disc :is\(\.seal, \.event-seal\) \{ max-width: 5rem; max-height: 5rem; \}/)
    expect(css).not.toMatch(/\.year-disc svg \{/)
  })
})
