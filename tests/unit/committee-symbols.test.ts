// The general symbols of the committees and which carreras use the drawings of the theme Mitologías.
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import CommitteeSymbol, { hasSymbol } from '../../src/components/CommitteeSymbol'
import { COMMITTEES, committeeIntroPages } from '../../src/lib/committees'
import { usesMythology } from '../../src/lib/eventSealStore'

describe('the general symbols of the committees', () => {
  it('five of the six committees have their own symbol and Bienvenida waits for its own (a dashed ring with its initial)', () => {
    expect(COMMITTEES.filter((c) => hasSymbol(c.key)).map((c) => c.key).sort()).toEqual(['caos', 'carrera', 'clausura', 'conzumo', 'meraki'])
    expect(hasSymbol('bienvenida')).toBe(false)
    expect(renderToStaticMarkup(createElement(CommitteeSymbol, { committee: 'bienvenida' }))).toContain('stroke-dasharray')
  })

  it('every committee comes with a description and a general phrase, except the phrase of Bienvenida that is still pending', () => {
    for (const c of COMMITTEES) expect(c.description.length, c.key).toBeGreaterThan(60)
    expect(COMMITTEES.filter((c) => !c.phrase).map((c) => c.key)).toEqual(['bienvenida'])
  })

  it('the general pages of the passport hold two committees each', () => {
    const pages = committeeIntroPages()
    expect(pages.map((p) => p.length)).toEqual([2, 2, 2])
    expect(pages.flat().map((c) => c.key)).toEqual(COMMITTEES.map((c) => c.key))
  })

  it('the drawings of Mitologías are used when there is no carrera to say otherwise', () => {
    expect(usesMythology(null)).toBe(true)
    expect(usesMythology('unknown')).toBe(true)
  })
})
